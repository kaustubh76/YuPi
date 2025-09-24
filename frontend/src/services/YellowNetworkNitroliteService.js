/**
 * Yellow Network Nitrolite Service - Speed-First Implementation
 * 
 * Implements the complete Yellow Network "Speed-First" architecture following
 * official Nitrolite documentation patterns from all 5 chapters:
 * 
 * Chapter 1: Wallet Connection
 * Chapter 2: WebSocket Connection  
 * Chapter 3: Session Authentication
 * Chapter 4: Balance Display
 * Final: P2P Transfers
 */

import { createWalletClient, custom, getAddress } from 'viem';
import { base } from 'viem/chains';
import { 
    createAppSessionMessage, 
    parseAnyRPCResponse, 
    createECDSAMessageSigner,
    createEIP712AuthMessageSigner,
    createAuthRequestMessage,
    createAuthVerifyMessage
} from '@erc7824/nitrolite';

// WebSocket Service Class (Chapter 2 pattern)
class WebSocketService {
    constructor(url) {
        this.url = url;
        this.ws = null;
        this.status = 'Disconnected'; // 'Connecting' | 'Connected' | 'Disconnected'
        this.messageQueue = [];
        this.statusListeners = new Set();
        this.messageListeners = new Set();
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
        this.reconnectDelay = 2000;
    }

    // Chapter 2: Connection Management
    connect() {
        return new Promise((resolve, reject) => {
            if (this.status === 'Connected') {
                resolve();
                return;
            }

            this.setStatus('Connecting');
            this.ws = new WebSocket(this.url);

            this.ws.onopen = () => {
                console.log('🟡 WebSocket connected to Yellow ClearNode');
                this.setStatus('Connected');
                this.reconnectAttempts = 0;
                this.flushMessageQueue();
                resolve();
            };

            this.ws.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    this.notifyMessageListeners(data);
                } catch (error) {
                    console.error('Failed to parse WebSocket message:', error);
                }
            };

            this.ws.onclose = () => {
                console.log('🔌 WebSocket disconnected from Yellow ClearNode');
                this.setStatus('Disconnected');
                this.attemptReconnect();
            };

            this.ws.onerror = (error) => {
                console.error('WebSocket error:', error);
                reject(error);
            };

            // Timeout for connection
            setTimeout(() => {
                if (this.status !== 'Connected') {
                    reject(new Error('WebSocket connection timeout'));
                }
            }, 10000);
        });
    }

    // Chapter 2: Message Handling
    send(message) {
        if (this.status === 'Connected' && this.ws) {
            this.ws.send(JSON.stringify(message));
        } else {
            // Queue messages when offline
            this.messageQueue.push(message);
        }
    }

    // Chapter 2: Event Listeners
    addStatusListener(listener) {
        this.statusListeners.add(listener);
    }

    addMessageListener(listener) {
        this.messageListeners.add(listener);
    }

    removeStatusListener(listener) {
        this.statusListeners.delete(listener);
    }

    removeMessageListener(listener) {
        this.messageListeners.delete(listener);
    }

    // Internal methods
    setStatus(status) {
        this.status = status;
        this.statusListeners.forEach(listener => listener(status));
    }

    notifyMessageListeners(message) {
        this.messageListeners.forEach(listener => listener(message));
    }

    flushMessageQueue() {
        while (this.messageQueue.length > 0) {
            const message = this.messageQueue.shift();
            this.send(message);
        }
    }

    attemptReconnect() {
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++;
            console.log(`🔄 Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`);
            setTimeout(() => {
                this.connect().catch(console.error);
            }, this.reconnectDelay * this.reconnectAttempts);
        }
    }

    disconnect() {
        if (this.ws) {
            this.ws.close();
            this.ws = null;
        }
        this.setStatus('Disconnected');
    }
}

