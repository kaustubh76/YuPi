#!/usr/bin/env node
/**
 * Explore Nitrolite SDK Functions
 * 
 * This script explores all available functions in the Nitrolite SDK
 */

const nitrolite = require('@erc7824/nitrolite');

console.log('🔍 Exploring Nitrolite SDK Functions');
console.log('===================================');

console.log('📋 Available exports:');
Object.keys(nitrolite).forEach(key => {
    const value = nitrolite[key];
    const type = typeof value;
    
    if (type === 'function') {
        console.log(`✅ ${key} (function)`);
    } else if (type === 'object' && value !== null) {
        console.log(`📦 ${key} (object)`);
        if (Object.keys(value).length < 10) {
            Object.keys(value).forEach(subkey => {
                console.log(`   - ${subkey}`);
            });
        }
    } else {
        console.log(`🔧 ${key} (${type}): ${value}`);
    }
});

// Check for any auth-related functions
console.log('\n🔐 Auth-related functions:');
Object.keys(nitrolite).filter(key => 
    key.toLowerCase().includes('auth') || 
    key.toLowerCase().includes('sign') ||
    key.toLowerCase().includes('verify')
).forEach(key => {
    console.log(`🔑 ${key}`);
});

// Check for any message-related functions
console.log('\n📨 Message-related functions:');
Object.keys(nitrolite).filter(key => 
    key.toLowerCase().includes('message') || 
    key.toLowerCase().includes('create') ||
    key.toLowerCase().includes('parse')
).forEach(key => {
    console.log(`📋 ${key}`);
});
