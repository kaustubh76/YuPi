/**
 * Yellow Network API Routes
 * 
 * Backend API endpoints for Yellow Network integration
 * with the YuPI protocol.
 */

const express = require('express');
const YellowNetworkService = require('../services/YellowNetworkService');
const router = express.Router();

// Store Yellow Network service instances
const yellowServices = new Map();

/**
 * Initialize Yellow Network service for a user
 */
router.post('/initialize', async (req, res) => {
    try {
        const { userAddress, messageSigner } = req.body;
        
        if (!userAddress) {
            return res.status(400).json({
                error: 'Missing userAddress'
            });
        }
        
        console.log(`🟡 Initializing Yellow Network for user: ${userAddress}`);
        
        // Create new Yellow Network service instance
        const yellowService = new YellowNetworkService(userAddress);
        
        // Store service instance
        yellowServices.set(userAddress, yellowService);
        
        // Initialize the service
        await yellowService.initialize();
        
        res.json({
            success: true,
            message: 'Yellow Network initialized successfully',
            userAddress,
            status: yellowService.isConnected
        });
        
    } catch (error) {
        console.error('❌ Failed to initialize Yellow Network:', error);
        res.status(500).json({
            error: 'Failed to initialize Yellow Network',
            message: error.message
        });
    }
});

/**
 * Get Yellow Network status for a user
 */
router.get('/status/:userAddress', (req, res) => {
    try {
        const { userAddress } = req.params;
        const yellowService = yellowServices.get(userAddress);
        
        if (!yellowService) {
            return res.status(404).json({
                error: 'Yellow Network service not found',
                message: 'Please initialize Yellow Network first'
            });
        }
        
        res.json({
            success: true,
            status: {
                connected: yellowService.isConnected,
                sessionsCount: yellowService.appSessions.size,
                userAddress
            }
        });
        
    } catch (error) {
        console.error('❌ Failed to get Yellow Network status:', error);
        res.status(500).json({
            error: 'Failed to get Yellow Network status',
            message: error.message
        });
    }
});

/**
 * Create Yellow Network session for order processing
 */
router.post('/session/create', async (req, res) => {
    try {
        const { userAddress, orderDetails } = req.body;
        
        if (!userAddress || !orderDetails) {
            return res.status(400).json({
                error: 'Missing required parameters',
                message: 'userAddress and orderDetails are required'
            });
        }
        
        const yellowService = yellowServices.get(userAddress);
        if (!yellowService) {
            return res.status(404).json({
                error: 'Yellow Network service not found',
                message: 'Please initialize Yellow Network first'
            });
        }
        
        console.log(`🟡 Creating Yellow Network session for order: ${orderDetails.orderId}`);
        
        const session = await yellowService.createOrderSession(orderDetails);
        
        res.json({
            success: true,
            message: 'Session created successfully',
            session
        });
        
    } catch (error) {
        console.error('❌ Failed to create Yellow Network session:', error);
        res.status(500).json({
            error: 'Failed to create session',
            message: error.message
        });
    }
});

/**
 * Process instant payment via Yellow Network
 */
router.post('/payment/instant', async (req, res) => {
    try {
        const { userAddress, paymentDetails } = req.body;
        
        if (!userAddress || !paymentDetails) {
            return res.status(400).json({
                error: 'Missing required parameters',
                message: 'userAddress and paymentDetails are required'
            });
        }
        
        const yellowService = yellowServices.get(userAddress);
        if (!yellowService) {
            return res.status(404).json({
                error: 'Yellow Network service not found',
                message: 'Please initialize Yellow Network first'
            });
        }
        
        console.log(`💸 Processing instant Yellow Network payment for order: ${paymentDetails.orderId}`);
        
        const paymentResult = await yellowService.processInstantPayment(paymentDetails);
        
        res.json({
            success: true,
            message: 'Instant payment processed successfully',
            payment: paymentResult
        });
        
    } catch (error) {
        console.error('❌ Failed to process instant payment:', error);
        res.status(500).json({
            error: 'Failed to process instant payment',
            message: error.message
        });
    }
});

/**
 * Handle cross-chain settlement
 */
