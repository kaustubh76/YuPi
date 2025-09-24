#!/usr/bin/env node
/**
 * FINAL Yellow Network Authentication Test
 * 
 * This script implements the exact authentication flow from the working integration tests
 */

require('dotenv').config();
const { 
    createEIP712AuthMessageSigner,
    createAuthRequestMessage,
    createAuthVerifyMessage,
    parseAuthChallengeResponse,
    parseAnyRPCResponse
} = require('@erc7824/nitrolite');
const WebSocket = require('ws');
const { ethers } = require('ethers');

const CREDENTIALS = {
    WALLET_PRIVATE_KEY: process.env.WALLET_PRIVATE_KEY || '0xc6354f2a405a24b97b0afefd1374d1ba490f3db8944217f8d53387cc9fdecaa2',
    PARTICIPANT_ADDRESS: process.env.PARTICIPANT_ADDRESS || '0x5a6472782a098230e04A891a78BeEE1b7d48E90c',
    CLEARNODE_URL: process.env.YELLOW_CLEARNODE_URL || 'wss://clearnet.yellow.com/ws'
};

class FinalYellowAuthTest {
    constructor() {
        this.ws = null;
        this.isConnected = false;
        this.isAuthenticated = false;
        this.messageSigner = null;
    }

    async initialize() {
        console.log('🎯 FINAL Yellow Network Authentication Test');
        console.log('============================================');
        console.log('🔗 ClearNode:', CREDENTIALS.CLEARNODE_URL);
        console.log('👤 Participant:', CREDENTIALS.PARTICIPANT_ADDRESS);
        
        try {
            // Create wallet client exactly like integration tests
            const provider = new ethers.JsonRpcProvider('https://eth.public-rpc.com');
            const wallet = new ethers.Wallet(CREDENTIALS.WALLET_PRIVATE_KEY, provider);
            
            const walletClient = {
                account: {
                    address: wallet.address
                },
                signTypedData: async ({ domain, types, primaryType, message }) => {
                    const signature = await wallet.signTypedData(domain, types, message);
                    console.log('✅ EIP712 signature created for challenge:', message.challenge?.substring(0, 8) + '...');
                    return signature;
                }
            };
            
            // Use EXACT parameters from working integration tests
            const authRequestParams = {
                address: wallet.address,
                session_key: wallet.address,
                app_name: 'Test Domain',
                expire: String(Math.floor(Date.now() / 1000) + 3600),
                scope: 'console', 
                application: '0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc',
                allowances: []
            };

            // Create EIP712 message signer with exact params
            this.messageSigner = createEIP712AuthMessageSigner(
                walletClient,
                {
                    scope: 'console',
                    application: '0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc',
                    participant: wallet.address,
                    expire: authRequestParams.expire,
                    allowances: []
                },
                {
                    name: 'Test Domain'
                }
            );

            console.log('✅ EIP712 message signer created');
            console.log('📋 Auth request params:', authRequestParams);

            // Connect to Yellow Network
            await this.connectToYellow(authRequestParams);
            
        } catch (error) {
            console.error('❌ Initialization failed:', error);
            throw error;
        }
    }

    async connectToYellow(authRequestParams) {
        return new Promise((resolve, reject) => {
            console.log('\n🔗 Connecting to Yellow Network...');
            this.ws = new WebSocket(CREDENTIALS.CLEARNODE_URL);

            this.ws.onopen = async () => {
                console.log('✅ Connected to Yellow Network ClearNode');
                this.isConnected = true;

                try {
                    // Send auth request immediately
                    const authRequestMessage = await createAuthRequestMessage(authRequestParams);
                    console.log('📤 Sending auth request...');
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
                        console.log('💰 Assets received - connection working');
                        
                    } else if (message.method === 'auth_challenge') {
                        console.log('🔑 Auth challenge received');
                        console.log('   Challenge:', message.params.challengeMessage);
                        
                        // Respond IMMEDIATELY - this is critical
                        try {
                            const authVerifyMessage = await createAuthVerifyMessage(this.messageSigner, message);
                            console.log('📤 Sending auth verification immediately...');
                            this.ws.send(authVerifyMessage);
                            
                        } catch (verifyError) {
                            console.error('❌ Auth verify creation failed:', verifyError);
                            reject(verifyError);
                        }
                        
                    } else if (message.method === 'auth_verify') {
                        console.log('✅ Auth verify response received');
                        
                        if (message.result?.authenticated) {
                            console.log('🎉 AUTHENTICATION SUCCESSFUL!');
                            this.isAuthenticated = true;
                            resolve();
                        } else {
                            console.error('❌ Authentication failed:', message);
                            reject(new Error('Authentication failed'));
                        }
                        
                    } else if (message.method === 'error') {
                        console.error('❌ Error received:', message.params?.error);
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

            // Timeout
            setTimeout(() => {
                if (!this.isAuthenticated) {
                    reject(new Error('Authentication timeout'));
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

async function runFinalTest() {
    const test = new FinalYellowAuthTest();
    
    try {
        await test.initialize();
        console.log('\n🎉 SUCCESS: Yellow Network authentication working!');
        console.log('✅ Ready for production integration');
        
    } catch (error) {
        console.error('\n❌ FINAL TEST FAILED:');
        console.error('   Error:', error.message);
        console.error('   This suggests credential/authorization issues');
        
    } finally {
        await test.cleanup();
    }
}

// Run the test
runFinalTest();
