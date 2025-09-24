/**
 * Yellow Node API Routes - Speed-First Backend Integration
 * 
 * Express.js routes for Yellow Network Node functionality.
 * The backend acts as a Yellow Network Node managing off-chain App Sessions.
 * 
 * Routes:
 * - POST /api/yellow-node/sessions - Create App Session
 * - GET /api/yellow-node/sessions - Get all sessions
 * - GET /api/yellow-node/sessions/:id - Get specific session
 * - POST /api/yellow-node/sessions/:id/orders - Process order in session
 * - POST /api/yellow-node/orders/:id/accept - Accept order
 * - POST /api/yellow-node/settlement - Coordinate settlement
 * - GET /api/yellow-node/status - Get node status
 */

const express = require('express');
const rateLimit = require('express-rate-limit');
const { body, param, validationResult } = require('express-validator');
const winston = require('winston');

const router = express.Router();

// Configure logger
const logger = winston.createLogger({
    level: process.env.LOG_LEVEL || 'info',
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json()
    ),
    defaultMeta: { service: 'yellow-node-api' },
    transports: [
        new winston.transports.Console({
            format: winston.format.combine(
                winston.format.colorize(),
                winston.format.simple()
            ),
        }),
    ],
});

// Rate limiting
const createRateLimit = (windowMs, max) => rateLimit({
    windowMs,
    max,
    message: { error: 'Too many requests, please try again later.' },
    standardHeaders: true,
    legacyHeaders: false,
});

// Apply different rate limits to different endpoints
const generalLimit = createRateLimit(15 * 60 * 1000, 100); // 100 requests per 15 minutes
const sessionLimit = createRateLimit(5 * 60 * 1000, 20);   // 20 sessions per 5 minutes
const orderLimit = createRateLimit(1 * 60 * 1000, 10);     // 10 orders per minute

// Middleware to get Yellow Node service
const getYellowNodeService = (req, res, next) => {
    const yellowNodeService = req.app.get('yellowNodeService');
    if (!yellowNodeService) {
        return res.status(500).json({ 
            error: 'Yellow Node service not available' 
        });
    }
    req.yellowNodeService = yellowNodeService;
    next();
};

// Validation middleware
const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            error: 'Validation failed',
            details: errors.array()
        });
    }
    next();
};

/**
 * POST /api/yellow-node/sessions
 * Create new App Session
 */
router.post('/sessions', 
    sessionLimit,
    [
        body('type').optional().isIn(['order_processing', 'payment_processing', 'settlement']),
        body('participants').isArray({ min: 1 }).withMessage('At least one participant required'),
        body('participants.*').isEthereumAddress().withMessage('Invalid Ethereum address'),
        body('orderData').optional().isObject(),
        body('metadata').optional().isObject()
    ],
    handleValidationErrors,
    getYellowNodeService,
    async (req, res) => {
        try {
            const { type, participants, orderData, metadata } = req.body;
            
            logger.info('🏗️ Creating new App Session', { 
                type, 
                participantCount: participants.length,
                hasOrderData: !!orderData 
            });
            
            const sessionParams = {
                type: type || 'order_processing',
                participants,
                orderData,
                metadata
            };
            
            const sessionData = await req.yellowNodeService.createAppSession(sessionParams);
            
            logger.info('✅ App Session created successfully', { 
                sessionId: sessionData.id 
            });
            
            res.status(201).json({
                success: true,
                data: {
                    sessionId: sessionData.id,
                    session: sessionData
                }
            });
            
        } catch (error) {
            logger.error('❌ App Session creation failed:', error);
            res.status(500).json({
                error: 'Failed to create App Session',
                message: error.message
            });
        }
    }
);

/**
 * GET /api/yellow-node/sessions
 * Get all active sessions
 */
router.get('/sessions',
    generalLimit,
    getYellowNodeService,
    async (req, res) => {
        try {
            const { status, limit = 50, offset = 0 } = req.query;
            
            const activeSessions = req.yellowNodeService.getAllActiveSessions();
            
            // Filter by status if provided
            let filteredSessions = activeSessions;
            if (status) {
                filteredSessions = activeSessions.filter(session => session.state === status);
            }
            
            // Apply pagination
            const paginatedSessions = filteredSessions
                .slice(parseInt(offset), parseInt(offset) + parseInt(limit));
            
            res.json({
                success: true,
                data: {
                    sessions: paginatedSessions,
                    total: filteredSessions.length,
                    limit: parseInt(limit),
                    offset: parseInt(offset)
                }
            });
            
        } catch (error) {
            logger.error('❌ Failed to fetch sessions:', error);
            res.status(500).json({
                error: 'Failed to fetch sessions',
                message: error.message
            });
        }
    }
);

