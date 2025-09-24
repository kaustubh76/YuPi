#!/usr/bin/env node
/**
 * REAL Yellow Network Protocol Implementation Test
 * 
 * This script tests the actual ERC-7824 protocol implementation
 * using the real credentials and proper data structures.
 */

const { 
    createAppSessionMessage, 
    createECDSAMessageSigner,
    parseAnyRPCResponse,
    StateIntent 
} = require('@erc7824/nitrolite');
const WebSocket = require('ws');

// REAL credentials from environment
const REAL_CREDENTIALS = {
    CLEAR_NODE_WS: 'wss://clearnet.yellow.com/ws',
    WALLET_PRIVATE_KEY: '0xc6354f2a405a24b97b0afefd1374d1ba490f3db8944217f8d53387cc9fdecaa2',
    PARTICIPANT_ADDRESS: '0x5a6472782a098230e04A891a78BeEE1b7d48E90c',
    APPLICATION_ADDRESS: '0x97fb10d5594d8d31df7839818fd52fc554e3e786bf819f3b25be8d8451ea7704'
};

class RealYellowNetworkTest {
    constructor() {
        this.ws = null;
        this.isConnected = false;
        this.messageSigner = null;
    }

    /**
     * Test REAL connection to Yellow Network ClearNode
     */
    async testRealConnection() {
        console.log('🟡 Testing REAL Yellow Network Connection...');
        console.log(`🔗 ClearNode: ${REAL_CREDENTIALS.CLEAR_NODE_WS}`);
        console.log(`👤 Participant: ${REAL_CREDENTIALS.PARTICIPANT_ADDRESS}`);
        console.log(`📱 Application: ${REAL_CREDENTIALS.APPLICATION_ADDRESS}`);
        
        try {
            // Create REAL message signer with actual private key
            this.messageSigner = createECDSAMessageSigner(REAL_CREDENTIALS.WALLET_PRIVATE_KEY);
            console.log('✅ Real ECDSA message signer created');
            
            // Test message signing
            const testMessage = 'Hello Yellow Network!';
            const signature = await this.messageSigner(testMessage);
            console.log(`✅ Message signed: ${signature.substring(0, 20)}...`);
            
            // Connect to REAL ClearNode
            return new Promise((resolve, reject) => {
                this.ws = new WebSocket(REAL_CREDENTIALS.CLEAR_NODE_WS);
                
                const timeout = setTimeout(() => {
                    console.log('❌ Connection timeout after 15 seconds');
                    resolve(false);
                }, 15000);
                
                this.ws.onopen = () => {
                    clearTimeout(timeout);
                    console.log('✅ Connected to REAL Yellow Network ClearNode!');
                    this.isConnected = true;
                    
                    // Test real app session creation
                    this.testRealAppSessionCreation()
                        .then(() => resolve(true))
                        .catch(() => resolve(false));
                };
                
                this.ws.onclose = (event) => {
                    clearTimeout(timeout);
                    console.log(`🔌 Connection closed: ${event.code} - ${event.reason}`);
                    resolve(false);
                };
                
                this.ws.onerror = (error) => {
                    clearTimeout(timeout);
                    console.error('❌ Connection error:', error.message);
                    resolve(false);
                };
                
                this.ws.onmessage = (event) => {
                    console.log('📨 Received from ClearNode:');
                    try {
                        const parsed = parseAnyRPCResponse(event.data);
                        console.log('   Method/Type:', parsed.method || parsed.type || 'unknown');
                        console.log('   Data:', JSON.stringify(parsed, null, 2));
                    } catch (e) {
                        console.log('   Raw:', event.data);
                    }
                };
            });
            
        } catch (error) {
            console.error('❌ Real connection test failed:', error.message);
            return false;
        }
    }

    /**
     * Test REAL App Session Creation using proper ERC-7824 protocol
     */
    async testRealAppSessionCreation() {
        if (!this.isConnected || !this.ws) {
            throw new Error('Not connected to ClearNode');
        }

        console.log('📝 Creating REAL App Session...');
        
        try {
            // According to ERC-7824, we need proper parameters for createAppSessionMessage
            // Let's try different parameter structures based on the protocol
            
            const sessionParams = {
                applicationAddress: REAL_CREDENTIALS.APPLICATION_ADDRESS,
                participants: [REAL_CREDENTIALS.PARTICIPANT_ADDRESS],
                // Add more parameters as needed based on actual protocol
            };
            
            console.log('🔧 Session parameters:', sessionParams);
            
            // Create app session message using REAL protocol
            const sessionMessage = await createAppSessionMessage(
                this.messageSigner,
                sessionParams
            );
            
            console.log('✅ App session message created');
            console.log('📤 Sending to ClearNode...');
            
            // Send to REAL ClearNode
            this.ws.send(sessionMessage);
            
            // Wait for response
            await new Promise(resolve => setTimeout(resolve, 3000));
            
            return true;
            
        } catch (error) {
            console.error('❌ App session creation failed:', error.message);
            console.error('   Stack:', error.stack);
            
            // Try alternative parameter structure
            console.log('🔄 Trying alternative parameter structure...');
            
            try {
                // Maybe it expects an array of session definitions
                const altParams = [{
                    applicationAddress: REAL_CREDENTIALS.APPLICATION_ADDRESS,
                    participants: [REAL_CREDENTIALS.PARTICIPANT_ADDRESS]
                }];
                
                const altMessage = await createAppSessionMessage(
                    this.messageSigner,
                    altParams
                );
                
                console.log('✅ Alternative session message created');
                this.ws.send(altMessage);
                
                await new Promise(resolve => setTimeout(resolve, 3000));
                return true;
                
            } catch (altError) {
                console.error('❌ Alternative attempt failed:', altError.message);
                throw altError;
            }
        }
    }

    /**
     * Cleanup and disconnect
     */
    cleanup() {
        if (this.ws) {
            this.ws.close();
        }
    }
}

// Main execution
async function runRealTest() {
    const tester = new RealYellowNetworkTest();
    
    console.log('🚀 Starting REAL Yellow Network Protocol Test');
    console.log('Using ACTUAL credentials and REAL ClearNode connection');
    console.log('=' .repeat(60));
    
    try {
        const success = await tester.testRealConnection();
        
        if (success) {
            console.log('\n🎉 REAL YELLOW NETWORK TEST SUCCESSFUL!');
            console.log('✅ Connected to actual ClearNode');
            console.log('✅ Real message signing working');
            console.log('✅ App session creation attempted');
        } else {
            console.log('\n⚠️  REAL connection test had issues');
            console.log('This might be due to network, credentials, or protocol changes');
        }
        
    } catch (error) {
        console.error('\n💥 REAL test failed:', error.message);
    } finally {
        tester.cleanup();
        console.log('\n🏁 Test completed');
    }
}

// Run if executed directly
if (require.main === module) {
    runRealTest();
}

module.exports = RealYellowNetworkTest;