// Main Yellow Network Nitrolite Service
export class YellowNetworkNitroliteService {
    constructor(options = {}) {
        // Configuration
        this.clearnodeUrl = options.clearnodeUrl || 'wss://clearnet.yellow.com/ws';
        this.appName = options.appName || 'YuPI';
        this.scope = options.scope || 'yupi.app';
        
        // Chapter 1: Wallet Connection State
        this.walletClient = null;
        this.account = null;
        this.isWalletConnected = false;
        
        // Chapter 2: WebSocket Connection
        this.wsService = new WebSocketService(this.clearnodeUrl);
        
        // Chapter 3: Session Authentication State
        this.sessionKey = null;
        this.isAuthenticated = false;
        this.authToken = null;
        this.challenge = null;
        
        // Chapter 4: Balance State
        this.balances = {};
        this.isLoadingBalances = false;
        
        // Final: Transfer State
        this.pendingTransfers = new Map();
        
        // App Sessions for Speed-First model
        this.appSessions = new Map();
        this.orderSessions = new Map();
        
        // Event callbacks
        this.eventCallbacks = new Map();
        
        this.setupEventListeners();
        
        console.log('🟡 Yellow Network Nitrolite Service initialized');
        console.log(`📡 ClearNode: ${this.clearnodeUrl}`);
        console.log(`📱 App: ${this.appName}`);
    }

    // Chapter 1: Wallet Connection Implementation
    async connectWallet() {
        try {
            console.log('🔗 Chapter 1: Connecting to wallet...');
            
            if (!window.ethereum) {
                throw new Error('MetaMask not found. Please install MetaMask.');
            }

            // Request account access
            await window.ethereum.request({ method: 'eth_requestAccounts' });

            // Create wallet client using viem
            this.walletClient = createWalletClient({
                chain: base,
                transport: custom(window.ethereum)
            });

            // Get accounts
            const accounts = await this.walletClient.getAddresses();
            if (!accounts.length) {
                throw new Error('No accounts found');
            }

            this.account = getAddress(accounts[0]);
            this.isWalletConnected = true;

            console.log('✅ Wallet connected:', this.account);
            this.emit('walletConnected', { account: this.account });
            
            return this.account;
        } catch (error) {
            console.error('❌ Wallet connection failed:', error);
            throw error;
        }
    }

    // Chapter 2: WebSocket Connection Implementation
    async connectToYellowNetwork() {
        try {
            console.log('🌐 Chapter 2: Connecting to Yellow Network...');
            
            if (!this.isWalletConnected) {
                throw new Error('Wallet must be connected first');
            }

            await this.wsService.connect();
            console.log('✅ Connected to Yellow Network ClearNode');
            this.emit('yellowNetworkConnected');
            
            return true;
        } catch (error) {
            console.error('❌ Yellow Network connection failed:', error);
            throw error;
        }
    }

    // Chapter 3: Session Authentication Implementation
    async authenticateSession() {
        try {
            console.log('🔐 Chapter 3: Authenticating session...');
            
            if (!this.isWalletConnected || this.wsService.status !== 'Connected') {
                throw new Error('Wallet and Yellow Network must be connected first');
            }

            // Step 1: Generate session key
            await this.generateSessionKey();
            
            // Step 2: Request authentication challenge
            await this.requestAuthChallenge();
            
            // Step 3: Sign challenge and verify
            await this.signAndVerifyChallenge();
            
            console.log('✅ Session authenticated successfully');
            this.emit('sessionAuthenticated');
            
            return this.authToken;
        } catch (error) {
            console.error('❌ Session authentication failed:', error);
            throw error;
        }
    }

    // Chapter 3: Session Key Generation
    async generateSessionKey() {
        try {
            // Generate a random session key
            this.sessionKey = crypto.randomUUID();
            
            // Store in localStorage for persistence
            localStorage.setItem(`yellow_session_${this.account}`, this.sessionKey);
            
            console.log('🔑 Session key generated');
            return this.sessionKey;
        } catch (error) {
            console.error('Failed to generate session key:', error);
            throw error;
        }
    }

    // Chapter 3: Authentication Challenge Request
    async requestAuthChallenge() {
        return new Promise((resolve, reject) => {
            try {
                const authRequest = createAuthRequestMessage({
                    address: this.account,
                    appName: this.appName,
                    scope: this.scope,
                    sessionKey: this.sessionKey
                });

                // Set up response listener
                const challengeListener = (message) => {
                    if (message.method === 'auth_challenge') {
                        this.challenge = message.params.challenge;
                        this.wsService.removeMessageListener(challengeListener);
                        resolve(this.challenge);
                    }
                };

                this.wsService.addMessageListener(challengeListener);
                this.wsService.send(authRequest);

                // Timeout
                setTimeout(() => {
                    this.wsService.removeMessageListener(challengeListener);
                    reject(new Error('Authentication challenge timeout'));
                }, 10000);

            } catch (error) {
                reject(error);
            }
        });
    }