/**
 * GET /api/yellow-node/sessions/:id
 * Get specific session by ID
 */
router.get('/sessions/:id',
    generalLimit,
    [
        param('id').notEmpty().withMessage('Session ID is required')
    ],
    handleValidationErrors,
    getYellowNodeService,
    async (req, res) => {
        try {
            const { id } = req.params;
            
            const sessionInfo = req.yellowNodeService.getSessionInfo(id);
            
            if (!sessionInfo) {
                return res.status(404).json({
                    error: 'Session not found',
                    sessionId: id
                });
            }
            
            res.json({
                success: true,
                data: {
                    session: sessionInfo
                }
            });
            
        } catch (error) {
            logger.error('❌ Failed to fetch session:', error);
            res.status(500).json({
                error: 'Failed to fetch session',
                message: error.message
            });
        }
    }
);

/**
 * POST /api/yellow-node/sessions/:id/orders
 * Process order in specific session
 */
router.post('/sessions/:id/orders',
    orderLimit,
    [
        param('id').notEmpty().withMessage('Session ID is required'),
        body('orderId').notEmpty().withMessage('Order ID is required'),
        body('amount').isNumeric().withMessage('Amount must be numeric'),
        body('asset').notEmpty().withMessage('Asset is required'),
        body('upiAddress').matches(/^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/).withMessage('Invalid UPI address'),
        body('priceRange').optional().isObject(),
        body('duration').optional().isNumeric()
    ],
    handleValidationErrors,
    getYellowNodeService,
    async (req, res) => {
        try {
            const { id: sessionId } = req.params;
            const orderData = req.body;
            
            logger.info('⚡ Processing order in session', { 
                sessionId, 
                orderId: orderData.orderId 
            });
            
            const result = await req.yellowNodeService.processOrderInSession(sessionId, orderData);
            
            logger.info('✅ Order processed successfully', { 
                sessionId, 
                orderId: orderData.orderId 
            });
            
            res.status(201).json({
                success: true,
                data: result
            });
            
        } catch (error) {
            logger.error('❌ Order processing failed:', error);
            res.status(500).json({
                error: 'Failed to process order',
                message: error.message
            });
        }
    }
);

/**
 * POST /api/yellow-node/orders/:id/accept
 * Accept order (typically called by resolvers)
 */
router.post('/orders/:id/accept',
    orderLimit,
    [
        param('id').notEmpty().withMessage('Order ID is required'),
        body('sessionId').notEmpty().withMessage('Session ID is required'),
        body('resolverAddress').isEthereumAddress().withMessage('Invalid resolver address'),
        body('acceptanceData').optional().isObject()
    ],
    handleValidationErrors,
    getYellowNodeService,
    async (req, res) => {
        try {
            const { id: orderId } = req.params;
            const { sessionId, resolverAddress, acceptanceData } = req.body;
            
            logger.info('🤝 Processing order acceptance', { 
                orderId, 
                sessionId, 
                resolverAddress 
            });
            
            const acceptance = {
                orderId,
                resolverAddress,
                acceptedAt: Date.now(),
                ...acceptanceData
            };
            
            const result = await req.yellowNodeService.handleOrderAcceptance(sessionId, acceptance);
            
            logger.info('✅ Order acceptance processed', { 
                orderId, 
                sessionId 
            });
            
            res.json({
                success: true,
                data: result
            });
            
        } catch (error) {
            logger.error('❌ Order acceptance failed:', error);
            res.status(500).json({
                error: 'Failed to accept order',
                message: error.message
            });
        }
    }
);

/**
 * POST /api/yellow-node/settlement
 * Coordinate cross-chain settlement
 */
