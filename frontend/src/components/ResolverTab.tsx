"use client";

import { useState, useEffect } from 'react';

interface Order {
  id: number;
  maker: string;
  amount: string;
  tokenAddress: string;
  currentPrice?: string;
  acceptedPrice?: string;
  timeLeft?: string;
  status?: string;
}

export function ResolverTab() {
  const [activeSubTab, setActiveSubTab] = useState<'live' | 'accepted'>('live');
  const [liveOrders, setLiveOrders] = useState<Order[]>([]);
  const [acceptedOrders, setAcceptedOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);

  // Load real orders from API
  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    setLoading(true);
    try {
      // Load live orders
      const liveResponse = await fetch('/api/orders?status=live');
      const liveData = await liveResponse.json();
      if (liveData.success) {
        setLiveOrders(liveData.orders || []);
      }

      // Load accepted orders
      const acceptedResponse = await fetch('/api/orders?status=accepted');
      const acceptedData = await acceptedResponse.json();
      if (acceptedData.success) {
        setAcceptedOrders(acceptedData.orders || []);
      }
    } catch (error) {
      console.error('Failed to load orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptOrder = async (orderId: number) => {
    try {
      const response = await fetch(`/api/orders/${orderId}/accept`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const result = await response.json();
      if (result.success) {
        alert(`Order ${orderId} accepted successfully!`);
        await loadOrders(); // Refresh orders
      } else {
        alert(`Failed to accept order: ${result.error}`);
      }
    } catch (error) {
      console.error('Failed to accept order:', error);
      alert('Failed to accept order. Please try again.');
    }
  };

  const handleFulfillOrder = async (orderId: number, proof: string) => {
    try {
      const response = await fetch(`/api/orders/${orderId}/fulfill`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ proof }),
      });

      const result = await response.json();
      if (result.success) {
        alert(`Order ${orderId} fulfilled successfully!`);
        await loadOrders(); // Refresh orders
      } else {
        alert(`Failed to fulfill order: ${result.error}`);
      }
    } catch (error) {
      console.error('Failed to fulfill order:', error);
      alert('Failed to fulfill order. Please try again.');
    }
  };

  const currentOrders = activeSubTab === 'live' ? liveOrders : acceptedOrders;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">Resolver Dashboard</h2>
        
        {/* Sub-navigation */}
        <div className="flex space-x-1 bg-gray-100 rounded-lg p-1 mb-6">
          <button
            onClick={() => setActiveSubTab('live')}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
              activeSubTab === 'live'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Live Orders ({liveOrders.length})
          </button>
          <button
            onClick={() => setActiveSubTab('accepted')}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
              activeSubTab === 'accepted'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Accepted Orders ({acceptedOrders.length})
          </button>
        </div>

        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-500">Loading orders...</p>
          </div>
        ) : (
          <div className="space-y-4">
            {currentOrders.map((order) => (
              <div key={order.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start">
                  <div className="space-y-2">
                    <div className="flex items-center space-x-4">
                      <span className="font-medium">Order #{order.id}</span>
                      <span className="text-sm text-gray-500">by {order.maker}</span>
                    </div>
                    <div className="flex items-center space-x-4 text-sm">
                      <span>Amount: <span className="font-medium">{order.amount} INR</span></span>
                      <span>Token: <span className="font-mono text-xs">{order.tokenAddress}</span></span>
                      {order.currentPrice && (
                        <span>Current Price: <span className="font-medium text-green-600">{order.currentPrice} INR</span></span>
                      )}
                      {order.acceptedPrice && (
                        <span>Accepted Price: <span className="font-medium text-blue-600">{order.acceptedPrice} INR</span></span>
                      )}
                      {order.timeLeft && (
                        <span>Time Left: <span className="font-medium text-orange-600">{order.timeLeft}</span></span>
                      )}
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    {activeSubTab === 'live' ? (
                      <button
                        onClick={() => handleAcceptOrder(order.id)}
                        className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors text-sm"
                      >
                        Accept Order
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          const proof = prompt('Enter payment proof (UPI transaction ID):');
                          if (proof) handleFulfillOrder(order.id, proof);
                        }}
                        className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors text-sm"
                      >
                        Fulfill Order
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {currentOrders.length === 0 && !loading && (
          <div className="text-center py-8">
            <p className="text-gray-500">
              {activeSubTab === 'live' ? 'No live orders available' : 'No accepted orders to fulfill'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}