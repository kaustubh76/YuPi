#!/usr/bin/env node
/**
 * Debug Yellow Network Authentication
 * 
 * This script debugs the exact authentication flow and message format
 */

const { 
    createAuthRequestMessage, 
    createECDSAMessageSigner,
    parseAnyRPCResponse 
} = require('@erc7824/nitrolite');
const WebSocket = require('ws');

const CREDENTIALS = {
    CLEAR_NODE_WS: 'wss://clearnet.yellow.com/ws',
    WALLET_PRIVATE_KEY: '0xc6354f2a405a24b97b0afefd1374d1ba490f3db8944217f8d53387cc9fdecaa2',
    PARTICIPANT_ADDRESS: '0x5a6472782a098230e04A891a78BeEE1b7d48E90c'
};

async function debugAuth() {
    console.log('🔍 Debugging Yellow Network Authentication');
    console.log('============================================');
    
    try {
        // Test different auth request parameter formats
        console.log('🧪 Testing auth request parameter formats...');
        
        // Format 1: Just address
        try {
            const authMsg1 = await createAuthRequestMessage({
                address: CREDENTIALS.PARTICIPANT_ADDRESS
            });
            console.log('✅ Format 1 (address only) works');
            console.log('   Length:', authMsg1.length);
        } catch (e) {
            console.log('❌ Format 1 failed:', e.message);
        }
        
        // Format 2: Empty params
        try {
            const authMsg2 = await createAuthRequestMessage({});
            console.log('✅ Format 2 (empty params) works');
            console.log('   Length:', authMsg2.length);
        } catch (e) {
            console.log('❌ Format 2 failed:', e.message);
        }
        
        // Format 3: No params
        try {
            const authMsg3 = await createAuthRequestMessage();
            console.log('✅ Format 3 (no params) works');
            console.log('   Length:', authMsg3.length);
        } catch (e) {
            console.log('❌ Format 3 failed:', e.message);
        }
        
        // Format 4: With wallet address
        try {
            const authMsg4 = await createAuthRequestMessage({
                wallet: CREDENTIALS.PARTICIPANT_ADDRESS
            });
            console.log('✅ Format 4 (wallet field) works');
            console.log('   Length:', authMsg4.length);
        } catch (e) {
            console.log('❌ Format 4 failed:', e.message);
        }
        
        console.log('\n🔗 Testing real connection with format 1...');
        
        // Test actual connection with working format
        const ws = new WebSocket(CREDENTIALS.CLEAR_NODE_WS);
        
        ws.onopen = async () => {
            console.log('✅ Connected to ClearNode');
            
            try {
                const authRequest = await createAuthRequestMessage({
                    address: CREDENTIALS.PARTICIPANT_ADDRESS
                });
                
                console.log('📤 Sending auth request...');
                console.log('   Message preview:', authRequest.substring(0, 100) + '...');
                
                ws.send(authRequest);
                
                setTimeout(() => {
                    console.log('⏰ Closing connection after 10 seconds');
                    ws.close();
                }, 10000);
                
            } catch (error) {
                console.error('❌ Failed to send auth request:', error);
                ws.close();
            }
        };
        
        ws.onmessage = (event) => {
            console.log('\n📨 Received message:');
            try {
                const parsed = parseAnyRPCResponse(event.data);
                console.log('   Method:', parsed.method);
                console.log('   Has error:', !!parsed.error);
                console.log('   Has result:', !!parsed.result);
                if (parsed.error) {
                    console.log('   Error:', parsed.error);
                }
                if (parsed.result) {
                    console.log('   Result:', parsed.result);
                }
            } catch (e) {
                console.log('   Raw:', event.data);
                console.log('   Parse error:', e.message);
            }
        };
        
        ws.onerror = (error) => {
            console.error('❌ WebSocket error:', error.message);
        };
        
        ws.onclose = (event) => {
            console.log(`🔌 Connection closed: ${event.code} - ${event.reason}`);
            process.exit(0);
        };
        
    } catch (error) {
        console.error('❌ Debug failed:', error);
        process.exit(1);
    }
}

debugAuth();
