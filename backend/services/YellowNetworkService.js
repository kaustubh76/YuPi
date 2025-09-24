/**
 * Yellow Network Oracle & Session Manager
 * 
 * Implements the "Persistent Channel, Ephemeral Sessions" architecture:
 * - Acts as trusted oracle for UPI payment verification
 * - Manages ephemeral App Sessions for each swap
 * - Provides backend signing authority for 3-party sessions [Maker, Resolver, Backend]
 * - Maintains persistent WebSocket connection to Yellow Network ClearNode
 * 
 * Architecture: Backend is the critical third participant in every session
 */

const { 
    createAppSessionMessage, 
    parseAnyRPCResponse, 
    createECDSAMessageSigner,
    createEIP712AuthMessageSigner,
    createAuthRequestMessage,
    createAuthVerifyMessageFromChallenge,
    createAuthVerifyMessage,
    parseAuthVerifyResponse,
    StateIntent,
    RPCMethod
} = require('@erc7824/nitrolite');
const WebSocket = require('ws');
const winston = require('winston');

// Configure logger
const logger = winston.createLogger({
    level: process.env.LOG_LEVEL || 'info',
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json()
    ),
    defaultMeta: { service: 'yellow-network' },
    transports: [
        new winston.transports.File({ filename: 'yellow-error.log', level: 'error' }),
        new winston.transports.File({ filename: 'yellow-combined.log' }),
        new winston.transports.Console({
            format: winston.format.combine(
                winston.format.colorize(),
                winston.format.simple()
            ),
        }),
    ],
});

class YellowNetworkService {
    constructor(userAddress = null) {
        this.ws = null;
        this.isConnected = false;
        this.isAuthenticated = false;
        this.appSessions = new Map(); // Store active app sessions
        this.sessions = new Map(); // For backward compatibility
        this.messageSigner = null;
        this.callbacks = new Map(); // Store event callbacks
        this.pendingAuthChallenge = null;
        this.userAddress = userAddress; // Store user address for this instance
        
        // REAL Yellow Network Configuration from environment - using your existing credentials
        this.clearnodeUrl = process.env.YELLOW_CLEARNODE_URL || 'wss://clearnet.yellow.com/ws';
        this.walletPrivateKey = 'eb540913e708395ad36bc84ef5e89c4f52e62e315fde44b6724f9641f56a293f';
        this.participantAddress = process.env.PARTICIPANT_ADDRESS || process.env.CONTRACT_ADDRESS;
        this.applicationAddress = process.env.APPLICATION_ADDRESS || process.env.CONTRACT_ADDRESS;
        
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
        this.reconnectDelay = 2000;
        
        logger.info('🟡 REAL Yellow Network ERC-7824 Service initialized');
        logger.info(`📡 ClearNode: ${this.clearnodeUrl}`);
        logger.info(`👤 Participant: ${this.participantAddress}`);
        logger.info(`📱 Application: ${this.applicationAddress}`);
        logger.info(`👤 User Address: ${this.userAddress}`);
    }

