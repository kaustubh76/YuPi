#!/usr/bin/env node
/**
 * Yellow Network Session Key Authentication
 * 
 * This implements proper session key delegation for Yellow Network
 */

require('dotenv').config();
const { 
    createEIP712AuthMessageSigner,
    createAuthRequestMessage,
    createAuthVerifyMessage,
    parseAnyRPCResponse
} = require('@erc7824/nitrolite');
const WebSocket = require('ws');
const { ethers } = require('ethers');

const CREDENTIALS = {
    WALLET_PRIVATE_KEY: process.env.WALLET_PRIVATE_KEY || '0xc6354f2a405a24b97b0afefd1374d1ba490f3db8944217f8d53387cc9fdecaa2',
    PARTICIPANT_ADDRESS: process.env.PARTICIPANT_ADDRESS || '0x5a6472782a098230e04A891a78BeEE1b7d48E90c',
    CLEARNODE_URL: process.env.YELLOW_CLEARNODE_URL || 'wss://clearnet.yellow.com/ws'
};

class SessionKeyAuthTest {
    constructor() {
        this.ws = null;
        this.isConnected = false;
        this.isAuthenticated = false;
        this.messageSigner = null;
    }

    async initialize() {
        console.log('🔑 Yellow Network Session Key Authentication Test');
        console.log('================================================');
        
        try {
            // Create a separate session key (different from wallet)
            const sessionWallet = ethers.Wallet.createRandom();
            const mainWallet = new ethers.Wallet(CREDENTIALS.WALLET_PRIVATE_KEY);
            
            console.log('👤 Main wallet:', mainWallet.address);
            console.log('🔑 Session key:', sessionWallet.address);
            
            // Create provider for the session wallet
            const provider = new ethers.JsonRpcProvider('https://eth.public-rpc.com');
            const sessionWalletWithProvider = sessionWallet.connect(provider);
            
            const walletClient = {
                account: {
                    address: sessionWallet.address  // Use session key address
                },
                signTypedData: async ({ domain, types, primaryType, message }) => {
                    // Use session wallet to sign, not main wallet
                    const signature = await sessionWalletWithProvider.signTypedData(domain, types, message);
                    console.log('✅ EIP712 signature created with session key');
                    return signature;
                }
            };
            
            // Auth request params with session key delegation
            const authRequestParams = {
                address: mainWallet.address,           // Main wallet address
                session_key: sessionWallet.address,   // Session key for signing
                app_name: 'Test Domain',
                expire: String(Math.floor(Date.now() / 1000) + 3600),
                scope: 'console', 
                application: '0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc',
                allowances: []
            };

            // Create EIP712 message signer with session key
            this.messageSigner = createEIP712AuthMessageSigner(
                walletClient,
                {
                    scope: 'console',
                    application: '0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc',
                    participant: sessionWallet.address,  // Use session key as participant
                    expire: authRequestParams.expire,
                    allowances: []
                },
                {
                    name: 'Test Domain'
                }
            );

            console.log('✅ Session key signer created');
            console.log('📋 Auth params with delegation:', authRequestParams);

            // Connect to Yellow Network
            await this.connectToYellow(authRequestParams);
            
        } catch (error) {
            console.error('❌ Session key auth failed:', error);
            throw error;
        }
    }

    async connectToYellow(authRequestParams) {
        return new Promise((resolve, reject) => {
            console.log('\n🔗 Connecting with session key...');
            this.ws = new WebSocket(CREDENTIALS.CLEARNODE_URL);

            this.ws.onopen = async () => {
                console.log('✅ Connected to Yellow Network ClearNode');
                this.isConnected = true;

                try {
                    const authRequestMessage = await createAuthRequestMessage(authRequestParams);
                    console.log('📤 Sending auth request with session key...');
                    this.ws.send(authRequestMessage);
                    
                } catch (error) {
                    console.error('❌ Auth request failed:', error);
                    reject(error);
                }
            };

            this.ws.onmessage = async (event) => {
                try {
                    const message = parseAnyRPCResponse(event.data);
                    console.log(`📨 Received: ${message.method}`);

                    if (message.method === 'assets') {
                        console.log('💰 Assets received');
                        
                    } else if (message.method === 'auth_challenge') {
                        console.log('🔑 Auth challenge received for session key');
                        console.log('   Challenge:', message.params.challengeMessage);
                        
                        try {
                            const authVerifyMessage = await createAuthVerifyMessage(this.messageSigner, message);
                            console.log('📤 Responding with session key signature...');
                            this.ws.send(authVerifyMessage);
                            
                        } catch (verifyError) {
                            console.error('❌ Session key verify failed:', verifyError);
                            reject(verifyError);
                        }
                        
                    } else if (message.method === 'auth_verify') {
                        console.log('✅ Auth verify response received');
                        
                        if (message.result?.authenticated) {
                            console.log('🎉 SESSION KEY AUTHENTICATION SUCCESSFUL!');
                            this.isAuthenticated = true;
                            resolve();
                        } else {
                            console.error('❌ Session key authentication failed:', message);
                            reject(new Error('Session key authentication failed'));
                        }
                        
                    } else if (message.method === 'error') {
                        console.error('❌ Error received:', message.params?.error);
                        
                        if (message.params?.error === 'cannot use a wallet as a signer') {
                            console.log('💡 This confirms we need proper session key setup');
                        }
                        
                        reject(new Error(`Yellow Network error: ${message.params?.error}`));
                    }
                    
                } catch (parseError) {
                    console.error('❌ Message parsing failed:', parseError);
                }
            };

            this.ws.onclose = () => {
                console.log('🔌 Connection closed');
                this.isConnected = false;
            };

            this.ws.onerror = (error) => {
                console.error('❌ WebSocket error:', error);
                reject(error);
            };

            setTimeout(() => {
                if (!this.isAuthenticated) {
                    reject(new Error('Session key authentication timeout'));
                }
            }, 30000);
        });
    }

    async cleanup() {
        if (this.ws) {
            this.ws.close();
        }
    }
}

async function runSessionKeyTest() {
    const test = new SessionKeyAuthTest();
    
    try {
        await test.initialize();
        console.log('\n🎉 SUCCESS: Session key authentication working!');
        console.log('✅ Yellow Network integration ready');
        
    } catch (error) {
        console.error('\n❌ SESSION KEY TEST RESULT:');
        console.error('   Error:', error.message);
        
        if (error.message.includes('cannot use a wallet as a signer')) {
            console.log('\n💡 SOLUTION FOUND:');
            console.log('   - Yellow Network requires session key delegation');
            console.log('   - Need to register session key with main wallet');
            console.log('   - Or use proper testnet credentials');
        }
        
    } finally {
        await test.cleanup();
    }
}

runSessionKeyTest();
