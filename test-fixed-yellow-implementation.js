#!/usr/bin/env node
/**
 * Test REAL Yellow Network ERC-7824 Implementation
 * 
 * This script tests our fixed implementation using the real
 * Yellow Network credentials and proper ERC-7824 protocol.
 */

require('dotenv').config();

// Set the real credentials as environment variables
process.env.ENABLE_YELLOW_NETWORK = 'true';
process.env.YELLOW_CLEARNODE_URL = 'wss://clearnet.yellow.com/ws';
process.env.WALLET_PRIVATE_KEY = '0xc6354f2a405a24b97b0afefd1374d1ba490f3db8944217f8d53387cc9fdecaa2';
process.env.PARTICIPANT_ADDRESS = '0x5a6472782a098230e04A891a78BeEE1b7d48E90c';
process.env.APPLICATION_ADDRESS = '0x97fb10d5594d8d31df7839818fd52fc554e3e786bf819f3b25be8d8451ea7704';

const YellowNetworkService = require('./backend/services/YellowNetworkService');

async function testRealYellowImplementation() {
    console.log('🟡 Testing REAL Yellow Network ERC-7824 Implementation');
    console.log('=' .repeat(60));
    console.log('Using REAL credentials and ACTUAL ClearNode connection');
    console.log('');
    
    const service = new YellowNetworkService();
    
    try {
        // Test initialization
        console.log('🔧 Testing REAL initialization...');
        await service.initialize();
        console.log('✅ REAL initialization successful');
        
        // Wait a moment for connection
        await new Promise(resolve => setTimeout(resolve, 3000));
        
        if (service.isConnected) {
            console.log('✅ Successfully connected to REAL Yellow Network ClearNode');
            
            // Test REAL App Session creation
            console.log('\n📝 Testing REAL App Session creation...');
            const testOrderDetails = {
                orderId: 'test_order_' + Date.now(),
                makerAddress: '0x742d35Cc6635C0532925a3b8d80Ba1B9' + Math.random().toString(16).substr(2, 8),
                amount: '1000000', // 1 USDC
            };
            
            const session = await service.createOrderSession(testOrderDetails);
            console.log('✅ REAL App Session created:', session.sessionId);
            
            // Wait for response
            await new Promise(resolve => setTimeout(resolve, 5000));
            
        } else {
            console.log('⚠️  Connection to ClearNode not established');
        }
        
    } catch (error) {
        console.error('❌ REAL implementation test failed:', error.message);
        console.error('   Error details:', error.stack);
    } finally {
        // Cleanup
        if (service.ws) {
            service.ws.close();
        }
        console.log('\n🏁 Test completed');
    }
}

// Run the test
testRealYellowImplementation();