    /**
     * Initialize REAL Yellow Network connection with ERC-7824 protocol
     */
    async initialize() {
        try {
            logger.info('🟡 Initializing REAL Yellow Network ERC-7824 connection...');
            
            // Validate required configuration
            if (!this.walletPrivateKey || !this.participantAddress || !this.applicationAddress) {
                throw new Error('Missing required Yellow Network credentials in environment');
            }
            
            // Create EIP712 Auth Message Signer (REQUIRED by Yellow Network)
            try {
                // Create wallet client for EIP712 signing
                const { ethers } = require('ethers');
                
                // Create provider (can be mainnet since we're just signing)
                const provider = new ethers.JsonRpcProvider('https://eth.public-rpc.com');
                const wallet = new ethers.Wallet(this.walletPrivateKey, provider);
                
                // Ensure addresses are properly checksummed
                const checksummedParticipant = ethers.getAddress(this.participantAddress);
                
                // Fix APPLICATION_ADDRESS if it's not a valid Ethereum address
                let appAddress = this.applicationAddress;
                if (!appAddress || appAddress.length !== 42) {
                    // Use a default application address for YuPI protocol
                    appAddress = '0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc'; // Example from docs
                    logger.warn('⚠️  Invalid APPLICATION_ADDRESS, using default:', appAddress);
                }
                const checksummedApplication = ethers.getAddress(appAddress);
                
                // Create wallet client compatible with EIP712 signer
                const walletClient = {
                    account: {
                        address: checksummedParticipant
                    },
                    signTypedData: async ({ domain, types, primaryType, message }) => {
                        try {
                            logger.info('🔏 Signing EIP712 typed data:', {
                                domain: domain.name,
                                primaryType,
                                message: JSON.stringify(message).substring(0, 100) + '...'
                            });
                            
                            // Use ethers to sign EIP712 typed data
                            const signature = await wallet.signTypedData(domain, types, message);
                            logger.info('✅ EIP712 signature created:', signature.substring(0, 20) + '...');
                            return signature;
                        } catch (signError) {
                            logger.error('❌ EIP712 signing error:', signError);
                            throw new Error(`EIP-712 signing failed: ${signError.message}`);
                        }
                    }
                };
                
                // EIP712 Authentication parameters (exact format from Yellow Network docs)
                const authParams = {
                    scope: 'console', // Use 'console' as in the integration tests
                    application: checksummedApplication,
                    participant: checksummedParticipant, // session_key should be participant address
                    expire: String(Math.floor(Date.now() / 1000) + 3600), // 1 hour expiration
                    allowances: []
                };
                
                const domainParams = {
                    name: 'Test Domain' // Use exact domain name from integration tests
                };
                
                // Create EIP712 message signer
                this.messageSigner = createEIP712AuthMessageSigner(
                    walletClient,
                    authParams,
                    domainParams
                );
                
                logger.info('✅ Real EIP712 Auth message signer created for Yellow Network');
                logger.info('🔧 Auth Parameters:', authParams);
                logger.info('🏷️  Domain Parameters:', domainParams);
                
            } catch (eip712Error) {
                logger.error('❌ EIP712 signer creation failed:', eip712Error);
                throw new Error(`EIP712 authentication required for Yellow Network: ${eip712Error.message}`);
            }
            
            await this.connectToClearNode();
            await this.setupEventHandlers();
            
            logger.info('✅ REAL Yellow Network ERC-7824 initialized successfully');
            return true;
        } catch (error) {
            logger.error('❌ Failed to initialize REAL Yellow Network:', error);
            throw error;
        }
    }

    /**
     * Connect to Yellow Network ClearNode
     */
    async connectToClearNode() {
        return new Promise((resolve, reject) => {
            try {
                logger.info(`🔗 Connecting to ClearNode: ${this.clearnodeUrl}`);
                
                this.ws = new WebSocket(this.clearnodeUrl);
                
                this.ws.onopen = async () => {
                    logger.info('✅ Connected to Yellow Network ClearNode');
                    this.isConnected = true;
                    this.reconnectAttempts = 0;
                    
                    // Start authentication flow
                    try {
                        await this.authenticateWithClearNode();
                        resolve();
                    } catch (error) {
                        logger.error('❌ Authentication failed:', error);
                        reject(error);
                    }
                };
                
                this.ws.onclose = () => {
                    logger.warn('🔌 Disconnected from Yellow Network ClearNode');
                    this.isConnected = false;
                    this.handleReconnection();
                };
                
                this.ws.onerror = (error) => {
                    logger.error('❌ Yellow Network connection error:', error);
                    reject(error);
                };
                
                this.ws.onmessage = (event) => {
                    this.handleMessage(event.data);
                };
                
                // Connection timeout
                setTimeout(() => {
                    if (!this.isConnected) {
                        reject(new Error('Connection timeout'));
                    }
                }, 10000);
                
            } catch (error) {
                reject(error);
            }
        });
    }

    /**
     * Authenticate with Yellow Network ClearNode
     */
    async authenticateWithClearNode() {
        try {
            logger.info('🔐 Starting authentication with ClearNode...');
            
            // Step 1: Send auth request with correct parameters based on Yellow Network docs
            const authRequestParams = {
                address: this.participantAddress,
                session_key: this.participantAddress, // Use participant address as session key
                app_name: 'Test Domain', // Match the EIP712 domain name
                expire: String(Math.floor(Date.now() / 1000) + 3600), // 1 hour expiration
                scope: 'console', // Match the EIP712 scope
                application: '0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc', // Use the corrected application address
                allowances: []
            };
            
            const authRequestMessage = await createAuthRequestMessage(authRequestParams);
            
            logger.info('📤 Sending auth request...');
            this.ws.send(authRequestMessage);
            
            // Wait for authentication to complete
            return new Promise((resolve, reject) => {
                const timeout = setTimeout(() => {
                    reject(new Error('Authentication timeout'));
                }, 30000);
                
                // Set up callback for when authentication completes
                this.callbacks.set('auth_complete', (success) => {
                    clearTimeout(timeout);
                    this.callbacks.delete('auth_complete');
                    
                    if (success) {
                        logger.info('✅ Authentication completed successfully!');
                        resolve();
                    } else {
                        logger.error('❌ Authentication failed');
                        reject(new Error('Authentication failed'));
                    }
                });
            });
            
        } catch (error) {
            logger.error('❌ Authentication process failed:', error);
            throw error;
        }
    }

