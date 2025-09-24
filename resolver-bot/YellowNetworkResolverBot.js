/**
 * Yellow Network Resolver Bot Integration
 * 
 * Enhanced resolver bot with Yellow Network state channel capabilities
 * for instant, gas-free order processing and cross-chain settlements.
 */

const YellowNetworkService = require('../backend/services/YellowNetworkService');
const { ethers } = require("ethers");
const winston = require("winston");

// Configure logger for Yellow integration
const yellowLogger = winston.createLogger({
    level: process.env.LOG_LEVEL || "info",
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json()
    ),
    defaultMeta: { service: "yellow-resolver" },
    transports: [
        new winston.transports.File({ filename: "yellow-error.log", level: "error" }),
        new winston.transports.File({ filename: "yellow-combined.log" }),
        new winston.transports.Console({
            format: winston.format.combine(
                winston.format.colorize(),
                winston.format.simple()
            ),
        }),
    ],
});

class YellowNetworkResolverBot {
    constructor(originalResolverBot) {
        this.resolverBot = originalResolverBot;
        this.yellowService = new YellowNetworkService();
        this.isYellowEnabled = process.env.ENABLE_YELLOW_NETWORK === 'true';
        this.logger = yellowLogger;
        
        // Yellow Network specific configuration
        this.yellowConfig = {
            enableInstantPayments: process.env.YELLOW_INSTANT_PAYMENTS === 'true',
            enableCrossChain: process.env.YELLOW_CROSS_CHAIN === 'true',
            defaultAsset: process.env.YELLOW_DEFAULT_ASSET || 'usdc',
            stakeAmount: process.env.YELLOW_STAKE_AMOUNT || '1000000' // 1 USDC
        };
        
        this.logger.info('🟡 Yellow Network Resolver Bot initialized');
    }

    /**
     * Initialize Yellow Network integration
     */
    async initialize() {
        try {
            if (!this.isYellowEnabled) {
                this.logger.info('🔶 Yellow Network integration disabled');
                return false;
            }

            this.logger.info('🟡 Initializing Yellow Network integration...');
            
            // Create message signer for Yellow Network
            const messageSigner = async (message) => {
                return await this.resolverBot.wallet.signMessage(message);
            };
            
            // Initialize Yellow Network service
            await this.yellowService.initialize(messageSigner, this.resolverBot.wallet.address);
            
            // Setup Yellow Network event handlers
            this.setupYellowEventHandlers();
            
            this.logger.info('✅ Yellow Network integration initialized successfully');
            return true;
            
        } catch (error) {
            this.logger.error('❌ Failed to initialize Yellow Network integration:', error);
            return false;
        }
    }

    /**
     * Enhanced order processing with Yellow Network state channels
     */
    async processOrderWithYellow(orderId) {
        try {
            this.logger.info(`🟡 Processing order ${orderId} with Yellow Network...`);
            
            // Step 1: Read order details from contract
            const orderDetails = await this.resolverBot.readOrderFromContract(orderId);
            
            if (!orderDetails) {
                throw new Error(`Order ${orderId} not found`);
            }
            
            this.logger.info('📋 Order details retrieved:', {
                orderId,
                amount: orderDetails.amount,
                maker: orderDetails.maker,
                recipientUpi: orderDetails.recipientUpiAddress
            });
            
            // Step 2: Create Yellow Network session for this order
            if (this.isYellowEnabled) {
                await this.createYellowOrderSession(orderDetails, orderId);
            }
            
            // Step 3: Process instant payment via Yellow Network (if enabled)
            let paymentResult;
            if (this.yellowConfig.enableInstantPayments && this.isYellowEnabled) {
                paymentResult = await this.processInstantYellowPayment(orderDetails, orderId);
            } else {
                // Fallback to traditional RazorpayX payment
                paymentResult = await this.resolverBot.processOrderPayment(orderId);
            }
            
            // Step 4: Handle cross-chain settlement (if needed)
            if (this.yellowConfig.enableCrossChain && paymentResult.success) {
                await this.handleCrossChainSettlement(orderDetails, orderId);
            }
            
            // Step 5: Display enhanced success message
            this.displayYellowPaymentSuccess(orderDetails, paymentResult, orderId);
            
            return paymentResult;
            
        } catch (error) {
            this.logger.error(`❌ Failed to process order ${orderId} with Yellow Network:`, error);
            throw error;
        }
    }

