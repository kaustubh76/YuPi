#!/usr/bin/env node
/**
 * Debug Yellow Network Auth Verification
 * 
 * This script debugs the exact auth verification signature issue
 */

const { 
    createAuthVerifyMessageFromChallenge, 
    createECDSAMessageSigner 
} = require('@erc7824/nitrolite');

const CREDENTIALS = {
    WALLET_PRIVATE_KEY: '0xc6354f2a405a24b97b0afefd1374d1ba490f3db8944217f8d53387cc9fdecaa2',
    PARTICIPANT_ADDRESS: '0x5a6472782a098230e04A891a78BeEE1b7d48E90c'
};

async function debugAuthVerification() {
    console.log('🔍 Debugging Yellow Network Auth Verification');
    console.log('==============================================');
    
    try {
        // Create message signer
        const messageSigner = createECDSAMessageSigner(CREDENTIALS.WALLET_PRIVATE_KEY);
        console.log('✅ Message signer created');
        
        // Test with a sample challenge (like we received)
        const testChallenge = 'a8d7d4e6-c5c4-4d26-9cea-3627795d9535';
        console.log('🧪 Testing with challenge:', testChallenge);
        
        // Test different approaches
        console.log('\n📝 Testing createAuthVerifyMessageFromChallenge...');
        
        try {
            const authVerifyMessage = await createAuthVerifyMessageFromChallenge(
                messageSigner,
                testChallenge
            );
            
            console.log('✅ Auth verify message created successfully');
            console.log('📏 Message length:', authVerifyMessage.length);
            console.log('📋 Message preview:', authVerifyMessage.substring(0, 100) + '...');
            
            // Parse the message to see its structure
            try {
                const parsed = JSON.parse(authVerifyMessage);
                console.log('📊 Message structure:');
                console.log('   Method:', parsed.req?.[1] || parsed.method);
                console.log('   Params keys:', Object.keys(parsed.req?.[2] || parsed.params || {}));
                console.log('   Has signature:', !!(parsed.sig || parsed.signature));
            } catch (e) {
                console.log('⚠️  Could not parse message structure');
            }
            
        } catch (error) {
            console.error('❌ Auth verify message creation failed:', error.message);
            console.error('   Error type:', error.constructor.name);
        }
        
        // Test manual signature
        console.log('\n🔧 Testing manual challenge signature...');
        try {
            const manualSignature = await messageSigner(testChallenge);
            console.log('✅ Manual challenge signature:', manualSignature.substring(0, 20) + '...');
        } catch (error) {
            console.error('❌ Manual signature failed:', error.message);
        }
        
        // Test with wallet address as context
        console.log('\n🏠 Testing with wallet address context...');
        try {
            const contextMessage = `${testChallenge}:${CREDENTIALS.PARTICIPANT_ADDRESS}`;
            const contextSignature = await messageSigner(contextMessage);
            console.log('✅ Context signature:', contextSignature.substring(0, 20) + '...');
        } catch (error) {
            console.error('❌ Context signature failed:', error.message);
        }
        
    } catch (error) {
        console.error('❌ Debug failed:', error);
    }
}

debugAuthVerification();