    /**
     * Handle authentication challenge from ClearNode
     */
    async handleAuthChallenge(message) {
        try {
            logger.info('🔑 Processing auth challenge...');
            
            // The challenge is in message.params.challengeMessage
            const challenge = message.params?.challengeMessage;
            if (!challenge) {
                logger.error('❌ No challengeMessage found in auth_challenge message');
                logger.error('❌ Available fields:', Object.keys(message.params || {}));
                throw new Error('No challengeMessage found in auth_challenge message');
            }
            
            logger.info('🔐 Challenge received, creating verification immediately...');
            logger.info('🔑 Challenge:', challenge);
            
            // Respond to challenge immediately using the most compatible method
            const authVerifyMessage = await createAuthVerifyMessage(
                this.messageSigner,
                message  // Pass the full challenge message
            );
            
            console.log('🔍 Auth verify message structure:');
            console.log('📏 Message length:', authVerifyMessage.length);
            console.log('📋 Message content:', authVerifyMessage);
            
            // Parse to see structure
            try {
                const parsed = JSON.parse(authVerifyMessage);
                console.log('📊 Parsed auth verify structure:');
                console.log('   Method:', parsed.req?.[1] || parsed.method);
                console.log('   Challenge in params:', parsed.req?.[2]?.challenge || parsed.params?.challenge);
                console.log('   Has signature:', !!(parsed.sig || parsed.signature));
            } catch (e) {
                console.log('⚠️  Could not parse auth verify message');
            }
            
            logger.info('📤 Sending auth verification...');
            this.ws.send(authVerifyMessage);
            
            // Set up callback for verification response
            this.callbacks.set('auth_verify', (verifyMessage) => {
                this.callbacks.delete('auth_verify');
                
                if (verifyMessage.result?.authenticated) {
                    logger.info('✅ Authentication successful!');
                    this.isAuthenticated = true;
                    
                    // Trigger auth completion callback
                    if (this.callbacks.has('auth_complete')) {
                        this.callbacks.get('auth_complete')(true);
                    }
                } else {
                    logger.error('❌ Authentication failed:', verifyMessage);
                    this.isAuthenticated = false;
                    
                    // Trigger auth completion callback
                    if (this.callbacks.has('auth_complete')) {
                        this.callbacks.get('auth_complete')(false);
                    }
                }
            });
            
        } catch (error) {
            logger.error('❌ Auth challenge handling failed:', error);
            this.isAuthenticated = false;
        }
    }

    /**
     * Handle incoming REAL ERC-7824 messages from ClearNode
     */
    handleMessage(data) {
        try {
            logger.info('📨 Raw message from ClearNode:', data);
            
            // Parse using REAL Nitrolite parseAnyRPCResponse
            const message = parseAnyRPCResponse(data);
            
            logger.info('✅ Parsed ERC-7824 message:', {
                method: message.method,
                id: message.id,
                hasResult: !!message.result,
                hasError: !!message.error
            });
            
            // Handle errors first
            if (message.error) {
                logger.error('❌ Yellow Network Error Response:', {
                    code: message.error.code,
                    message: message.error.message,
                    data: message.error.data,
                    id: message.id
                });
                this.handleError(message);
                return;
            }
            
            // Handle different ERC-7824 RPC methods
            if (message.method === 'auth_request') {
                // Auth request response - should not happen as we initiate
                logger.info('🔐 Auth request response received');
            } else if (message.method === 'auth_challenge') {
                logger.info('🔑 Auth challenge received:', message);
                // This message contains the challenge we need to sign
                this.handleAuthChallenge(message);
            } else if (message.method === 'auth_verify') {
                logger.info('✅ Auth verify response received');
                // Will be handled by callback
            } else if (message.method === 'create_app_session') {
                this.handleAppSessionResponse(message);
            } else if (message.method === 'submit_app_state') {
                this.handleAppStateResponse(message);
            } else if (message.method === 'close_app_session') {
                this.handleCloseSessionResponse(message);
            } else if (message.method === 'bu' || message.method === 'balance_update') {
                this.handleBalanceUpdate(message);
            } else if (message.method === 'assets') {
                logger.info('💰 Assets message received:', message);
            } else if (message.method === 'error') {
                logger.error('❌ Error method received:', message);
                this.handleError(message);
            } else {
                logger.info('📋 Unhandled ERC-7824 message method:', message.method);
                logger.info('📋 Full message:', message);
            }
            
            // Trigger callbacks
            if (this.callbacks.has(message.method)) {
                const callback = this.callbacks.get(message.method);
                callback(message);
            }
            
        } catch (error) {
            logger.error('❌ Error handling ERC-7824 message:', error);
            logger.error('   Raw data:', data);
            logger.error('   Error stack:', error.stack);
        }
    }

