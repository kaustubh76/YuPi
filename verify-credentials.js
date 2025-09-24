#!/usr/bin/env node
/**
 * Verify Yellow Network Credentials
 * 
 * This script verifies that the private key corresponds to the participant address
 */

const { createECDSAMessageSigner } = require('@erc7824/nitrolite');
const { ethers } = require('ethers');

const CREDENTIALS = {
    WALLET_PRIVATE_KEY: '0xc6354f2a405a24b97b0afefd1374d1ba490f3db8944217f8d53387cc9fdecaa2',
    PARTICIPANT_ADDRESS: '0x5a6472782a098230e04A891a78BeEE1b7d48E90c'
};

async function verifyCredentials() {
    console.log('🔍 Verifying Yellow Network Credentials');
    console.log('======================================');
    
    try {
        // Check if private key derives to participant address
        const wallet = new ethers.Wallet(CREDENTIALS.WALLET_PRIVATE_KEY);
        const derivedAddress = wallet.address;
        
        console.log('🔑 Private key:', CREDENTIALS.WALLET_PRIVATE_KEY);
        console.log('📍 Expected address:', CREDENTIALS.PARTICIPANT_ADDRESS);
        console.log('🎯 Derived address:', derivedAddress);
        console.log('✅ Address match:', derivedAddress.toLowerCase() === CREDENTIALS.PARTICIPANT_ADDRESS.toLowerCase());
        
        if (derivedAddress.toLowerCase() !== CREDENTIALS.PARTICIPANT_ADDRESS.toLowerCase()) {
            console.error('❌ CRITICAL: Private key does not match participant address!');
            return false;
        }
        
        // Test message signing with both methods
        const testMessage = 'test-challenge-12345';
        
        console.log('\n🧪 Testing message signing...');
        console.log('📝 Test message:', testMessage);
        
        // Method 1: Direct ethers signing
        const ethersSignature = await wallet.signMessage(testMessage);
        console.log('✅ Ethers signature:', ethersSignature);
        
        // Method 2: Nitrolite ECDSA signer
        const nitroliteSignature = await createECDSAMessageSigner(CREDENTIALS.WALLET_PRIVATE_KEY)(testMessage);
        console.log('✅ Nitrolite signature:', nitroliteSignature);
        
        console.log('🔗 Signatures match:', ethersSignature === nitroliteSignature);
        
        return true;
        
    } catch (error) {
        console.error('❌ Credential verification failed:', error);
        return false;
    }
}

verifyCredentials();
