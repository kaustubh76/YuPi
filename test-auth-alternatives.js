#!/usr/bin/env node
/**
 * Test Alternative Auth Verify Methods
 * 
 * This script tests different auth verify functions
 */

const { 
    createAuthVerifyMessage,
    createAuthVerifyMessageFromChallenge,
    createECDSAMessageSigner,
    createEIP712AuthMessageSigner
} = require('@erc7824/nitrolite');

const CREDENTIALS = {
    WALLET_PRIVATE_KEY: '0xc6354f2a405a24b97b0afefd1374d1ba490f3db8944217f8d53387cc9fdecaa2',
    PARTICIPANT_ADDRESS: '0x5a6472782a098230e04A891a78BeEE1b7d48E90c'
};

async function testAuthVerifyMethods() {
    console.log('🔍 Testing Alternative Auth Verify Methods');
    console.log('=========================================');
    
    try {
        const messageSigner = createECDSAMessageSigner(CREDENTIALS.WALLET_PRIVATE_KEY);
        const testChallenge = '6ca36bae-0a41-4a4f-9eee-b273fbc0e3e3';
        
        console.log('🧪 Testing createAuthVerifyMessage...');
        try {
            const authVerifyMsg1 = await createAuthVerifyMessage(
                messageSigner,
                {
                    challenge: testChallenge,
                    address: CREDENTIALS.PARTICIPANT_ADDRESS
                }
            );
            console.log('✅ createAuthVerifyMessage SUCCESS');
            console.log('   Length:', authVerifyMsg1.length);
            console.log('   Content preview:', authVerifyMsg1.substring(0, 100) + '...');
        } catch (e) {
            console.log('❌ createAuthVerifyMessage FAILED:', e.message);
        }
        
        console.log('\n🧪 Testing createAuthVerifyMessage with different params...');
        try {
            const authVerifyMsg2 = await createAuthVerifyMessage(
                messageSigner,
                testChallenge
            );
            console.log('✅ createAuthVerifyMessage (simple) SUCCESS');
            console.log('   Length:', authVerifyMsg2.length);
        } catch (e) {
            console.log('❌ createAuthVerifyMessage (simple) FAILED:', e.message);
        }
        
        console.log('\n🧪 Testing EIP712 signer with domain...');
        try {
            // Try EIP712 with domain parameters
            const eip712Signer = createEIP712AuthMessageSigner(
                CREDENTIALS.WALLET_PRIVATE_KEY,
                {
                    name: 'Yellow Network',
                    version: '1',
                    chainId: 1,
                    verifyingContract: '0x0000000000000000000000000000000000000000'
                }
            );
            console.log('✅ EIP712 signer with domain SUCCESS');
            
            const eip712AuthMsg = await createAuthVerifyMessageFromChallenge(
                eip712Signer,
                testChallenge
            );
            console.log('✅ EIP712 auth verify message SUCCESS');
            console.log('   Length:', eip712AuthMsg.length);
            
        } catch (e) {
            console.log('❌ EIP712 with domain FAILED:', e.message);
        }
        
    } catch (error) {
        console.error('❌ Test failed:', error);
    }
}

testAuthVerifyMethods();
