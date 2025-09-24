/**
 * Yellow Network Frontend Integration
 * 
 * React hook for Yellow Network state channel functionality
 * in the YuPI frontend application.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { useAccount, useWalletClient } from 'wagmi';
import { createAppSessionMessage, parseAnyRPCResponse, createECDSAMessageSigner } from '@erc7824/nitrolite';

interface YellowNetworkConfig {
  clearnodeUrl: string;
  enableInstantPayments: boolean;
  enableCrossChain: boolean;
  defaultAsset: string;
  participantAddress?: string;
  applicationAddress?: string;
}

interface YellowSession {
  id: string;
  status: 'active' | 'closed' | 'pending';
  participants: string[];
  balance: Record<string, string>;
  createdAt: number;
}

interface YellowPayment {
  id: string;
  amount: string;
  recipient: string;
  asset: string;
  status: 'pending' | 'completed' | 'failed';
  timestamp: number;
}

export const useYellowNetwork = (config?: Partial<YellowNetworkConfig>) => {
  const { address } = useAccount();
  const { data: walletClient } = useWalletClient();
  
  // State
  const [isConnected, setIsConnected] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const [sessions, setSessions] = useState<Map<string, YellowSession>>(new Map());
  const [balance, setBalance] = useState<Record<string, string>>({});
  const [payments, setPayments] = useState<YellowPayment[]>([]);
  const [error, setError] = useState<string | null>(null);
  
  // WebSocket connection
  const wsRef = useRef<WebSocket | null>(null);
  const callbacksRef = useRef<Map<string, (data: any) => void>>(new Map());
  const reconnectAttemptsRef = useRef(0);
  const maxReconnectAttempts = 5;
  
  // REAL Configuration with actual credentials
  const yellowConfig: YellowNetworkConfig = {
    clearnodeUrl: process.env.NEXT_PUBLIC_YELLOW_CLEARNODE_URL || 'wss://clearnet.yellow.com/ws',
    enableInstantPayments: process.env.NEXT_PUBLIC_YELLOW_INSTANT_PAYMENTS === 'true',
    enableCrossChain: process.env.NEXT_PUBLIC_YELLOW_CROSS_CHAIN === 'true',
    defaultAsset: 'usdc',
    // Real Yellow Network configuration
    participantAddress: process.env.NEXT_PUBLIC_PARTICIPANT_ADDRESS,
    applicationAddress: process.env.NEXT_PUBLIC_APPLICATION_ADDRESS,
    ...config
  };
  
  // Message signer function compatible with Nitrolite SDK
  const createMessageSigner = useCallback(async () => {
    if (!walletClient || !address) {
      throw new Error('Wallet not connected');
    }
    
    return async (payload: any) => {
      try {
        // Handle both string messages and RPC payload objects
        const message = typeof payload === 'string' ? payload : JSON.stringify(payload);
        const signature = await walletClient.signMessage({
          message,
          account: address,
        });
        return signature;
      } catch (error) {
        console.error('Failed to sign message:', error);
        throw error;
      }
    };
  }, [walletClient, address]);
  
  // Connect to Yellow Network via Backend API
  const connect = useCallback(async () => {
    if (!address || !walletClient) {
      throw new Error('Wallet not connected');
    }
    
    if (isConnected || isInitializing) {
      return;
    }
    
    setIsInitializing(true);
    setError(null);
    
    try {
      console.log('🟡 Initializing Yellow Network via backend...');
      
      // Create message signer for backend
      const messageSigner = await createMessageSigner();
      
      // Initialize Yellow Network through backend API
      const response = await fetch('/api/yellow/initialize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userAddress: address,
          messageSigner: messageSigner.toString()
        }),
      });

      const result = await response.json();
      
      if (result.success) {
        console.log('✅ Yellow Network initialized successfully');
        setIsConnected(true);
        setIsInitializing(false);
        reconnectAttemptsRef.current = 0;
        
        // Load initial data
        await loadBalance();
      } else {
        throw new Error(result.error || 'Initialization failed');
      }
      
    } catch (error) {
      console.error('❌ Failed to initialize Yellow Network:', error);
      setError(error instanceof Error ? error.message : 'Connection failed');
      setIsInitializing(false);
    }
  }, [address, walletClient, isConnected, isInitializing, createMessageSigner]);

  // Load balance from backend
  const loadBalance = useCallback(async () => {
    if (!address) return;
    
    try {
      const response = await fetch(`/api/yellow/balance/${address}`);
      const result = await response.json();
      
      if (result.success) {
        setBalance(result.balance);
      }
    } catch (error) {
      console.error('❌ Failed to load balance:', error);
    }
  }, [address]);
  
  // Handle incoming messages (kept for WebSocket compatibility if needed)
  const handleMessage = useCallback((data: string) => {
    try {
      const message = parseAnyRPCResponse(data);
      console.log('📨 Received Yellow Network message');
      
      // Handle different message types based on the response structure
      if ('error' in message) {
        handleError(message);
      } else if ('result' in message) {
        // Handle successful responses based on method or other identifiers
        handleSuccessResponse(message);
      }
      
    } catch (error) {
      console.error('❌ Error handling Yellow Network message:', error);
    }
  }, []);

  // Handle successful responses
  const handleSuccessResponse = useCallback((message: any) => {
    // This would need to be adapted based on the actual Nitrolite RPC protocol
    // For now, we'll handle it generically
    console.log('✅ Received successful response from Yellow Network');
  }, []);
  
  // Handle session creation
  const handleSessionCreated = useCallback((message: any) => {
    console.log('✅ Yellow Network session created:', message.sessionId);
    const session: YellowSession = {
      id: message.sessionId,
      status: 'active',
      participants: message.participants || [],
      balance: message.balance || {},
      createdAt: Date.now()
    };
    setSessions(prev => new Map(prev.set(message.sessionId, session)));
  }, []);
  
  // Handle payment received
  const handlePaymentReceived = useCallback((message: any) => {
    console.log('💰 Yellow Network payment received:', message);
    const payment: YellowPayment = {
      id: `yellow_${Date.now()}`,
      amount: message.amount,
      recipient: message.recipient,
      asset: message.asset || yellowConfig.defaultAsset,
      status: 'completed',
      timestamp: Date.now()
    };
    setPayments(prev => [...prev, payment]);
  }, [yellowConfig.defaultAsset]);
  
  // Handle balance update
  const handleBalanceUpdate = useCallback((message: any) => {
    console.log('💰 Yellow Network balance updated:', message.balance);
    setBalance(message.balance);
  }, []);
  
  // Handle errors
  const handleError = useCallback((message: any) => {
    console.error('❌ Yellow Network error:', message.error);
    setError(message.error);
  }, []);
  
  // Handle reconnection
  const handleReconnection = useCallback(() => {
    if (reconnectAttemptsRef.current < maxReconnectAttempts) {
      reconnectAttemptsRef.current++;
      console.log(`🔄 Attempting to reconnect (${reconnectAttemptsRef.current}/${maxReconnectAttempts})...`);
      
      setTimeout(() => {
        connect().catch(console.error);
      }, 2000 * reconnectAttemptsRef.current);
    } else {
      console.error('❌ Max reconnection attempts reached');
      setError('Connection lost');
    }
  }, [connect]);
  
  // Create a new session for order processing
  const createOrderSession = useCallback(async (orderDetails: {
    orderId: string;
    makerAddress: string;
    amount: string;
    resolverStake?: string;
  }) => {
    if (!isConnected || !address) {
      throw new Error('Not connected to Yellow Network');
    }
    
    try {
      console.log('🟡 Creating Yellow Network session for order:', orderDetails.orderId);
      
      // Create session through backend API
      const response = await fetch('/api/yellow/session/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userAddress: address,
          orderDetails
        }),
      });

      const result = await response.json();
      
      if (result.success) {
        const session: YellowSession = {
          id: result.session.sessionId,
          status: 'active',
          participants: result.session.participants || [address, orderDetails.makerAddress],
          balance: {},
          createdAt: Date.now()
        };
        
        setSessions(prev => new Map(prev.set(result.session.sessionId, session)));
        console.log('✅ Order session created:', result.session.sessionId);
        
        return result.session;
      } else {
        throw new Error(result.error || 'Session creation failed');
      }
      
    } catch (error) {
      console.error('❌ Failed to create order session:', error);
      throw error;
    }
  }, [isConnected, address]);
  
  // Process instant payment
  const processInstantPayment = useCallback(async (paymentDetails: {
    orderId: string;
    amount: string;
    recipient: string;
    upiAddress: string;
    asset?: string;
  }) => {
    if (!isConnected || !address) {
      throw new Error('Not connected to Yellow Network');
    }
    
    try {
      console.log('💸 Processing instant Yellow Network payment:', paymentDetails.orderId);
      
      // Process payment through backend API
      const response = await fetch('/api/yellow/payment/instant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userAddress: address,
          paymentDetails
        }),
      });

      const result = await response.json();
      
      if (result.success) {
        const payment: YellowPayment = {
          id: result.payment.paymentId,
          amount: paymentDetails.amount,
          recipient: paymentDetails.recipient,
          asset: paymentDetails.asset || yellowConfig.defaultAsset,
          status: 'completed',
          timestamp: Date.now()
        };
        
        setPayments(prev => [...prev, payment]);
        console.log('✅ Instant payment processed:', result.payment.paymentId);
        
        return result.payment;
      } else {
        throw new Error(result.error || 'Payment processing failed');
      }
      
    } catch (error) {
      console.error('❌ Failed to process instant payment:', error);
      throw error;
    }
  }, [isConnected, address, yellowConfig.defaultAsset]);
  
  // Get unified balance
  const getUnifiedBalance = useCallback(async () => {
    if (!isConnected || !address) {
      throw new Error('Not connected to Yellow Network');
    }
    
    try {
      console.log('💰 Getting unified balance...');
      
      await loadBalance();
      return balance;
      
    } catch (error) {
      console.error('❌ Failed to get unified balance:', error);
      throw error;
    }
  }, [isConnected, address, loadBalance, balance]);
  
  // Disconnect from Yellow Network
  const disconnect = useCallback(async () => {
    console.log('🔌 Disconnecting from Yellow Network...');
    
    if (address) {
      try {
        await fetch('/api/yellow/disconnect', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            userAddress: address
          }),
        });
      } catch (error) {
        console.error('❌ Failed to disconnect from backend:', error);
      }
    }
    
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    
    setIsConnected(false);
    setSessions(new Map());
    setBalance({});
    setPayments([]);
    callbacksRef.current.clear();
    
    console.log('✅ Disconnected from Yellow Network');
  }, [address]);
  
  // Subscribe to events
  const on = useCallback((eventType: string, callback: (data: any) => void) => {
    callbacksRef.current.set(eventType, callback);
  }, []);
  
  // Unsubscribe from events
  const off = useCallback((eventType: string) => {
    callbacksRef.current.delete(eventType);
  }, []);
  
  // Auto-connect when wallet is available
  useEffect(() => {
    if (address && walletClient && !isConnected && !isInitializing) {
      connect().catch(console.error);
    }
  }, [address, walletClient, isConnected, isInitializing, connect]);
  
  // Cleanup on unmount
  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);
  
  return {
    // Connection state
    isConnected,
    isInitializing,
    error,
    
    // Data
    sessions,
    balance,
    payments,
    
    // Actions
    connect,
    disconnect,
    createOrderSession,
    processInstantPayment,
    getUnifiedBalance,
    
    // Events
    on,
    off,
    
    // Config
    config: yellowConfig
  };
};