    /**
     * Create Yellow Network session for order processing
     */
    async createYellowOrderSession(orderDetails, orderId) {
        try {
            this.logger.info(`🟡 Creating Yellow Network session for order ${orderId}...`);
            
            const sessionDetails = {
                orderId,
                makerAddress: orderDetails.maker,
                amount: orderDetails.amount,
                resolverStake: this.yellowConfig.stakeAmount
            };
            
            const session = await this.yellowService.createOrderSession(sessionDetails);
            
            this.logger.info('✅ Yellow Network session created:', {
                sessionId: session.sessionId,
                orderId
            });
            
            return session;
            
        } catch (error) {
            this.logger.error(`❌ Failed to create Yellow session for order ${orderId}:`, error);
            throw error;
        }
    }

    /**
     * Process instant payment via Yellow Network state channels
     */
    async processInstantYellowPayment(orderDetails, orderId) {
        try {
            this.logger.info(`💸 Processing instant Yellow Network payment for order ${orderId}...`);
            
            // Calculate payment amount
            const amountInrWei = BigInt(orderDetails.amount);
            const amountInr = Number(ethers.formatEther(amountInrWei));
            const amountPaise = Math.round(amountInr * 100);
            
            const paymentDetails = {
                orderId,
                amount: amountPaise,
                recipient: orderDetails.maker,
                upiAddress: orderDetails.recipientUpiAddress,
                asset: this.yellowConfig.defaultAsset
            };
            
            // Process instant payment via Yellow Network
            const yellowPayment = await this.yellowService.processInstantPayment(paymentDetails);
            
            if (yellowPayment.success) {
                this.logger.info('✅ Instant Yellow Network payment successful');
                
                // Still process RazorpayX payment for UPI transfer
                const razorpayResult = await this.resolverBot.createVPAPayout({
                    recipientUpiAddress: orderDetails.recipientUpiAddress,
                    amountPaise,
                    orderId
                });
                
                return {
                    success: true,
                    yellowPayment,
                    razorpayResult,
                    paymentMethod: 'yellow_network_instant',
                    gasUsed: 0,
                    instantSettlement: true
                };
            } else {
                throw new Error('Yellow Network payment failed');
            }
            
        } catch (error) {
            this.logger.error(`❌ Instant Yellow payment failed for order ${orderId}:`, error);
            
            // Fallback to traditional payment
            this.logger.info('🔄 Falling back to traditional payment method...');
            return await this.resolverBot.processOrderPayment(orderId);
        }
    }

    /**
     * Handle cross-chain settlement for multi-chain orders
     */
    async handleCrossChainSettlement(orderDetails, orderId) {
        try {
            this.logger.info(`🔄 Handling cross-chain settlement for order ${orderId}...`);
            
            // Determine if cross-chain settlement is needed
            const settlementDetails = {
                orderId,
                fromChain: 'sepolia', // Current chain
                toChain: this.determineBestChain(orderDetails),
                amount: orderDetails.amount,
                asset: this.yellowConfig.defaultAsset
            };
            
            if (settlementDetails.fromChain !== settlementDetails.toChain) {
                const settlement = await this.yellowService.handleCrossChainSettlement(settlementDetails);
                
                this.logger.info('✅ Cross-chain settlement completed:', {
                    orderId,
                    settlementId: settlement.settlementId
                });
                
                return settlement;
            } else {
                this.logger.info('ℹ️ No cross-chain settlement needed for order:', orderId);
                return null;
            }
            
        } catch (error) {
            this.logger.error(`❌ Cross-chain settlement failed for order ${orderId}:`, error);
            // Don't throw - this is an optional enhancement
            return null;
        }
    }

    /**
     * Determine the best chain for settlement based on order characteristics
     */
    determineBestChain(orderDetails) {
        // Simple logic - can be enhanced based on gas costs, liquidity, etc.
        const amount = BigInt(orderDetails.amount);
        const amountInEth = Number(ethers.formatEther(amount));
        
        if (amountInEth < 100) {
            return 'polygon'; // Better for small amounts
        } else if (amountInEth < 1000) {
            return 'sepolia'; // Current chain
        } else {
            return 'ethereum'; // Better for large amounts
        }
    }

    /**
     * Setup Yellow Network event handlers
     */
    setupYellowEventHandlers() {
        this.logger.info('🔧 Setting up Yellow Network event handlers...');
        
        // Handle session creation
        this.yellowService.on('session_created', (message) => {
            this.logger.info('✅ Yellow session created:', message.sessionId);
        });
        
        // Handle incoming payments
        this.yellowService.on('payment', (message) => {
            this.logger.info('💰 Yellow payment received:', {
                amount: message.amount,
                sender: message.sender
            });
        });
        
        // Handle balance updates
        this.yellowService.on('balance_update', (message) => {
            this.logger.info('💰 Yellow balance updated:', message.balance);
        });
        
        // Handle errors
        this.yellowService.on('error', (message) => {
            this.logger.error('❌ Yellow Network error:', message.error);
        });
    }