router.post('/settlement/cross-chain', async (req, res) => {
    try {
        const { userAddress, settlementDetails } = req.body;
        
        if (!userAddress || !settlementDetails) {
            return res.status(400).json({
                error: 'Missing required parameters',
                message: 'userAddress and settlementDetails are required'
            });
        }
        
        const yellowService = yellowServices.get(userAddress);
        if (!yellowService) {
            return res.status(404).json({
                error: 'Yellow Network service not found',
                message: 'Please initialize Yellow Network first'
            });
        }
        
        console.log(`🔄 Processing cross-chain settlement for order: ${settlementDetails.orderId}`);
        
        const settlementResult = await yellowService.handleCrossChainSettlement(settlementDetails);
        
        res.json({
            success: true,
            message: 'Cross-chain settlement processed successfully',
            settlement: settlementResult
        });
        
    } catch (error) {
        console.error('❌ Failed to process cross-chain settlement:', error);
        res.status(500).json({
            error: 'Failed to process cross-chain settlement',
            message: error.message
        });
    }
});

/**
 * Get unified balance across all chains
 */
router.get('/balance/:userAddress', async (req, res) => {
    try {
        const { userAddress } = req.params;
        
        const yellowService = yellowServices.get(userAddress);
        if (!yellowService) {
            return res.status(404).json({
                error: 'Yellow Network service not found',
                message: 'Please initialize Yellow Network first'
            });
        }
        
        console.log(`💰 Getting unified balance for user: ${userAddress}`);
        
        const balance = await yellowService.getUnifiedBalance(userAddress);
        
        res.json({
            success: true,
            balance,
            userAddress
        });
        
    } catch (error) {
        console.error('❌ Failed to get unified balance:', error);
        res.status(500).json({
            error: 'Failed to get unified balance',
            message: error.message
        });
    }
});

/**
 * Disconnect from Yellow Network
 */
router.post('/disconnect', async (req, res) => {
    try {
        const { userAddress } = req.body;
        
        if (!userAddress) {
            return res.status(400).json({
                error: 'Missing userAddress'
            });
        }
        
        const yellowService = yellowServices.get(userAddress);
        if (!yellowService) {
            return res.status(404).json({
                error: 'Yellow Network service not found'
            });
        }
        
        console.log(`🔌 Disconnecting Yellow Network for user: ${userAddress}`);
        
        await yellowService.disconnect();
        yellowServices.delete(userAddress);
        
        res.json({
            success: true,
            message: 'Disconnected from Yellow Network successfully',
            userAddress
        });
        
    } catch (error) {
        console.error('❌ Failed to disconnect from Yellow Network:', error);
        res.status(500).json({
            error: 'Failed to disconnect',
            message: error.message
        });
    }
});

/**
 * Get all active Yellow Network connections
 */
router.get('/connections', (req, res) => {
    try {
        const connections = Array.from(yellowServices.entries()).map(([userAddress, service]) => ({
            userAddress,
            connected: service.isConnected,
            sessionsCount: service.appSessions.size
        }));
        
        res.json({
            success: true,
            connections,
            totalConnections: connections.length
        });
        
    } catch (error) {
        console.error('❌ Failed to get connections:', error);
        res.status(500).json({
            error: 'Failed to get connections',
            message: error.message
        });
    }
});

/**
 * Health check endpoint
 */
router.get('/health', (req, res) => {
    res.json({
        success: true,
        message: 'Yellow Network API is healthy',
        timestamp: new Date().toISOString(),
        activeConnections: yellowServices.size
    });
});

// Cleanup on process exit
process.on('SIGINT', async () => {
    console.log('🛑 Shutting down Yellow Network services...');
    
    for (const [userAddress, service] of yellowServices.entries()) {
        try {
            await service.disconnect();
            console.log(`✅ Disconnected Yellow Network for user: ${userAddress}`);
        } catch (error) {
            console.error(`❌ Failed to disconnect for user ${userAddress}:`, error);
        }
    }
    
    yellowServices.clear();
    console.log('✅ All Yellow Network services shut down');
});

module.exports = router;
