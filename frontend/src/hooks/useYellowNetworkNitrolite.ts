/**
 * Yellow Network Nitrolite React Hook - Speed-First Implementation
 * 
 * React hook that implements the complete "Speed-First" Yellow Network architecture
 * following all 5 chapters of the official Nitrolite documentation:
 * 
 * Chapter 1: Wallet Connection
 * Chapter 2: WebSocket Connection
 * Chapter 3: Session Authentication  
 * Chapter 4: Balance Display
 * Final: P2P Transfers
 * 
 * This hook enables:
 * - Single Sign Flow (one authorization, no wallet pop-ups)
 * - Instant order creation and acceptance via signed messages
 * - Real-time App Session management
 * - Gas-free operations through state channels
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { useAccount, useWalletClient } from 'wagmi';
import { YellowNetworkNitroliteService } from '../services/YellowNetworkNitroliteService';

// TypeScript interfaces
interface YellowNetworkConfig {
  clearnodeUrl?: string;
  appName?: string;
  scope?: string;
  enableInstantPayments?: boolean;
  enableCrossChain?: boolean;
  defaultAsset?: string;
}

interface ConnectionStatus {
  wallet: boolean;
  yellowNetwork: 'Connecting' | 'Connected' | 'Disconnected';
  authenticated: boolean;
  account?: string;
}

interface YellowBalance {
  asset: string;
  amount: string;
  decimals: number;
  symbol: string;
}

interface YellowTransfer {
  id: string;
  recipient: string;
  amount: string;
  asset: string;
  status: 'pending' | 'completed' | 'failed';
  timestamp: number;
  txHash?: string;
  error?: string;
}

interface YellowOrderSession {
  id: string;
  status: 'active' | 'matched' | 'completed' | 'failed';
  orderData: {
    amount: string;
    asset: string;
    upiAddress: string;
    priceRange?: { min: number; max: number };
    duration?: number;
  };
  participants: string[];
  createdAt: number;
  matchedAt?: number;
  completedAt?: number;
}

interface UseYellowNetworkNitroliteReturn {
  // Connection state (Chapter 1 & 2)
  connectionStatus: ConnectionStatus;
  isInitializing: boolean;
  error: string | null;
  
  // Authentication state (Chapter 3)
  isAuthenticated: boolean;
  sessionKey: string | null;
  
  // Balance state (Chapter 4)
  balances: Record<string, YellowBalance>;
  isLoadingBalances: boolean;
  
  // Transfer state (Final)
  pendingTransfers: YellowTransfer[];
  
  // Order session state (Speed-First)
  orderSessions: YellowOrderSession[];
  
  // Actions
  connectWallet: () => Promise<string | null>;
  connectToYellowNetwork: () => Promise<boolean>;
  authenticateSession: () => Promise<string | null>;
  fetchBalances: () => Promise<Record<string, YellowBalance>>;
  executeInstantTransfer: (recipient: string, amount: string, asset?: string) => Promise<YellowTransfer>;
  createOrderSession: (orderData: any) => Promise<string>;
  acceptOrderInstantly: (sessionId: string, orderId: string) => Promise<boolean>;
  disconnect: () => Promise<void>;
  
  // Service instance for advanced usage
  yellowService: YellowNetworkNitroliteService | null;
}

export const useYellowNetworkNitrolite = (
  config?: YellowNetworkConfig
): UseYellowNetworkNitroliteReturn => {
  const { address } = useAccount();
  const { data: walletClient } = useWalletClient();
  
  // Service instance
  const serviceRef = useRef<YellowNetworkNitroliteService | null>(null);
  
  // State management
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>({
    wallet: false,
    yellowNetwork: 'Disconnected',
    authenticated: false
  });
  
  const [isInitializing, setIsInitializing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [sessionKey, setSessionKey] = useState<string | null>(null);
  const [balances, setBalances] = useState<Record<string, YellowBalance>>({});
  const [isLoadingBalances, setIsLoadingBalances] = useState(false);
  const [pendingTransfers, setPendingTransfers] = useState<YellowTransfer[]>([]);
  const [orderSessions, setOrderSessions] = useState<YellowOrderSession[]>([]);

  // Initialize Yellow Network service
  useEffect(() => {
    if (!serviceRef.current) {
      const yellowConfig = {
        clearnodeUrl: config?.clearnodeUrl || process.env.NEXT_PUBLIC_YELLOW_CLEARNODE_URL || 'wss://clearnet.yellow.com/ws',
        appName: config?.appName || process.env.NEXT_PUBLIC_APP_NAME || 'YuPI',
        scope: config?.scope || process.env.NEXT_PUBLIC_AUTH_SCOPE || 'yupi.app',
        ...config
      };
      
      serviceRef.current = new YellowNetworkNitroliteService(yellowConfig);
      
      // Setup event listeners
      setupEventListeners();
      
      console.log('🟡 Yellow Network Nitrolite hook initialized');
    }
  }, [config]);

  // Setup event listeners for the service
  const setupEventListeners = useCallback(() => {
    if (!serviceRef.current) return;
    
    const service = serviceRef.current;
    
    // Chapter 1: Wallet Connection Events
    service.on('walletConnected', (data) => {
      setConnectionStatus(prev => ({
        ...prev,
        wallet: true,
        account: data.account
      }));
      setError(null);
    });
    
    // Chapter 2: WebSocket Connection Events
    service.on('yellowNetworkConnected', () => {
      setConnectionStatus(prev => ({
        ...prev,
        yellowNetwork: 'Connected'
      }));
      setError(null);
    });
    
    service.on('connectionStatusChanged', (status) => {
      setConnectionStatus(prev => ({
        ...prev,
        yellowNetwork: status
      }));
    });
    
    // Chapter 3: Authentication Events
    service.on('sessionAuthenticated', () => {
      setIsAuthenticated(true);
      setSessionKey(service.sessionKey);
      setConnectionStatus(prev => ({
        ...prev,
        authenticated: true
      }));
      setError(null);
    });
    
    // Chapter 4: Balance Events
    service.on('balancesLoading', (loading) => {
      setIsLoadingBalances(loading);
    });
    
    service.on('balancesUpdated', (newBalances) => {
      const formattedBalances: Record<string, YellowBalance> = {};
      
      Object.entries(newBalances).forEach(([asset, data]: [string, any]) => {
        formattedBalances[asset] = {
          asset,
          amount: data.amount || '0',
          decimals: data.decimals || 6,
          symbol: data.symbol || asset.toUpperCase()
        };
      });
      
      setBalances(formattedBalances);
    });
    
    // Final: Transfer Events
    service.on('transferStarted', (transferData) => {
      const transfer: YellowTransfer = {
        id: transferData.transferId,
        recipient: transferData.recipient,
        amount: transferData.amount,
        asset: transferData.asset,
        status: 'pending',
        timestamp: Date.now()
      };
      
      setPendingTransfers(prev => [...prev, transfer]);
    });
    
    service.on('transferCompleted', (transferData) => {
      setPendingTransfers(prev =>
        prev.map(transfer =>
          transfer.id === transferData.id
            ? { ...transfer, status: 'completed', txHash: transferData.txHash }
            : transfer
        )
      );
    });
    
    service.on('transferFailed', (transferData) => {
      setPendingTransfers(prev =>
        prev.map(transfer =>
          transfer.id === transferData.id
            ? { ...transfer, status: 'failed', error: transferData.error }
            : transfer
        )
      );
    });
    
    // Speed-First: Order Session Events
    service.on('orderSessionCreated', (data) => {
      const orderSession: YellowOrderSession = {
        id: data.sessionId,
        status: 'active',
        orderData: data.orderData,
        participants: [address!],
        createdAt: Date.now()
      };
      
      setOrderSessions(prev => [...prev, orderSession]);
    });
    
    service.on('orderMatched', (data) => {
      setOrderSessions(prev =>
        prev.map(session =>
          session.id === data.sessionId
            ? { ...session, status: 'matched', matchedAt: Date.now() }
            : session
        )
      );
    });
    
    service.on('orderAccepted', (data) => {
      console.log('🤝 Order accepted:', data);
    });
    
    // Error handling
    service.on('error', (error) => {
      setError(error.message || 'Unknown error occurred');
      setIsInitializing(false);
    });
    
    // Disconnection
    service.on('disconnected', () => {
      setConnectionStatus({
        wallet: false,
        yellowNetwork: 'Disconnected',
        authenticated: false
      });
      setIsAuthenticated(false);
      setSessionKey(null);
      setBalances({});
      setPendingTransfers([]);
      setOrderSessions([]);
    });
    
  }, [address]);

  // Chapter 1: Connect Wallet
  const connectWallet = useCallback(async (): Promise<string | null> => {
    if (!serviceRef.current) {
      setError('Yellow Network service not initialized');
      return null;
    }
    
    try {
      setError(null);
      setIsInitializing(true);
      
      const account = await serviceRef.current.connectWallet();
      
      setIsInitializing(false);
      return account;
      
    } catch (error: any) {
      setError(error.message || 'Failed to connect wallet');
      setIsInitializing(false);
      return null;
    }
  }, []);

  // Chapter 2: Connect to Yellow Network
  const connectToYellowNetwork = useCallback(async (): Promise<boolean> => {
    if (!serviceRef.current) {
      setError('Yellow Network service not initialized');
      return false;
    }
    
    try {
      setError(null);
      setIsInitializing(true);
      
      const connected = await serviceRef.current.connectToYellowNetwork();
      
      setIsInitializing(false);
      return connected;
      
    } catch (error: any) {
      setError(error.message || 'Failed to connect to Yellow Network');
      setIsInitializing(false);
      return false;
    }
  }, []);

  // Chapter 3: Authenticate Session
  const authenticateSession = useCallback(async (): Promise<string | null> => {
    if (!serviceRef.current) {
      setError('Yellow Network service not initialized');
      return null;
    }
    
    try {
      setError(null);
      setIsInitializing(true);
      
      const authToken = await serviceRef.current.authenticateSession();
      
      setIsInitializing(false);
      return authToken;
      
    } catch (error: any) {
      setError(error.message || 'Failed to authenticate session');
      setIsInitializing(false);
      return null;
    }
  }, []);

  // Chapter 4: Fetch Balances
  const fetchBalances = useCallback(async (): Promise<Record<string, YellowBalance>> => {
    if (!serviceRef.current) {
      setError('Yellow Network service not initialized');
      return {};
    }
    
    try {
      setError(null);
      
      const fetchedBalances = await serviceRef.current.fetchBalances();
      
      // Balances are updated via event listener
      return balances;
      
    } catch (error: any) {
      setError(error.message || 'Failed to fetch balances');
      return {};
    }
  }, [balances]);

  // Final: Execute Instant Transfer
  const executeInstantTransfer = useCallback(async (
    recipient: string,
    amount: string,
    asset: string = 'usdc'
  ): Promise<YellowTransfer> => {
    if (!serviceRef.current) {
      throw new Error('Yellow Network service not initialized');
    }
    
    try {
      setError(null);
      
      const transferResult = await serviceRef.current.executeInstantTransfer(recipient, amount, asset);
      
      return {
        id: transferResult.id,
        recipient,
        amount,
        asset,
        status: transferResult.status as 'pending' | 'completed' | 'failed',
        timestamp: transferResult.timestamp,
        txHash: transferResult.txHash,
        error: transferResult.error
      };
      
    } catch (error: any) {
      setError(error.message || 'Failed to execute instant transfer');
      throw error;
    }
  }, []);

  // Speed-First: Create Order Session
  const createOrderSession = useCallback(async (orderData: any): Promise<string> => {
    if (!serviceRef.current) {
      throw new Error('Yellow Network service not initialized');
    }
    
    try {
      setError(null);
      
      const sessionId = await serviceRef.current.createOrderSession(orderData);
      return sessionId;
      
    } catch (error: any) {
      setError(error.message || 'Failed to create order session');
      throw error;
    }
  }, []);

  // Speed-First: Accept Order Instantly
  const acceptOrderInstantly = useCallback(async (
    sessionId: string,
    orderId: string
  ): Promise<boolean> => {
    if (!serviceRef.current) {
      throw new Error('Yellow Network service not initialized');
    }
    
    try {
      setError(null);
      
      const accepted = await serviceRef.current.acceptOrderInstantly(sessionId, orderId);
      return accepted;
      
    } catch (error: any) {
      setError(error.message || 'Failed to accept order instantly');
      throw error;
    }
  }, []);

  // Disconnect from Yellow Network
  const disconnect = useCallback(async (): Promise<void> => {
    if (!serviceRef.current) return;
    
    try {
      await serviceRef.current.disconnect();
    } catch (error: any) {
      console.error('Error during disconnect:', error);
    }
  }, []);

  // Auto-connect when wallet is available
  useEffect(() => {
    if (address && walletClient && serviceRef.current && !connectionStatus.wallet) {
      // Auto-connect wallet when available
      connectWallet().catch(console.error);
    }
  }, [address, walletClient, connectionStatus.wallet, connectWallet]);

  // Auto-connect to Yellow Network after wallet connection
  useEffect(() => {
    if (connectionStatus.wallet && connectionStatus.yellowNetwork === 'Disconnected' && serviceRef.current) {
      // Auto-connect to Yellow Network
      connectToYellowNetwork().catch(console.error);
    }
  }, [connectionStatus.wallet, connectionStatus.yellowNetwork, connectToYellowNetwork]);

  // Auto-authenticate after Yellow Network connection
  useEffect(() => {
    if (connectionStatus.yellowNetwork === 'Connected' && !connectionStatus.authenticated && serviceRef.current) {
      // Auto-authenticate session
      authenticateSession().catch(console.error);
    }
  }, [connectionStatus.yellowNetwork, connectionStatus.authenticated, authenticateSession]);

  // Auto-fetch balances after authentication
  useEffect(() => {
    if (connectionStatus.authenticated && Object.keys(balances).length === 0 && serviceRef.current) {
      // Auto-fetch balances
      fetchBalances().catch(console.error);
    }
  }, [connectionStatus.authenticated, balances, fetchBalances]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (serviceRef.current) {
        serviceRef.current.disconnect().catch(console.error);
      }
    };
  }, []);

  return {
    // Connection state
    connectionStatus,
    isInitializing,
    error,
    
    // Authentication state
    isAuthenticated,
    sessionKey,
    
    // Balance state
    balances,
    isLoadingBalances,
    
    // Transfer state
    pendingTransfers,
    
    // Order session state
    orderSessions,
    
    // Actions
    connectWallet,
    connectToYellowNetwork,
    authenticateSession,
    fetchBalances,
    executeInstantTransfer,
    createOrderSession,
    acceptOrderInstantly,
    disconnect,
    
    // Service instance
    yellowService: serviceRef.current
  };
};

export default useYellowNetworkNitrolite;