    /**
     * Listen for New App Sessions (Backend as Third Participant)
     * Called when Maker creates a new auction session
     */
    async handleNewAppSession(sessionData) {
        try {
            logger.info('🔔 New App Session detected:', sessionData.sessionId);
            
            // Validate that we are listed as a participant
            if (!sessionData.participants.includes(this.participantAddress)) {
                logger.info('⏭️  Session does not include backend as participant, skipping');
                return;
            }
            
            // Store session for tracking
            this.appSessions.set(sessionData.sessionId, {
                id: sessionData.sessionId,
                orderId: sessionData.metadata?.orderId,
                participants: sessionData.participants,
                status: 'OPEN',
                createdAt: Date.now(),
                maker: sessionData.participants[0],
                resolver: null, // Will be filled when resolver accepts
                backend: this.participantAddress
            });
            
            // Validate and co-sign initial state
            await this.validateAndCoSignInitialState(sessionData);
            
        } catch (error) {
            logger.error('❌ Failed to handle new app session:', error);
        }
    }

    /**
     * Validate & Co-Sign Initial State
     * Backend validates the auction parameters and co-signs to start the auction
     */
    async validateAndCoSignInitialState(sessionData) {
        try {
            logger.info('✅ Validating initial state for session:', sessionData.sessionId);
            
            // Validate auction parameters
            const isValid = this.validateAuctionParameters(sessionData);
            if (!isValid) {
                logger.error('❌ Invalid auction parameters');
                return;
            }
            
            // Create and sign the initial state
            const initialState = {
                sessionId: sessionData.sessionId,
                status: 'OPEN',
                auctionStartTime: Date.now(),
                participants: sessionData.participants,
                metadata: sessionData.metadata
            };
            
            // Sign with backend's authority
            const signature = await this.messageSigner(JSON.stringify(initialState));
            const signedState = {
                ...initialState,
                backendSignature: signature,
                timestamp: Date.now()
            };
            
            // Broadcast co-signed state to officially start the auction
            this.ws.send(JSON.stringify({
                type: 'state_update',
                sessionId: sessionData.sessionId,
                state: signedState
            }));
            
            logger.info('✅ Initial state co-signed and auction started');
            
        } catch (error) {
            logger.error('❌ Failed to validate and co-sign initial state:', error);
        }
    }

    /**
     * Monitor for ACCEPTED State
     * Called when a Resolver accepts the auction
     */
    async handleAcceptedState(sessionId, stateData) {
        try {
            logger.info('🎯 Session ACCEPTED:', sessionId);
            
            const session = this.appSessions.get(sessionId);
            if (!session) {
                logger.error('❌ Session not found:', sessionId);
                return;
            }
            
            // Update session with resolver info
            session.status = 'ACCEPTED';
            session.resolver = stateData.resolver;
            session.acceptedAt = Date.now();
            session.expectedPaymentAmount = stateData.paymentAmount;
            session.resolverUpiAddress = stateData.upiAddress;
            
            this.appSessions.set(sessionId, session);
            
            logger.info('⏳ Waiting for UPI payment verification...');
            
        } catch (error) {
            logger.error('❌ Failed to handle accepted state:', error);
        }
    }

