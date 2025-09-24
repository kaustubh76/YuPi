#!/usr/bin/env node
/**
 * Test Yellow Network Authentication Step by Step
 * 
 * This script tests the authentication process step by step to debug the signature issue
 */

const { 
    createEIP712AuthMessageSigner,
    createAuthRequestMessage,
    createAuthVerifyMessage,
    createAuthVerifyMessageFromChallenge
} = require('@erc7824/nitrolite');
const { ethers } = require('ethers');

const CREDENTIALS = {
    WALLET_PRIVATE_KEY: '0xc6354f2a405a24b97b0afefd1374d1ba490f3db8944217f8d53387cc9fdecaa2',
    PARTICIPANT_ADDRESS: '0x5a6472782a098230e04A891a78BeEE1b7d48E90c'
};

async function testAuthFlow() {
    console.log('🔍 Testing Yellow Network Authentication Flow');
    console.log('===========================================');
    
    try {
        // Step 1: Create wallet client exactly like the integration tests
        const provider = new ethers.JsonRpcProvider('https://eth.public-rpc.com');
        const wallet = new ethers.Wallet(CREDENTIALS.WALLET_PRIVATE_KEY, provider);
        
        const walletClient = {
            account: {
                address: wallet.address
            },
            signTypedData: async ({ domain, types, primaryType, message }) => {
                console.log('🔏 Signing EIP712 data:');
                console.log('   Domain:', domain);
                console.log('   Primary Type:', primaryType);
                console.log('   Message:', message);
                
                const signature = await wallet.signTypedData(domain, types, message);
                console.log('✅ Signature:', signature);
                return signature;
            }
        };
        
        // Step 2: Use exact parameters from integration tests
        const authRequestParams = {
            address: wallet.address,
            session_key: wallet.address,
            app_name: 'Test Domain',
            expire: String(Math.floor(Date.now() / 1000) + 3600),
            scope: 'console',
            application: '0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc',
            allowances: []
        };
        
        const authParams = {
            scope: 'console',
            application: '0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc',
            participant: wallet.address,
            expire: String(Math.floor(Date.now() / 1000) + 3600),
            allowances: []
        };
        
        const domainParams = {
            name: 'Test Domain'
        };
        
        console.log('\n📋 Auth Request Params:', authRequestParams);
        console.log('📋 EIP712 Auth Params:', authParams);
        console.log('📋 Domain Params:', domainParams);
        
        // Step 3: Create EIP712 message signer
        const eip712MessageSigner = createEIP712AuthMessageSigner(
            walletClient,
            authParams,
            domainParams
        );
        
        console.log('\n✅ EIP712 message signer created');
        
        // Step 4: Test with a sample challenge
        const testChallenge = 'test-challenge-uuid-12345';
        console.log('\n🧪 Testing with challenge:', testChallenge);
        
        // Test both methods
        console.log('\n📝 Testing createAuthVerifyMessage...');
        try {
            const challengeResponse = {
                method: 'auth_challenge',
                params: { challengeMessage: testChallenge },
                requestId: 123456,
                timestamp: Date.now(),
                signatures: ['0xtest']
            };
            
            const authVerifyMsg1 = await createAuthVerifyMessage(eip712MessageSigner, challengeResponse);
            console.log('✅ createAuthVerifyMessage success');
            console.log('   Message length:', authVerifyMsg1.length);
            
        } catch (error) {
            console.error('❌ createAuthVerifyMessage failed:', error.message);
        }
        
        console.log('\n📝 Testing createAuthVerifyMessageFromChallenge...');
        try {
            const authVerifyMsg2 = await createAuthVerifyMessageFromChallenge(eip712MessageSigner, testChallenge);
            console.log('✅ createAuthVerifyMessageFromChallenge success');
            console.log('   Message length:', authVerifyMsg2.length);
            
        } catch (error) {
            console.error('❌ createAuthVerifyMessageFromChallenge failed:', error.message);
        }
        
    } catch (error) {
        console.error('❌ Test failed:', error);
    }
}

testAuthFlow();