    // Chapter 3: Challenge Signing and Verification
    async signAndVerifyChallenge() {
        try {
            if (!this.challenge) {
                throw new Error('No challenge received');
            }

            // Create EIP-712 structured data for signing
            const domain = {
                name: this.appName,
                version: '1',
                chainId: base.id,
                verifyingContract: '0x0000000000000000000000000000000000000000'
            };

            const types = {
                Authentication: [
                    { name: 'challenge', type: 'string' },
                    { name: 'address', type: 'address' },
                    { name: 'sessionKey', type: 'string' },
                    { name: 'timestamp', type: 'uint256' }
                ]
            };

            const value = {
                challenge: this.challenge,
                address: this.account,
                sessionKey: this.sessionKey,
                timestamp: Math.floor(Date.now() / 1000)
            };

            // Sign with EIP-712
            const signature = await this.walletClient.signTypedData({
                account: this.account,
                domain,
                types,
                primaryType: 'Authentication',
                message: value
            });

            // Send verification message
            const verifyMessage = createAuthVerifyMessage({
                signature,
                challenge: this.challenge,
                sessionKey: this.sessionKey
            });

            return new Promise((resolve, reject) => {
                const verifyListener = (message) => {
                    if (message.method === 'auth_verify_response') {
                        if (message.params.success) {
                            this.isAuthenticated = true;
                            this.authToken = message.params.token;
                            localStorage.setItem(`yellow_auth_${this.account}`, this.authToken);
                            this.wsService.removeMessageListener(verifyListener);
                            resolve(this.authToken);
                        } else {
                            this.wsService.removeMessageListener(verifyListener);
                            reject(new Error('Authentication verification failed'));
                        }
                    }
                };

                this.wsService.addMessageListener(verifyListener);
                this.wsService.send(verifyMessage);

                // Timeout
                setTimeout(() => {
                    this.wsService.removeMessageListener(verifyListener);
                    reject(new Error('Authentication verification timeout'));
                }, 10000);
            });

        } catch (error) {
            console.error('Challenge signing failed:', error);
            throw error;
        }
    }

    // Chapter 4: Balance Display Implementation
    async fetchBalances() {
        try {
            console.log('💰 Chapter 4: Fetching balances...');
            
            if (!this.isAuthenticated) {
                throw new Error('Session must be authenticated first');
            }

            this.isLoadingBalances = true;
            this.emit('balancesLoading', true);

            // Create session-signed balance request
            const balanceRequest = {
                jsonrpc: '2.0',
                id: Date.now(),
                method: 'get_balances',
                params: {
                    address: this.account,
                    sessionKey: this.sessionKey,
                    authToken: this.authToken
                }
            };

            return new Promise((resolve, reject) => {
                const balanceListener = (message) => {
                    if (message.id === balanceRequest.id) {
                        this.isLoadingBalances = false;
                        this.emit('balancesLoading', false);
                        
                        if (message.result) {
                            this.balances = message.result.balances || {};
                            this.emit('balancesUpdated', this.balances);
                            this.wsService.removeMessageListener(balanceListener);
                            resolve(this.balances);
                        } else {
                            this.wsService.removeMessageListener(balanceListener);
                            reject(new Error(message.error?.message || 'Failed to fetch balances'));
                        }
                    }
                };

                this.wsService.addMessageListener(balanceListener);
                this.wsService.send(balanceRequest);

                // Timeout
                setTimeout(() => {
                    this.isLoadingBalances = false;
                    this.emit('balancesLoading', false);
                    this.wsService.removeMessageListener(balanceListener);
                    reject(new Error('Balance fetch timeout'));
                }, 10000);
            });

        } catch (error) {
            this.isLoadingBalances = false;
            this.emit('balancesLoading', false);
            console.error('❌ Balance fetch failed:', error);
            throw error;
        }
    }

