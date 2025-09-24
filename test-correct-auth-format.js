#!/usr/bin/env node
/**
 * Test Correct Auth Verify Message Format
 * 
 * This script tests the correct format for createAuthVerifyMessage
 */

const { 
    createAuthVerifyMessage,
    createAuthVerifyMessageFromChallenge,
    createECDSAMessageSigner
} = require('@erc7824/nitrolite');

const CREDENTIALS = {
    WALLET_PRIVATE_KEY: '0xc6354f2a405a24b97b0afefd1374d1ba490f3db8944217f8d53387cc9fdecaa2',
    PARTICIPANT_ADDRESS: '0x5a6472782a098230e04A891a78BeEE1b7d48E90c'
};

async function testCorrectAuthVerifyFormat() {
    console.log('🔍 Testing Correct Auth Verify Message Format');
    console.log('==============================================');
    
    try {
        const messageSigner = createECDSAMessageSigner(CREDENTIALS.WALLET_PRIVATE_KEY);
        const testChallenge = '6ca36bae-0a41-4a4f-9eee-b273fbc0e3e3';
        
        console.log('🧪 Testing createAuthVerifyMessage with challengeMessage format...');
        try {
            const authVerifyMsg = await createAuthVerifyMessage(
                messageSigner,
                {
                    challengeMessage: testChallenge
                }
            );
            console.log('✅ createAuthVerifyMessage SUCCESS');
            console.log('   Length:', authVerifyMsg.length);
            console.log('   Content:', authVerifyMsg);
            
            // Parse to compare with current method
            try {
                const parsed = JSON.parse(authVerifyMsg);
                console.log('📊 Parsed structure:');
                console.log('   Method:', parsed.req?.[1] || parsed.method);
                console.log('   Challenge:', parsed.req?.[2]?.challenge || parsed.params?.challenge);
                console.log('   Has signature:', !!(parsed.sig || parsed.signature));
            } catch (e) {
                console.log('⚠️  Could not parse message');
            }
            
        } catch (e) {
            console.log('❌ createAuthVerifyMessage FAILED:', e.message);
        }
        
        console.log('\n🔄 Comparing with createAuthVerifyMessageFromChallenge...');
        try {
            const fromChallengeMsg = await createAuthVerifyMessageFromChallenge(
                messageSigner,
                testChallenge
            );
            console.log('✅ createAuthVerifyMessageFromChallenge SUCCESS');
            console.log('   Length:', fromChallengeMsg.length);
            console.log('   Content:', fromChallengeMsg);
            
        } catch (e) {
            console.log('❌ createAuthVerifyMessageFromChallenge FAILED:', e.message);
        }
        
    } catch (error) {
        console.error('❌ Test failed:', error);
    }
}

testCorrectAuthVerifyFormat();
