#!/usr/bin/env node
/**
 * Debug Yellow Network Auth Request Parameters
 * 
 * This script explores different parameter formats for createAuthRequestMessage
 */

const { 
    createAuthRequestMessage,
    createAuthVerifyMessageFromChallenge,
    createECDSAMessageSigner 
} = require('@erc7824/nitrolite');

const CREDENTIALS = {
    WALLET_PRIVATE_KEY: '0xc6354f2a405a24b97b0afefd1374d1ba490f3db8944217f8d53387cc9fdecaa2',
    PARTICIPANT_ADDRESS: '0x5a6472782a098230e04A891a78BeEE1b7d48E90c',
    APPLICATION_ADDRESS: '0x97fb10d5594d8d31df7839818fd52fc554e3e786bf819f3b25be8d8451ea7704'
};

async function debugAuthParams() {
    console.log('🔍 Debugging Yellow Network Auth Parameters');
    console.log('==========================================');
    
    try {
        const messageSigner = createECDSAMessageSigner(CREDENTIALS.WALLET_PRIVATE_KEY);
        
        console.log('📝 Testing different createAuthRequestMessage parameters...');
        
        // Test 1: Just address
        try {
            const authMsg1 = await createAuthRequestMessage({
                address: CREDENTIALS.PARTICIPANT_ADDRESS
            });
            console.log('✅ Auth request with address only - SUCCESS');
            console.log('   Length:', authMsg1.length);
        } catch (e) {
            console.log('❌ Auth request with address only - FAILED:', e.message);
        }
        
        // Test 2: Address and application
        try {
            const authMsg2 = await createAuthRequestMessage({
                address: CREDENTIALS.PARTICIPANT_ADDRESS,
                applicationAddress: CREDENTIALS.APPLICATION_ADDRESS
            });
            console.log('✅ Auth request with address + app - SUCCESS');
        } catch (e) {
            console.log('❌ Auth request with address + app - FAILED:', e.message);
        }
        
        // Test 3: With message signer
        try {
            const authMsg3 = await createAuthRequestMessage(
                messageSigner,
                {
                    address: CREDENTIALS.PARTICIPANT_ADDRESS
                }
            );
            console.log('✅ Auth request with signer first - SUCCESS');
        } catch (e) {
            console.log('❌ Auth request with signer first - FAILED:', e.message);
        }
        
        console.log('\n🔐 Testing createAuthVerifyMessageFromChallenge parameters...');
        
        const testChallenge = 'test-challenge-uuid-12345';
        
        // Test different parameter orders
        try {
            const verifyMsg1 = await createAuthVerifyMessageFromChallenge(
                messageSigner,
                testChallenge
            );
            console.log('✅ Auth verify (signer, challenge) - SUCCESS');
            console.log('   Length:', verifyMsg1.length);
            
            // Parse to see structure
            try {
                const parsed = JSON.parse(verifyMsg1);
                console.log('   Structure: req array length =', parsed.req?.length);
                console.log('   Method:', parsed.req?.[1]);
                console.log('   Challenge:', parsed.req?.[2]?.challenge);
                console.log('   Signature present:', !!parsed.sig);
            } catch (e) {
                console.log('   Could not parse structure');
            }
            
        } catch (e) {
            console.log('❌ Auth verify (signer, challenge) - FAILED:', e.message);
        }
        
        // Test with different challenge format
        try {
            const verifyMsg2 = await createAuthVerifyMessageFromChallenge(
                messageSigner,
                { challenge: testChallenge }
            );
            console.log('✅ Auth verify with challenge object - SUCCESS');
        } catch (e) {
            console.log('❌ Auth verify with challenge object - FAILED:', e.message);
        }
        
    } catch (error) {
        console.error('❌ Debug failed:', error);
    }
}

debugAuthParams();