router.post('/settlement',
    orderLimit,
    [
        body('sessionId').notEmpty().withMessage('Session ID is required'),
        body('orderId').notEmpty().withMessage('Order ID is required'),
        body('settlementData').isObject().withMessage('Settlement data is required'),
        body('settlementData.amount').isNumeric().withMessage('Settlement amount must be numeric'),
        body('settlementData.asset').notEmpty().withMessage('Settlement asset is required'),
        body('settlementData.fromChain').optional().isString(),
        body('settlementData.toChain').optional().isString()
    ],
    handleValidationErrors,
    getYellowNodeService,
    async (req, res) => {
        try {
            const { sessionId, orderId, settlementData } = req.body;
            
            logger.info('🌉 Coordinating settlement', { 
                sessionId, 
                orderId,
                amount: settlementData.amount,
                asset: settlementData.asset 
            });
            
            const result = await req.yellowNodeService.coordinateSettlement(sessionId, {
                orderId,
                ...settlementData
            });
            
            logger.info('✅ Settlement coordinated', { 
                sessionId, 
                orderId 
            });
            
            res.json({
                success: true,
                data: result
            });
            
        } catch (error) {
            logger.error('❌ Settlement coordination failed:', error);
            res.status(500).json({
                error: 'Failed to coordinate settlement',
                message: error.message
            });
        }
    }
);

/**
 * POST /api/yellow-node/sessions/:id/state
 * Update session state
 */
router.post('/sessions/:id/state',
    orderLimit,
    [
        param('id').notEmpty().withMessage('Session ID is required'),
        body('state').isIn([
            'initializing', 'active', 'processing_order', 'order_accepted', 
            'payment_processing', 'settling', 'completed', 'failed', 
            'expired', 'cancelled', 'archived'
        ]).withMessage('Invalid state'),
        body('data').optional().isObject()
    ],
    handleValidationErrors,
    getYellowNodeService,
    async (req, res) => {
        try {
            const { id: sessionId } = req.params;
            const { state, data } = req.body;
            
            logger.info('📊 Updating session state', { 
                sessionId, 
                newState: state 
            });
            
            const updatedSession = await req.yellowNodeService.updateSessionState(sessionId, {
                state,
                data
            });
            
            logger.info('✅ Session state updated', { 
                sessionId, 
                state 
            });
            
            res.json({
                success: true,
                data: {
                    session: updatedSession
                }
            });
            
        } catch (error) {
            logger.error('❌ Session state update failed:', error);
            res.status(500).json({
                error: 'Failed to update session state',
                message: error.message
            });
        }
    }
);

/**
 * GET /api/yellow-node/status
 * Get Yellow Node status
 */
router.get('/status',
    generalLimit,
    getYellowNodeService,
    async (req, res) => {
        try {
            const nodeStatus = req.yellowNodeService.getNodeStatus();
            
            res.json({
                success: true,
                data: {
                    status: nodeStatus,
                    timestamp: Date.now(),
                    uptime: process.uptime(),
                    environment: process.env.NODE_ENV || 'development'
                }
            });
            
        } catch (error) {
            logger.error('❌ Failed to get node status:', error);
            res.status(500).json({
                error: 'Failed to get node status',
                message: error.message
            });
        }
    }
);

/**
 * GET /api/yellow-node/health
 * Health check endpoint
 */
router.get('/health',
    async (req, res) => {
        try {
            const yellowNodeService = req.app.get('yellowNodeService');
            
            const health = {
                status: 'healthy',
                timestamp: Date.now(),
                services: {
                    yellowNode: yellowNodeService ? 'available' : 'unavailable',
                    database: 'connected', // Add actual DB check if needed
                    yellowNetwork: yellowNodeService?.getNodeStatus().connected ? 'connected' : 'disconnected'
                }
            };
            
            const isHealthy = Object.values(health.services).every(status => 
                status === 'available' || status === 'connected'
            );
            
            res.status(isHealthy ? 200 : 503).json({
                success: isHealthy,
                data: health
            });
            
        } catch (error) {
            res.status(503).json({
                success: false,
                error: 'Health check failed',
                message: error.message
            });
        }
    }
);

/**
 * Error handling middleware
 */
router.use((error, req, res, next) => {
    logger.error('Yellow Node API error:', error);
    
    res.status(500).json({
        error: 'Internal server error',
        message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
    });
});

module.exports = router;
