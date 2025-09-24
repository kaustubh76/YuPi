#!/usr/bin/env node
/**
 * Debug What Gets Signed in Auth Verify
 * 
 * This script examines what exactly gets signed in the auth verify process
 */

const { 
    createAuthVerifyMessageFromChallenge,
    createECDSAMessageSigner
} = require('@erc7824/nitrolite');

const CREDENTIALS = {
    WALLET_PRIVATE_KEY: '0xc6354f2a405a24b97b0afefd1374d1ba490f3db8944217f8d53387cc9fdecaa2',
    PARTICIPANT_ADDRESS: '0x5a6472782a098230e04A891a78BeEE1b7d48E90c'
};

async function debugAuthVerifySigning() {
    console.log('🔍 Debugging Auth Verify Signing Process');
    console.log('========================================');
    
    try {
        const messageSigner = createECDSAMessageSigner(CREDENTIALS.WALLET_PRIVATE_KEY);
        const testChallenge = '6ca36bae-0a41-4a4f-9eee-b273fbc0e3e3';
        
        console.log('🔑 Challenge:', testChallenge);
        console.log('📝 Creating auth verify message...');
        
        // Create the auth verify message
        const authVerifyMessage = await createAuthVerifyMessageFromChallenge(
            messageSigner,
            testChallenge
        );
        
        console.log('✅ Auth verify message created');
        console.log('📋 Message content:', authVerifyMessage);
        
        // Parse the message to understand its structure
        const parsed = JSON.parse(authVerifyMessage);
        
        console.log('\n📊 Message Structure Analysis:');
        console.log('   req array:', parsed.req);
        console.log('   - requestId:', parsed.req[0]);
        console.log('   - method:', parsed.req[1]);
        console.log('   - params:', parsed.req[2]);
        console.log('   - timestamp:', parsed.req[3]);
        console.log('   sig array:', parsed.sig);
        console.log('   - signature:', parsed.sig[0]);
        
        console.log('\n🧪 Testing manual signature of just the challenge...');
        const manualChallengeSignature = await messageSigner(testChallenge);
        console.log('🔑 Manual challenge signature:', manualChallengeSignature);
        
        console.log('\n🧪 Testing manual signature of the full req array...');
        const reqString = JSON.stringify(parsed.req);
        console.log('📝 req string:', reqString);
        const manualReqSignature = await messageSigner(reqString);
        console.log('🔑 Manual req signature:', manualReqSignature);
        
        console.log('\n🔄 Signature comparison:');
        console.log('   Nitrolite signature:', parsed.sig[0]);
        console.log('   Manual challenge:    ', manualChallengeSignature);
        console.log('   Manual req:          ', manualReqSignature);
        console.log('   Challenge matches:   ', parsed.sig[0] === manualChallengeSignature);
        console.log('   Req matches:         ', parsed.sig[0] === manualReqSignature);
        
    } catch (error) {
        console.error('❌ Debug failed:', error);
    }
}

debugAuthVerifySigning();