    // Final Chapter: P2P Transfers Implementation
    async executeInstantTransfer(recipient, amount, asset = 'usdc') {
        try {
            console.log('⚡ Final: Executing instant P2P transfer...');
            
            if (!this.isAuthenticated) {
                throw new Error('Session must be authenticated first');
            }

            const transferId = crypto.randomUUID();
            
            // Add to pending transfers
            this.pendingTransfers.set(transferId, {
                id: transferId,
                recipient,
                amount,
                asset,
                status: 'pending',
                timestamp: Date.now()
            });

            // Create gas-free transfer using session key
            const transferRequest = {
                jsonrpc: '2.0',
                id: transferId,
                method: 'instant_transfer',
                params: {
                    from: this.account,
                    to: recipient,
                    amount,
                    asset,
                    sessionKey: this.sessionKey,
                    authToken: this.authToken,
                    timestamp: Date.now()
                }
            };

            this.emit('transferStarted', { transferId, recipient, amount, asset });

            return new Promise((resolve, reject) => {
                const transferListener = (message) => {
                    if (message.id === transferId) {
                        const pendingTransfer = this.pendingTransfers.get(transferId);
                        
                        if (message.result && message.result.success) {
                            // Transfer successful
                            pendingTransfer.status = 'completed';
                            pendingTransfer.txHash = message.result.txHash;
                            
                            this.emit('transferCompleted', pendingTransfer);
                            
                            // Update balances
                            this.fetchBalances().catch(console.error);
                            
                            this.wsService.removeMessageListener(transferListener);
                            resolve(pendingTransfer);
                        } else {
                            // Transfer failed
                            pendingTransfer.status = 'failed';
                            pendingTransfer.error = message.error?.message || 'Transfer failed';
                            
                            this.emit('transferFailed', pendingTransfer);
                            this.wsService.removeMessageListener(transferListener);
                            reject(new Error(pendingTransfer.error));
                        }
                    }
                };

                this.wsService.addMessageListener(transferListener);
                this.wsService.send(transferRequest);

                // Timeout
                setTimeout(() => {
                    const pendingTransfer = this.pendingTransfers.get(transferId);
                    if (pendingTransfer && pendingTransfer.status === 'pending') {
                        pendingTransfer.status = 'failed';
                        pendingTransfer.error = 'Transfer timeout';
                        this.emit('transferFailed', pendingTransfer);
                    }
                    this.wsService.removeMessageListener(transferListener);
                    reject(new Error('Transfer timeout'));
                }, 30000);
            });

        } catch (error) {
            console.error('❌ Instant transfer failed:', error);
            throw error;
        }
    }

    // Speed-First: Create App Session for Orders
    async createOrderSession(orderData) {
        try {
            console.log('🚀 Speed-First: Creating order session...');
            
            if (!this.isAuthenticated) {
                throw new Error('Session must be authenticated first');
            }

            const sessionId = `order_${Date.now()}_${crypto.randomUUID()}`;
            
            // Create App Session Message using Nitrolite SDK
            const sessionMessage = createAppSessionMessage({
                sessionId,
                participants: [this.account, orderData.resolverAddress],
                orderData: {
                    amount: orderData.amount,
                    asset: orderData.asset || 'usdc',
                    upiAddress: orderData.upiAddress,
                    priceRange: orderData.priceRange,
                    duration: orderData.duration
                },
                timestamp: Date.now(),
                signature: await this.signSessionMessage(sessionId, orderData)
            });

            // Store session locally
            this.orderSessions.set(sessionId, {
                id: sessionId,
                status: 'active',
                orderData,
                createdAt: Date.now(),
                participants: [this.account]
            });

            // Send to Yellow Network
            this.wsService.send(sessionMessage);
            
            this.emit('orderSessionCreated', { sessionId, orderData });
            
            return sessionId;
        } catch (error) {
            console.error('❌ Order session creation failed:', error);
            throw error;
        }
    }

