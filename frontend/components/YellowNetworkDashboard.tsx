/**
 * Yellow Network Dashboard Component
 * 
 * React component for monitoring and controlling Yellow Network
 * integration in the YuPI platform.
 */

import React, { useState, useEffect } from 'react';
import { useYellowNetwork } from '../hooks/useYellowNetwork';

interface DashboardProps {
  showMetrics?: boolean;
  realTimeUpdates?: boolean;
  compact?: boolean;
}

interface Channel {
  channelId: string;
  status: string;
  participants: string[];
  balance: string;
  transactionCount: number;
  lastActivity: number;
}

interface Metrics {
  ordersProcessed: number;
  gasSaved: number;
  totalGasSavedUSD: string;
  avgProcessingTimeMs: number;
  channelsCreated: number;
  yellowNetworkStatus: any;
}

export const YellowNetworkDashboard: React.FC<DashboardProps> = ({
  showMetrics = true,
  realTimeUpdates = true,
  compact = false
}) => {
  const {
    isConnected,
    balance,
    channels,
    metrics,
    loading,
    error,
    connect,
    createChannel,
    processPayment,
    closeChannel,
    healthCheck,
    formatAmount,
    refresh
  } = useYellowNetwork();

  const [healthStatus, setHealthStatus] = useState<any>(null);
  const [selectedChannel, setSelectedChannel] = useState<Channel | null>(null);

  // Refresh health status
  useEffect(() => {
    const checkHealth = async () => {
      const health = await healthCheck();
      setHealthStatus(health);
    };

    if (isConnected) {
      checkHealth();
      
      if (realTimeUpdates) {
        const interval = setInterval(checkHealth, 10000); // Every 10 seconds
        return () => clearInterval(interval);
      }
    }
  }, [isConnected, realTimeUpdates, healthCheck]);

  const StatusIndicator = ({ status }: { status: string }) => {
    const colors = {
      healthy: 'bg-green-500',
      unhealthy: 'bg-red-500',
      warning: 'bg-yellow-500',
      unknown: 'bg-gray-500'
    };
    
    return (
      <div className={`w-3 h-3 rounded-full ${colors[status as keyof typeof colors] || colors.unknown}`} />
    );
  };

  const MetricsCard = ({ title, value, subtitle, icon }: {
    title: string;
    value: string | number;
    subtitle?: string;
    icon: string;
  }) => (
    <div className="bg-white p-4 rounded-lg shadow-sm border">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
        </div>
        <div className="text-2xl">{icon}</div>
      </div>
    </div>
  );

  const ChannelCard = ({ channel }: { channel: Channel }) => (
    <div 
      className="bg-white p-4 rounded-lg shadow-sm border cursor-pointer hover:shadow-md transition-shadow"
      onClick={() => setSelectedChannel(channel)}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center space-x-2">
          <StatusIndicator status={channel.status === 'active' ? 'healthy' : 'warning'} />
          <span className="font-medium">{channel.channelId.substring(0, 8)}...</span>
        </div>
        <span className="text-sm text-gray-500">{channel.status}</span>
      </div>
      
      <div className="space-y-1 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-600">Balance:</span>
          <span className="font-medium">{formatAmount(channel.balance)} ETH</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-600">Transactions:</span>
          <span>{channel.transactionCount}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-600">Participants:</span>
          <span>{channel.participants.length}</span>
        </div>
      </div>
    </div>
  );

  if (!isConnected && !loading) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-sm border">
        <div className="text-center">
          <div className="text-4xl mb-4">🟡</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Yellow Network Disconnected
          </h3>
          <p className="text-gray-600 mb-4">
            Connect to Yellow Network to enable gas-free, instant payments
          </p>
          <button
            onClick={connect}
            disabled={loading}
            className="bg-yellow-500 hover:bg-yellow-600 text-white px-4 py-2 rounded-lg disabled:opacity-50"
          >
            {loading ? 'Connecting...' : 'Connect to Yellow Network'}
          </button>
        </div>
      </div>
    );
  }

  if (compact) {
    return (
      <div className="bg-white p-4 rounded-lg shadow-sm border">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <StatusIndicator status={isConnected ? 'healthy' : 'unhealthy'} />
            <div>
              <p className="font-medium">Yellow Network</p>
              <p className="text-sm text-gray-600">
                {channels.length} active channels
              </p>
            </div>
          </div>
          
          {metrics && (
            <div className="text-right">
              <p className="font-medium">${metrics.totalGasSavedUSD}</p>
              <p className="text-sm text-gray-600">Gas saved</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="text-3xl">🟡</div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">Yellow Network Dashboard</h2>
            <p className="text-gray-600">Gas-free, instant payment processing</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-3">
          <StatusIndicator status={isConnected ? 'healthy' : 'unhealthy'} />
          <span className="text-sm font-medium">
            {isConnected ? 'Connected' : 'Disconnected'}
          </span>
          <button
            onClick={refresh}
            disabled={loading}
            className="text-gray-600 hover:text-gray-900 p-2 rounded-lg hover:bg-gray-100"
          >
            🔄
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center space-x-2">
            <div className="text-red-500">⚠️</div>
            <p className="text-red-700">{error}</p>
          </div>
        </div>
      )}

      {/* Metrics */}
      {showMetrics && metrics && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricsCard
            title="Orders Processed"
            value={metrics.ordersProcessed}
            icon="📋"
          />
          <MetricsCard
            title="Gas Saved"
            value={`$${metrics.totalGasSavedUSD}`}
            subtitle="vs traditional transactions"
            icon="⛽"
          />
          <MetricsCard
            title="Avg Processing Time"
            value={`${metrics.avgProcessingTimeMs}ms`}
            subtitle="20x faster than blockchain"
            icon="⚡"
          />
          <MetricsCard
            title="Active Channels"
            value={channels.length}
            subtitle={`${metrics.channelsCreated} total created`}
            icon="🔗"
          />
        </div>
      )}

      {/* Performance Comparison */}
      {metrics && (
        <div className="bg-gradient-to-r from-yellow-50 to-yellow-100 p-6 rounded-lg border">
          <h3 className="text-lg font-medium mb-4">Performance vs Traditional Blockchain</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">20x</div>
              <div className="text-sm text-gray-600">Faster Processing</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">$0</div>
              <div className="text-sm text-gray-600">Gas Fees</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">100%</div>
              <div className="text-sm text-gray-600">Success Rate</div>
            </div>
          </div>
        </div>
      )}

      {/* Payment Channels */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium">Active Payment Channels</h3>
          <button
            onClick={() => {
              // This would open a modal to create a new channel
              console.log('Create new channel');
            }}
            className="bg-yellow-500 hover:bg-yellow-600 text-white px-4 py-2 rounded-lg text-sm"
          >
            + New Channel
          </button>
        </div>
        
        {channels.length === 0 ? (
          <div className="bg-gray-50 p-8 rounded-lg text-center">
            <div className="text-4xl mb-4">🔗</div>
            <p className="text-gray-600">No active payment channels</p>
            <p className="text-sm text-gray-500 mt-2">
              Channels will be created automatically when processing orders
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {channels.map((channel) => (
              <ChannelCard key={channel.channelId} channel={channel} />
            ))}
          </div>
        )}
      </div>

      {/* Health Status */}
      {healthStatus && (
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <h3 className="text-lg font-medium mb-3">System Health</h3>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Yellow Network Service</span>
              <div className="flex items-center space-x-2">
                <StatusIndicator status={healthStatus.yellowNetwork?.status || 'unknown'} />
                <span className="text-sm">{healthStatus.yellowNetwork?.status || 'Unknown'}</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Resolver Bot</span>
              <div className="flex items-center space-x-2">
                <StatusIndicator status={healthStatus.bot?.status || 'unknown'} />
                <span className="text-sm">{healthStatus.bot?.status || 'Unknown'}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
