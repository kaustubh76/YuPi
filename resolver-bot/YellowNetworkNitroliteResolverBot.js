/**
 * Yellow Network Nitrolite Resolver Bot
 * 
 * Enhanced resolver bot following official Nitrolite patterns from:
 * - Chapter 3: Session Authentication
 * - Chapter 4: Balance Display
 * - Final: P2P Transfers
 * 
 * Integrates with YuPI platform for gas-free order processing
 */

const YellowNetworkNitroliteService = require('../backend/services/YellowNetworkNitroliteService');
const { EventEmitter } = require('events');

class YellowNetworkNitroliteResolverBot extends EventEmitter {
    constructor(options = {}) {
        super();
        
        this.yellowService = new YellowNetworkNitroliteService({
            clearnodeUrl: options.clearnodeUrl || process.env.VITE_NITROLITE_WS_URL,
            appName: options.appName || 'YuPI-Resolver',
            scope: options.scope || 'yupi-resolver.app'
        });
        
        // Bot configuration
        this.isActive = false;
        this.processedOrders = new Map();
        this.stats = {
            totalOrders: 0,
            successfulOrders: 0,
            failedOrders: 0,
            gasSaved: 0,
            totalValue: 0
        };
        
        // Set up event listeners
        this.setupEventListeners();
        
        console.log('🤖 YellowNetworkNitroliteResolverBot initialized');
    }

    setupEventListeners() {
        this.yellowService.on('connected', () => {
            console.log('🟡 Yellow Network connected - Bot ready');
            this.emit('serviceConnected');
        });

        this.yellowService.on('authenticated', () => {
            console.log('🔐 Yellow Network authenticated - Bot active');
            this.isActive = true;
            this.emit('authenticated');
        });

        this.yellowService.on('disconnected', () => {
            console.log('📡 Yellow Network disconnected - Bot inactive');
            this.isActive = false;
            this.emit('serviceDisconnected');
        });

        this.yellowService.on('orderProcessed', (result) => {
            this.updateStats(result);
            this.emit('orderProcessed', result);
        });

        this.yellowService.on('transferCompleted', (transfer) => {
            console.log('✅ Transfer completed via Yellow Network');
            this.emit('transferCompleted', transfer);
        });

        this.yellowService.on('balancesUpdated', (balances) => {
            this.emit('balancesUpdated', balances);
        });

        this.yellowService.on('error', (error) => {
            console.error('❌ Yellow Network error:', error);
            this.emit('error', error);
        });
    }

    // Initialize with wallet connection (Chapter 1 patterns)
    async initialize(walletClient, account) {
        try {
            console.log('🚀 Initializing Yellow Network Resolver Bot...');
            
            // Step 1: Generate session key (Chapter 3)
            this.yellowService.generateSessionKey();
            
            // Step 2: Connect to ClearNode (Chapter 2)
            this.yellowService.connect();
            
            // Wait for connection
            await this.waitForConnection();
            
            // Step 3: Authenticate session (Chapter 3)
            const authSuccess = await this.yellowService.authenticateSession(walletClient, account);
            if (!authSuccess) {
                throw new Error('Authentication failed');
            }
            
            // Wait for authentication
            await this.waitForAuthentication();
            
            // Step 4: Fetch initial balances (Chapter 4)
            await this.yellowService.fetchBalances(account);
            
            console.log('✅ Yellow Network Resolver Bot initialized successfully');
            return true;
            
        } catch (error) {
            console.error('❌ Bot initialization failed:', error);
            throw error;
        }
    }

    // Main order processing method following official patterns
    async processOrder(order) {
        if (!this.isActive) {
            throw new Error('Yellow Network service not active');
        }

        const startTime = Date.now();
        console.log(`🔄 Processing order ${order.id} via Yellow Network...`);

        try {
            // Validate order
            this.validateOrder(order);
            
            // Process through Yellow Network service
            const result = await this.yellowService.processOrder(order);
            
            // Track processing
            this.processedOrders.set(order.id, {
                ...result,
                processedAt: Date.now(),
                processingTime: Date.now() - startTime
            });

            // Update statistics
            this.stats.totalOrders++;
            this.stats.successfulOrders++;
            this.stats.gasSaved += parseFloat(result.gasFeeSaved || 0);
            this.stats.totalValue += parseFloat(order.amount || 0);

            console.log(`✅ Order ${order.id} processed successfully in ${Date.now() - startTime}ms`);
            console.log(`   Gas saved: ${result.gasFeeSaved} ETH`);
            console.log(`   Channel: ${result.channelId}`);

            return result;

        } catch (error) {
            console.error(`❌ Order ${order.id} processing failed:`, error);
            
            this.stats.totalOrders++;
            this.stats.failedOrders++;
            
            // Store failed order info
            this.processedOrders.set(order.id, {
                success: false,
                error: error.message,
                processedAt: Date.now(),
                processingTime: Date.now() - startTime
            });

            throw error;
        }
    }