    // Speed-First: Accept Order via Signed Message
    async acceptOrderInstantly(sessionId, orderId) {
        try {
            console.log('⚡ Speed-First: Accepting order instantly...');
            
            const acceptanceMessage = {
                jsonrpc: '2.0',
                id: Date.now(),
                method: 'accept_order',
                params: {
                    sessionId,
                    orderId,
                    resolverAddress: this.account,
                    timestamp: Date.now(),
                    signature: await this.signOrderAcceptance(sessionId, orderId)
                }
            };

            this.wsService.send(acceptanceMessage);
            this.emit('orderAccepted', { sessionId, orderId });
            
            return true;
        } catch (error) {
            console.error('❌ Order acceptance failed:', error);
            throw error;
        }
    }

    // Helper: Sign Session Message
    async signSessionMessage(sessionId, orderData) {
        const message = JSON.stringify({
            sessionId,
            orderData,
            timestamp: Date.now()
        });
        
        return await this.walletClient.signMessage({
            account: this.account,
            message
        });
    }

    // Helper: Sign Order Acceptance
    async signOrderAcceptance(sessionId, orderId) {
        const message = JSON.stringify({
            action: 'accept_order',
            sessionId,
            orderId,
            resolver: this.account,
            timestamp: Date.now()
        });
        
        return await this.walletClient.signMessage({
            account: this.account,
            message
        });
    }

    // Event System
    on(event, callback) {
        if (!this.eventCallbacks.has(event)) {
            this.eventCallbacks.set(event, new Set());
        }
        this.eventCallbacks.get(event).add(callback);
    }

    off(event, callback) {
        if (this.eventCallbacks.has(event)) {
            this.eventCallbacks.get(event).delete(callback);
        }
    }

    emit(event, data) {
        if (this.eventCallbacks.has(event)) {
            this.eventCallbacks.get(event).forEach(callback => {
                try {
                    callback(data);
                } catch (error) {
                    console.error(`Event callback error for ${event}:`, error);
                }
            });
        }
    }

    // Setup Event Listeners
    setupEventListeners() {
        // WebSocket status changes
        this.wsService.addStatusListener((status) => {
            this.emit('connectionStatusChanged', status);
        });

        // WebSocket messages
        this.wsService.addMessageListener((message) => {
            this.handleYellowNetworkMessage(message);
        });
    }

    // Handle Yellow Network Messages
    handleYellowNetworkMessage(message) {
        try {
            // Parse with Nitrolite SDK
            const parsed = parseAnyRPCResponse(message);
            
            switch (parsed.method) {
                case 'balance_update':
                    this.balances = { ...this.balances, ...parsed.params.balances };
                    this.emit('balancesUpdated', this.balances);
                    break;
                    
                case 'order_matched':
                    this.emit('orderMatched', parsed.params);
                    break;
                    
                case 'payment_received':
                    this.emit('paymentReceived', parsed.params);
                    break;
                    
                case 'session_update':
                    this.emit('sessionUpdate', parsed.params);
                    break;
                    
                default:
                    console.log('Unhandled Yellow Network message:', parsed);
            }
        } catch (error) {
            console.error('Failed to handle Yellow Network message:', error);
        }
    }

    // Utility Methods
    getConnectionStatus() {
        return {
            wallet: this.isWalletConnected,
            yellowNetwork: this.wsService.status,
            authenticated: this.isAuthenticated,
            account: this.account
        };
    }

    getBalances() {
        return this.balances;
    }

    getOrderSessions() {
        return Array.from(this.orderSessions.values());
    }

    getPendingTransfers() {
        return Array.from(this.pendingTransfers.values());
    }

    // Cleanup
    async disconnect() {
        console.log('🔌 Disconnecting from Yellow Network...');
        
        this.wsService.disconnect();
        this.isAuthenticated = false;
        this.authToken = null;
        this.sessionKey = null;
        this.balances = {};
        this.appSessions.clear();
        this.orderSessions.clear();
        this.pendingTransfers.clear();
        
        // Clear localStorage
        if (this.account) {
            localStorage.removeItem(`yellow_session_${this.account}`);
            localStorage.removeItem(`yellow_auth_${this.account}`);
        }
        
        this.emit('disconnected');
        console.log('✅ Disconnected from Yellow Network');
    }
}

export default YellowNetworkNitroliteService;
