/**
 * Yellow Network React Hook
 * 
 * Custom React hook for integrating Yellow Network functionality
 * into the YuPI frontend application.
 */

import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';

interface YellowNetworkState {
  isConnected: boolean;
  balance: string;
  channels: any[];
  metrics: any;
  loading: boolean;
  error: string | null;
}

interface PaymentChannelParams {
  participants: string[];
  amount: string;
  currency?: string;
}

interface PaymentParams {
  channelId: string;
  amount: string;
  metadata?: any;
}

export const useYellowNetwork = () => {
  const [state, setState] = useState<YellowNetworkState>({
    isConnected: false,
    balance: '0',
    channels: [],
    metrics: null,
    loading: false,
    error: null
  });

  // Initialize Yellow Network connection
  const connect = useCallback(async () => {
    setState(prev => ({ ...prev, loading: true, error: null }));
    
    try {
      const response = await fetch('/api/yellow/connect', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const result = await response.json();
      
      if (result.success) {
        setState(prev => ({
          ...prev,
          isConnected: true,
          loading: false
        }));
        
        // Load initial data
        await loadChannels();
        await loadMetrics();
      } else {
        throw new Error(result.error || 'Connection failed');
      }
    } catch (error) {
      setState(prev => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Connection failed'
      }));
    }
  }, []);

  // Load payment channels
  const loadChannels = useCallback(async () => {
    try {
      const response = await fetch('/api/yellow/channels');
      const result = await response.json();
      
      if (result.success) {
        setState(prev => ({
          ...prev,
          channels: result.channels || []
        }));
      }
    } catch (error) {
      console.error('Failed to load channels:', error);
    }
  }, []);

  // Load performance metrics
  const loadMetrics = useCallback(async () => {
    try {
      const response = await fetch('/api/yellow/metrics');
      const result = await response.json();
      
      if (result.success) {
        setState(prev => ({
          ...prev,
          metrics: result.metrics,
          balance: result.metrics?.totalBalance || '0'
        }));
      }
    } catch (error) {
      console.error('Failed to load metrics:', error);
    }
  }, []);

  // Create payment channel
  const createChannel = useCallback(async (params: PaymentChannelParams) => {
    setState(prev => ({ ...prev, loading: true, error: null }));
    
    try {
      const response = await fetch('/api/yellow/channels/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(params)
      });

      const result = await response.json();
      
      if (result.success) {
        // Reload channels
        await loadChannels();
        setState(prev => ({ ...prev, loading: false }));
        return result.channel;
      } else {
        throw new Error(result.error || 'Channel creation failed');
      }
    } catch (error) {
      setState(prev => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Channel creation failed'
      }));
      throw error;
    }
  }, [loadChannels]);

  // Process payment through channel
  const processPayment = useCallback(async (params: PaymentParams) => {
    setState(prev => ({ ...prev, loading: true, error: null }));
    
    try {
      const response = await fetch('/api/yellow/payments/process', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(params)
      });

      const result = await response.json();
      
      if (result.success) {
        // Reload data
        await loadChannels();
        await loadMetrics();
        setState(prev => ({ ...prev, loading: false }));
        return result.payment;
      } else {
        throw new Error(result.error || 'Payment processing failed');
      }
    } catch (error) {
      setState(prev => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Payment processing failed'
      }));
      throw error;
    }
  }, [loadChannels, loadMetrics]);

  // Get channel status
  const getChannelStatus = useCallback(async (channelId: string) => {
    try {
      const response = await fetch(`/api/yellow/channels/${channelId}/status`);
      const result = await response.json();
      
      if (result.success) {
        return result.status;
      } else {
        throw new Error(result.error || 'Failed to get channel status');
      }
    } catch (error) {
      console.error('Failed to get channel status:', error);
      throw error;
    }
  }, []);

  // Close payment channel
  const closeChannel = useCallback(async (channelId: string) => {
    setState(prev => ({ ...prev, loading: true, error: null }));
    
    try {
      const response = await fetch(`/api/yellow/channels/${channelId}/close`, {
        method: 'POST'
      });

      const result = await response.json();
      
      if (result.success) {
        // Reload channels
        await loadChannels();
        setState(prev => ({ ...prev, loading: false }));
        return result;
      } else {
        throw new Error(result.error || 'Channel closure failed');
      }
    } catch (error) {
      setState(prev => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Channel closure failed'
      }));
      throw error;
    }
  }, [loadChannels]);

  // Health check
  const healthCheck = useCallback(async () => {
    try {
      const response = await fetch('/api/yellow/health');
      const result = await response.json();
      return result;
    } catch (error) {
      console.error('Health check failed:', error);
      return { status: 'unhealthy', error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }, []);

  // Utility functions
  const formatAmount = useCallback((amount: string, decimals: number = 18) => {
    return ethers.formatUnits(amount, decimals);
  }, []);

  const parseAmount = useCallback((amount: string, decimals: number = 18) => {
    return ethers.parseUnits(amount, decimals).toString();
  }, []);

  // Auto-connect on mount
  useEffect(() => {
    connect();
  }, [connect]);

  // Auto-refresh data every 30 seconds
  useEffect(() => {
    if (!state.isConnected) return;

    const interval = setInterval(() => {
      loadChannels();
      loadMetrics();
    }, 30000);

    return () => clearInterval(interval);
  }, [state.isConnected, loadChannels, loadMetrics]);

  return {
    // State
    isConnected: state.isConnected,
    balance: state.balance,
    channels: state.channels,
    metrics: state.metrics,
    loading: state.loading,
    error: state.error,
    
    // Actions
    connect,
    createChannel,
    processPayment,
    getChannelStatus,
    closeChannel,
    healthCheck,
    
    // Utilities
    formatAmount,
    parseAmount,
    
    // Data refresh
    refresh: () => {
      loadChannels();
      loadMetrics();
    }
  };
};