    // P2P Transfer implementation (Final Chapter)
    async executeTransfer(recipient, amount, asset = 'usdc') {
        if (!this.isActive) {
            throw new Error('Yellow Network service not active');
        }

        try {
            console.log(`💸 Executing transfer: ${amount} ${asset.toUpperCase()} to ${recipient}`);
            
            const result = await this.yellowService.createTransfer(recipient, amount, asset);
            
            if (result.success) {
                console.log('✅ Transfer executed successfully');
                this.emit('transferExecuted', { recipient, amount, asset });
            }
            
            return result;
            
        } catch (error) {
            console.error('❌ Transfer execution failed:', error);
            throw error;
        }
    }

    // Balance management (Chapter 4)
    async getBalances() {
        if (!this.isActive) {
            return null;
        }

        return this.yellowService.getBalances();
    }

    async refreshBalances(account) {
        if (!this.isActive) {
            throw new Error('Yellow Network service not active');
        }

        return await this.yellowService.fetchBalances(account);
    }

    // Order validation
    validateOrder(order) {
        if (!order.id) {
            throw new Error('Order ID is required');
        }

        if (!order.amount || parseFloat(order.amount) <= 0) {
            throw new Error('Valid order amount is required');
        }

        if (this.processedOrders.has(order.id)) {
            throw new Error(`Order ${order.id} already processed`);
        }

        console.log(`✅ Order ${order.id} validation passed`);
    }

    // Utility methods
    async waitForConnection(timeout = 10000) {
        return new Promise((resolve, reject) => {
            if (this.yellowService.getStatus() === 'Connected') {
                resolve();
                return;
            }

            const timer = setTimeout(() => {
                reject(new Error('Connection timeout'));
            }, timeout);

            this.yellowService.once('connected', () => {
                clearTimeout(timer);
                resolve();
            });
        });
    }

    async waitForAuthentication(timeout = 15000) {
        return new Promise((resolve, reject) => {
            if (this.yellowService.isAuthenticated) {
                resolve();
                return;
            }

            const timer = setTimeout(() => {
                reject(new Error('Authentication timeout'));
            }, timeout);

            this.yellowService.once('authenticated', () => {
                clearTimeout(timer);
                resolve();
            });
        });
    }

    updateStats(result) {
        if (result.success) {
            this.stats.gasSaved += parseFloat(result.gasFeeSaved || 0);
        }
    }

    // Status and monitoring
    getStatus() {
        return {
            isActive: this.isActive,
            yellowNetworkStatus: this.yellowService.getStatus(),
            isAuthenticated: this.yellowService.isAuthenticated,
            processedOrdersCount: this.processedOrders.size,
            stats: { ...this.stats }
        };
    }

    getProcessedOrder(orderId) {
        return this.processedOrders.get(orderId);
    }

    getAllProcessedOrders() {
        return Array.from(this.processedOrders.entries()).map(([id, data]) => ({
            id,
            ...data
        }));
    }

    // Health check
    async healthCheck() {
        const status = this.getStatus();
        const health = {
            status: this.isActive ? 'healthy' : 'unhealthy',
            yellowNetwork: {
                connected: status.yellowNetworkStatus === 'Connected',
                authenticated: status.isAuthenticated
            },
            stats: status.stats,
            lastCheck: new Date().toISOString()
        };

        console.log('🏥 Health check:', health.status);
        return health;
    }

    // Performance metrics
    getPerformanceMetrics() {
        const orders = this.getAllProcessedOrders();
        const successful = orders.filter(o => o.success);
        
        const avgProcessingTime = successful.length > 0 
            ? successful.reduce((sum, o) => sum + (o.processingTime || 0), 0) / successful.length
            : 0;

        const successRate = this.stats.totalOrders > 0 
            ? (this.stats.successfulOrders / this.stats.totalOrders) * 100
            : 0;

        return {
            totalOrders: this.stats.totalOrders,
            successfulOrders: this.stats.successfulOrders,
            failedOrders: this.stats.failedOrders,
            successRate: successRate.toFixed(2) + '%',
            avgProcessingTime: Math.round(avgProcessingTime) + 'ms',
            totalGasSaved: this.stats.gasSaved.toFixed(6) + ' ETH',
            totalValueProcessed: this.stats.totalValue.toFixed(2) + ' USDC'
        };
    }

    // Cleanup
    async shutdown() {
        console.log('🛑 Shutting down Yellow Network Resolver Bot...');
        
        this.isActive = false;
        
        if (this.yellowService) {
            this.yellowService.disconnect();
        }
        
        this.removeAllListeners();
        
        console.log('✅ Yellow Network Resolver Bot shutdown complete');
    }
}

module.exports = YellowNetworkNitroliteResolverBot;