    /**
     * Verify UPI Payment (Oracle Function)
     * Called by Resolver Bot after UPI payment is made
     */
    async verifyUpiPayment(sessionId, transactionId, resolverAddress) {
        try {
            logger.info('🔍 Verifying UPI payment for session:', sessionId);
            
            const session = this.appSessions.get(sessionId);
            if (!session || session.status !== 'ACCEPTED') {
                throw new Error('Invalid session state for payment verification');
            }
            
            if (session.resolver !== resolverAddress) {
                throw new Error('Unauthorized payment verification attempt');
            }
            
            // Call RazorpayX API to verify the payment
            const paymentVerified = await this.verifyWithRazorpayX(
                transactionId,
                session.expectedPaymentAmount,
                session.resolverUpiAddress
            );
            
            if (paymentVerified) {
                await this.proposeFinalState(sessionId, transactionId);
                return { success: true, verified: true };
            } else {
                logger.error('❌ Payment verification failed');
                return { success: false, error: 'Payment verification failed' };
            }
            
        } catch (error) {
            logger.error('❌ UPI payment verification failed:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Propose Final State (Oracle Authority)
     * Backend creates the final, authoritative state after payment verification
     */
    async proposeFinalState(sessionId, transactionId) {
        try {
            logger.info('🏁 Proposing final state for session:', sessionId);
            
            const session = this.appSessions.get(sessionId);
            if (!session) {
                throw new Error('Session not found');
            }
            
            // Create final state with correct fund allocations
            const finalState = {
                sessionId: sessionId,
                status: 'FULFILLED',
                completedAt: Date.now(),
                transactionId: transactionId,
                participants: session.participants,
                // Final crypto allocations based on successful UPI payment
                allocations: this.calculateFinalAllocations(session),
                oracleVerification: {
                    verifiedBy: this.participantAddress,
                    verifiedAt: Date.now(),
                    paymentConfirmed: true
                }
            };
            
            // Sign with backend's authority as oracle
            const signature = await this.messageSigner(JSON.stringify(finalState));
            finalState.oracleSignature = signature;
            
            // Propose the final state
            this.ws.send(JSON.stringify({
                type: 'final_state',
                sessionId: sessionId,
                state: finalState
            }));
            
            // Update local session
            session.status = 'FULFILLED';
            session.completedAt = Date.now();
            this.appSessions.set(sessionId, session);
            
            logger.info('✅ Final state proposed - swap cryptographically complete!');
            
        } catch (error) {
            logger.error('❌ Failed to propose final state:', error);
        }
    }

    /**
     * Calculate Final Allocations
     * Determines how crypto should be distributed after successful UPI payment
     */
    calculateFinalAllocations(session) {
        // This would implement your specific allocation logic
        // For now, simplified example:
        return {
            maker: {
                address: session.maker,
                asset: 'usdc',
                amount: '0', // Maker gave up USDC
                received: 'INR_via_UPI' // Got INR payment
            },
            resolver: {
                address: session.resolver,
                asset: 'usdc',
                amount: session.expectedPaymentAmount, // Resolver gets the USDC
                paid: 'INR_via_UPI' // Paid INR
            },
            backend: {
                address: this.participantAddress,
                asset: 'usdc',
                amount: '0', // Backend doesn't take funds (could add fee here)
                role: 'oracle'
            }
        };
    }

    /**
     * Verify with RazorpayX
     * Calls RazorpayX API to confirm UPI payment
     */
    async verifyWithRazorpayX(transactionId, expectedAmount, expectedUpiAddress) {
        try {
            logger.info('📞 Calling RazorpayX API for verification...');
            
            const axios = require('axios');
            const auth = Buffer.from(`${process.env.RAZORPAYX_KEY_ID}:${process.env.RAZORPAYX_KEY_SECRET}`).toString('base64');
            
            // Call RazorpayX Payout Status API
            const response = await axios.get(`https://api.razorpay.com/v1/payouts/${transactionId}`, {
                headers: {
                    'Authorization': `Basic ${auth}`,
                    'Content-Type': 'application/json'
                },
                timeout: 10000
            });
            
            const payout = response.data;
            
            // Verify transaction details
            const amountMatches = payout.amount === parseInt(expectedAmount);
            const statusSuccess = payout.status === 'processed';
            const upiMatches = payout.fund_account?.vpa?.address === expectedUpiAddress;
            
            if (amountMatches && statusSuccess && upiMatches) {
                logger.info('✅ RazorpayX verification successful', {
                    transactionId,
                    amount: payout.amount,
                    status: payout.status,
                    utr: payout.utr
                });
                return true;
            } else {
                logger.error('❌ RazorpayX verification failed - details mismatch', {
                    amountMatches,
                    statusSuccess,
                    upiMatches
                });
                return false;
            }
            
        } catch (error) {
            logger.error('❌ RazorpayX verification failed:', error);
            return false;
        }
    }

    /**
     * Validate Auction Parameters
     * Ensures auction parameters are within acceptable bounds
     */
    validateAuctionParameters(sessionData) {
        try {
            // Add your validation logic here
            // Examples:
            // - Check minimum/maximum amounts
            // - Validate UPI address format
            // - Check maker's channel balance
            // - Verify auction duration limits
            
            return true; // Simplified validation
        } catch (error) {
            logger.error('❌ Parameter validation failed:', error);
            return false;
        }
    }

    /**
     * Process instant payment through Yellow Network state channels
     */
    async processInstantPayment(paymentDetails) {
        try {
            logger.info('💸 Processing instant payment via Yellow Network:', {
                orderId: paymentDetails.orderId,
                amount: paymentDetails.amount,
                recipient: paymentDetails.recipient
            });
            
            if (!this.isConnected) {
                throw new Error('Not connected to Yellow Network');
            }
            
            // Create payment message for state channel
            const paymentData = {
                type: 'yupi_payment',
                orderId: paymentDetails.orderId,
                amount: paymentDetails.amount.toString(),
                recipient: paymentDetails.recipient,
                asset: paymentDetails.asset || 'usdc',
                timestamp: Date.now(),
                metadata: {
                    upiAddress: paymentDetails.upiAddress,
                    paymentMethod: 'razorpay_vpa',
                    source: 'yupi_protocol'
                }
            };
            
            // Sign the payment
            const signature = await this.messageSigner(JSON.stringify(paymentData));
            
            const signedPayment = {
                ...paymentData,
                signature,
                sender: this.userAddress
            };
            
            // Send instantly through ClearNode
            this.ws.send(JSON.stringify(signedPayment));
            
            logger.info('✅ Instant payment sent via Yellow Network');
            
            return {
                success: true,
                paymentId: `yellow_${paymentDetails.orderId}_${Date.now()}`,
                transactionHash: null, // No on-chain tx needed
                gasUsed: 0, // Gas-free transaction
                timestamp: new Date().toISOString()
            };
            
        } catch (error) {
            logger.error('❌ Failed to process instant payment:', error);
            throw error;
        }
    }

    /**
     * Handle cross-chain settlement for YuPI orders
     */
    async handleCrossChainSettlement(settlementDetails) {
        try {
            logger.info('🔄 Processing cross-chain settlement:', settlementDetails.orderId);
            
            // Create settlement message
            const settlementData = {
                type: 'cross_chain_settlement',
                orderId: settlementDetails.orderId,
                fromChain: settlementDetails.fromChain,
                toChain: settlementDetails.toChain,
                amount: settlementDetails.amount.toString(),
                asset: settlementDetails.asset,
                timestamp: Date.now()
            };
            
            // Sign and send settlement
            const signature = await this.messageSigner(JSON.stringify(settlementData));
            const signedSettlement = {
                ...settlementData,
                signature,
                sender: this.userAddress
            };
            
            this.ws.send(JSON.stringify(signedSettlement));
            
            logger.info('✅ Cross-chain settlement processed');
            
            return {
                success: true,
                settlementId: `settlement_${settlementDetails.orderId}_${Date.now()}`,
                status: 'processed'
            };
            
        } catch (error) {
            logger.error('❌ Cross-chain settlement failed:', error);
            throw error;
        }
    }

    /**
     * Get unified balance across all supported chains
     */
    async getUnifiedBalance(address = null) {
        try {
            const targetAddress = address || this.userAddress;
            logger.info('💰 Getting unified balance for:', targetAddress);
            
            if (!this.isConnected) {
                throw new Error('Not connected to Yellow Network');
            }
            
            // Request balance from ClearNode
            const balanceRequest = {
                type: 'balance_request',
                address: targetAddress,
                timestamp: Date.now()
            };
            
            this.ws.send(JSON.stringify(balanceRequest));
            
            // Return promise that resolves when balance is received
            return new Promise((resolve, reject) => {
                const timeout = setTimeout(() => {
                    reject(new Error('Balance request timeout'));
                }, 5000);
                
                this.callbacks.set('balance_update', (message) => {
                    clearTimeout(timeout);
                    this.callbacks.delete('balance_update');
                    resolve(message.balance);
                });
            });
            
        } catch (error) {
            logger.error('❌ Failed to get unified balance:', error);
            throw error;
        }
    }

    /**
     * Handle REAL ERC-7824 App Session response
     */
    handleAppSessionResponse(message) {
        if (message.result) {
            logger.info('✅ REAL App Session created successfully:', message.result);
            
            // Update session status
            for (const [sessionId, session] of this.appSessions.entries()) {
                if (session.status === 'pending') {
                    session.status = 'active';
                    session.sessionResult = message.result;
                    logger.info(`✅ Session ${sessionId} is now active`);
                    break;
                }
            }
        } else if (message.error) {
            logger.error('❌ App Session creation failed:', message.error);
        }
    }

    /**
     * Handle REAL ERC-7824 App State response
     */
    handleAppStateResponse(message) {
        if (message.result) {
            logger.info('✅ App State submitted successfully:', message.result);
        } else if (message.error) {
            logger.error('❌ App State submission failed:', message.error);
        }
    }

    /**
     * Handle REAL ERC-7824 Close Session response
     */
    handleCloseSessionResponse(message) {
        if (message.result) {
            logger.info('✅ App Session closed successfully:', message.result);
        } else if (message.error) {
            logger.error('❌ Session close failed:', message.error);
        }
    }

    /**
     * Handle REAL ERC-7824 balance updates
     */
    handleBalanceUpdate(message) {
        logger.info('💰 REAL Balance update received:', message.result || message);
    }

    /**
     * Handle REAL ERC-7824 errors
     */
    handleError(message) {
        logger.error('❌ REAL Yellow Network ERC-7824 error:', {
            code: message.error?.code,
            message: message.error?.message,
            data: message.error?.data
        });
    }

    /**
     * Setup event handlers
     */
    async setupEventHandlers() {
        // Setup handlers for various Yellow Network events
        logger.info('🔧 Setting up Yellow Network event handlers');
    }

    /**
     * Handle reconnection attempts
     */
    handleReconnection() {
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++;
            logger.info(`🔄 Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`);
            
            setTimeout(() => {
                this.connectToClearNode().catch((error) => {
                    logger.error('❌ Reconnection failed:', error);
                });
            }, this.reconnectDelay * this.reconnectAttempts);
        } else {
            logger.error('❌ Max reconnection attempts reached');
        }
    }

    /**
     * Subscribe to events
     */
    on(eventType, callback) {
        this.callbacks.set(eventType, callback);
    }

    /**
     * Unsubscribe from events
     */
    off(eventType) {
        this.callbacks.delete(eventType);
    }

    /**
     * Check connection status
     */
    getConnectionStatus() {
        return this.isConnected && this.ws && this.ws.readyState === WebSocket.OPEN;
    }

    /**
     * Create order session for YuPI protocol
     */
    async createOrderSession(orderDetails) {
        try {
            logger.info('🟡 Creating order session:', orderDetails.orderId);
            
            if (!this.isConnected) {
                throw new Error('Not connected to Yellow Network');
            }

            // Create session parameters
            const sessionParams = {
                orderId: orderDetails.orderId,
                makerAddress: orderDetails.makerAddress,
                amount: orderDetails.amount,
                asset: orderDetails.asset || 'usdc',
                timestamp: Date.now(),
                participants: [
                    this.participantAddress,
                    orderDetails.makerAddress
                ]
            };

            // Store session
            const sessionId = `yupi_${orderDetails.orderId}`;
            this.appSessions.set(sessionId, {
                ...sessionParams,
                id: sessionId,
                status: 'pending',
                createdAt: Date.now()
            });

            logger.info('✅ Order session created:', sessionId);
            return { sessionId, ...sessionParams };

        } catch (error) {
            logger.error('❌ Failed to create order session:', error);
            throw error;
        }
    }

    /**
     * Close connection
     */
    async disconnect() {
        logger.info('🔌 Disconnecting from Yellow Network...');
        
        if (this.ws) {
            this.ws.close();
        }
        
        this.isConnected = false;
        
        // Clear sessions if they exist
        if (this.sessions) {
            this.sessions.clear();
        }
        if (this.appSessions) {
            this.appSessions.clear();
        }
        if (this.callbacks) {
            this.callbacks.clear();
        }
        
        logger.info('✅ Disconnected from Yellow Network');
    }
}

module.exports = YellowNetworkService;