    /**
     * Display enhanced payment success message with Yellow Network details
     */
    displayYellowPaymentSuccess(orderDetails, paymentResult, orderId) {
        const amountInrWei = BigInt(orderDetails.amount);
        const amountInr = Number(ethers.formatEther(amountInrWei));
        const amountPaise = Math.round(amountInr * 100);
        
        console.log("=" .repeat(80));
        console.log("🟡 YELLOW NETWORK PAYMENT COMPLETED! 🟡");
        console.log("=" .repeat(80));
        console.log(`📋 Order ID: ${orderId}`);
        console.log(`💰 Amount: ₹${amountInr.toFixed(2)} (${amountPaise} paise)`);
        console.log(`🏦 Recipient UPI: ${orderDetails.recipientUpiAddress}`);
        
        if (paymentResult.yellowPayment) {
            console.log(`⚡ Yellow Payment ID: ${paymentResult.yellowPayment.paymentId}`);
            console.log(`🚀 Instant Settlement: ${paymentResult.instantSettlement ? 'YES' : 'NO'}`);
            console.log(`⛽ Gas Used: ${paymentResult.gasUsed} (Gas-free!)`);
        }
        
        if (paymentResult.razorpayResult) {
            console.log(`🆔 RazorpayX Payout ID: ${paymentResult.razorpayResult.payoutId}`);
            console.log(`🔗 UTR: ${paymentResult.razorpayResult.utr || 'Processing...'}`);
        }
        
        console.log(`📊 Payment Method: ${paymentResult.paymentMethod || 'traditional'}`);
        console.log(`⏰ Processed At: ${new Date().toISOString()}`);
        console.log(`🤖 Processed By: Yellow Resolver Bot (${this.resolverBot.wallet.address})`);
        
        if (this.isYellowEnabled) {
            console.log(`🟡 Yellow Network: ENABLED`);
            console.log(`⚡ Instant Payments: ${this.yellowConfig.enableInstantPayments ? 'ON' : 'OFF'}`);
            console.log(`🔄 Cross-Chain: ${this.yellowConfig.enableCrossChain ? 'ON' : 'OFF'}`);
        }
        
        console.log("=" .repeat(80));
    }

    /**
     * Get unified balance across all chains via Yellow Network
     */
    async getUnifiedBalance() {
        try {
            if (!this.isYellowEnabled) {
                return null;
            }
            
            this.logger.info('💰 Getting unified balance via Yellow Network...');
            const balance = await this.yellowService.getUnifiedBalance();
            
            this.logger.info('✅ Unified balance retrieved:', balance);
            return balance;
            
        } catch (error) {
            this.logger.error('❌ Failed to get unified balance:', error);
            return null;
        }
    }

    /**
     * Enhanced order acceptance with Yellow Network pre-validation
     */
    async acceptOrderWithYellow(orderId, acceptedPrice) {
        try {
            this.logger.info(`🟡 Accepting order ${orderId} with Yellow Network integration...`);
            
            // Step 1: Pre-validate with Yellow Network (check unified balance, etc.)
            if (this.isYellowEnabled) {
                const balance = await this.getUnifiedBalance();
                if (balance && balance.usdc < parseInt(this.yellowConfig.stakeAmount)) {
                    this.logger.warn('⚠️ Insufficient unified balance for Yellow Network stake');
                }
            }
            
            // Step 2: Accept order via traditional method
            const acceptResult = await this.resolverBot.acceptOrder(orderId, acceptedPrice);
            
            // Step 3: If successful, process with Yellow Network
            if (acceptResult && acceptResult.success) {
                await this.processOrderWithYellow(orderId);
            }
            
            return acceptResult;
            
        } catch (error) {
            this.logger.error(`❌ Failed to accept order ${orderId} with Yellow integration:`, error);
            throw error;
        }
    }

    /**
     * Cleanup Yellow Network resources
     */
    async cleanup() {
        this.logger.info('🔌 Cleaning up Yellow Network integration...');
        
        if (this.yellowService) {
            await this.yellowService.disconnect();
        }
        
        this.logger.info('✅ Yellow Network cleanup completed');
    }

    /**
     * Get Yellow Network status
     */
    getYellowStatus() {
        return {
            enabled: this.isYellowEnabled,
            connected: this.yellowService ? this.yellowService.isConnected() : false,
            config: this.yellowConfig,
            sessions: this.yellowService ? this.yellowService.sessions.size : 0
        };
    }
}

module.exports = YellowNetworkResolverBot;
