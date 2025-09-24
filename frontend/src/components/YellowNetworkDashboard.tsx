/**
 * Yellow Network Dashboard Component
 * 
 * UI component for managing Yellow Network state channels,
 * instant payments, and cross-chain settlements in YuPI.
 */

'use client';

import React, { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { useYellowNetwork } from '../hooks/useYellowNetwork';

interface YellowNetworkDashboardProps {
  className?: string;
}

export const YellowNetworkDashboard: React.FC<YellowNetworkDashboardProps> = ({ 
  className = '' 
}) => {
  const { address, isConnected: walletConnected } = useAccount();
  const {
    isConnected: yellowConnected,
    isInitializing,
    error,
    sessions,
    balance,
    payments,
    connect,
    disconnect,
    getUnifiedBalance,
    config
  } = useYellowNetwork();
  
  const [isLoadingBalance, setIsLoadingBalance] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  
  // Refresh unified balance
  const handleRefreshBalance = async () => {
    setIsLoadingBalance(true);
    try {
      await getUnifiedBalance();
    } catch (error) {
      console.error('Failed to refresh balance:', error);
    } finally {
      setIsLoadingBalance(false);
    }
  };
  
  // Format balance for display
  const formatBalance = (amount: string, asset: string) => {
    const num = parseFloat(amount) / 1000000; // Assuming 6 decimals
    return `${num.toFixed(2)} ${asset.toUpperCase()}`;
  };
  
  // Get connection status indicator
  const getStatusIndicator = () => {
    if (isInitializing) {
      return (
        <div className="flex items-center gap-2 text-yellow-600">
          <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></div>
          <span className="text-sm font-medium">Connecting...</span>
        </div>
      );
    }
    
    if (yellowConnected) {
      return (
        <div className="flex items-center gap-2 text-green-600">
          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
          <span className="text-sm font-medium">Connected to Yellow Network</span>
        </div>
      );
    }
    
    return (
      <div className="flex items-center gap-2 text-red-600">
        <div className="w-2 h-2 bg-red-500 rounded-full"></div>
        <span className="text-sm font-medium">Disconnected</span>
      </div>
    );
  };
  
  if (!walletConnected) {
    return (
      <div className={`bg-yellow-50 border border-yellow-200 rounded-lg p-6 ${className}`}>
        <div className="text-center">
          <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl">🟡</span>
          </div>
          <h3 className="text-lg font-semibold text-yellow-800 mb-2">
            Yellow Network Integration
          </h3>
          <p className="text-yellow-600 mb-4">
            Connect your wallet to access Yellow Network state channels and instant payments.
          </p>
        </div>
      </div>
    );
  }
  
  return (
    <div className={`bg-white border border-gray-200 rounded-lg shadow-sm ${className}`}>
      {/* Header */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-yellow-100 rounded-full flex items-center justify-center">
              <span className="text-lg">🟡</span>
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-900">
                Yellow Network
              </h2>
              <p className="text-sm text-gray-500">
                State channels & instant settlements
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            {getStatusIndicator()}
            {yellowConnected ? (
              <button
                onClick={disconnect}
                className="px-3 py-1 text-sm bg-red-100 text-red-700 rounded-md hover:bg-red-200 transition-colors"
              >
                Disconnect
              </button>
            ) : (
              <button
                onClick={connect}
                disabled={isInitializing}
                className="px-3 py-1 text-sm bg-yellow-100 text-yellow-700 rounded-md hover:bg-yellow-200 transition-colors disabled:opacity-50"
              >
                {isInitializing ? 'Connecting...' : 'Connect'}
              </button>
            )}
          </div>
        </div>
        
        {error && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-md">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}
      </div>
      
      {/* Content */}
      <div className="p-6">
        {yellowConnected ? (
          <div className="space-y-6">
            {/* Unified Balance */}
            <div className="bg-gradient-to-r from-yellow-50 to-orange-50 rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-semibold text-gray-900">
                  Unified Balance
                </h3>
                <button
                  onClick={handleRefreshBalance}
                  disabled={isLoadingBalance}
                  className="px-3 py-1 text-sm bg-white text-gray-700 rounded-md hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  {isLoadingBalance ? '⟳' : '↻'} Refresh
                </button>
              </div>
              
              {Object.keys(balance).length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {Object.entries(balance).map(([asset, amount]) => (
                    <div key={asset} className="bg-white rounded-lg p-3">
                      <div className="text-sm text-gray-600">{asset.toUpperCase()}</div>
                      <div className="text-lg font-semibold text-gray-900">
                        {formatBalance(amount, asset)}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4">
                  <p className="text-gray-500">No balance data available</p>
                  <button
                    onClick={handleRefreshBalance}
                    className="mt-2 text-sm text-yellow-600 hover:text-yellow-700"
                  >
                    Load balance
                  </button>
                </div>
              )}
            </div>
            
            {/* Active Sessions */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">
                Active Sessions ({sessions.size})
              </h3>
              
              {sessions.size > 0 ? (
                <div className="space-y-2">
                  {Array.from(sessions.values()).map((session) => (
                    <div key={session.id} className="bg-gray-50 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium text-gray-900">
                            {session.id}
                          </div>
                          <div className="text-sm text-gray-500">
                            Status: {session.status} • Participants: {session.participants.length}
                          </div>
                        </div>
                        <div className="text-sm text-gray-500">
                          {new Date(session.createdAt).toLocaleTimeString()}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 bg-gray-50 rounded-lg">
                  <p className="text-gray-500">No active sessions</p>
                </div>
              )}
            </div>
            
            {/* Recent Payments */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">
                Recent Payments ({payments.length})
              </h3>
              
              {payments.length > 0 ? (
                <div className="space-y-2">
                  {payments.slice(-5).reverse().map((payment) => (
                    <div key={payment.id} className="bg-gray-50 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium text-gray-900">
                            {formatBalance(payment.amount, payment.asset)}
                          </div>
                          <div className="text-sm text-gray-500">
                            To: {payment.recipient.slice(0, 8)}...{payment.recipient.slice(-6)}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className={`inline-flex px-2 py-1 text-xs rounded-full ${
                            payment.status === 'completed' 
                              ? 'bg-green-100 text-green-700' 
                              : payment.status === 'pending'
                              ? 'bg-yellow-100 text-yellow-700'
                              : 'bg-red-100 text-red-700'
                          }`}>
                            {payment.status}
                          </div>
                          <div className="text-sm text-gray-500 mt-1">
                            {new Date(payment.timestamp).toLocaleTimeString()}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 bg-gray-50 rounded-lg">
                  <p className="text-gray-500">No recent payments</p>
                </div>
              )}
            </div>
            
            {/* Configuration */}
            <div>
              <button
                onClick={() => setShowDetails(!showDetails)}
                className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-800"
              >
                <span>{showDetails ? '▼' : '▶'}</span>
                Configuration Details
              </button>
              
              {showDetails && (
                <div className="mt-3 bg-gray-50 rounded-lg p-4">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <div className="font-medium text-gray-700">ClearNode URL</div>
                      <div className="text-gray-600 truncate">{config.clearnodeUrl}</div>
                    </div>
                    <div>
                      <div className="font-medium text-gray-700">Default Asset</div>
                      <div className="text-gray-600">{config.defaultAsset.toUpperCase()}</div>
                    </div>
                    <div>
                      <div className="font-medium text-gray-700">Instant Payments</div>
                      <div className="text-gray-600">
                        {config.enableInstantPayments ? 'Enabled' : 'Disabled'}
                      </div>
                    </div>
                    <div>
                      <div className="font-medium text-gray-700">Cross-Chain</div>
                      <div className="text-gray-600">
                        {config.enableCrossChain ? 'Enabled' : 'Disabled'}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl">🟡</span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Connect to Yellow Network
            </h3>
            <p className="text-gray-600 mb-4">
              Enable instant, gas-free payments and cross-chain settlements
            </p>
            <button
              onClick={connect}
              disabled={isInitializing}
              className="px-6 py-2 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 transition-colors disabled:opacity-50"
            >
              {isInitializing ? 'Connecting...' : 'Connect to Yellow Network'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
