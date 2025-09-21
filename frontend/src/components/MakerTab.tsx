"use client";

import { useState } from 'react';

export default function MakerTab() {
  const [isRegistered, setIsRegistered] = useState(false);
  const [formData, setFormData] = useState({
    upiId: '',
    amount: '',
    tokenAddress: '',
    startPrice: '',
    endPrice: ''
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleRegister = () => {
    // Mock registration
    setIsRegistered(true);
    alert('Registration successful! (Mock implementation)');
  };

  const handlePay = () => {
    // Mock payment
    console.log('Payment data:', formData);
    alert('Payment initiated! (Mock implementation)');
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">Maker Dashboard</h2>
      
      {/* Registration Section */}
      <div className="mb-8 p-6 bg-gray-50 rounded-lg">
        <h3 className="text-lg font-semibold mb-4 text-gray-700">Registration Status</h3>
        {!isRegistered ? (
          <div className="text-center">
            <p className="text-gray-600 mb-4">You need to register as a maker first</p>
            <button
              onClick={handleRegister}
              className="bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600 transition-colors"
            >
              Register as Maker (Mock)
            </button>
          </div>
        ) : (
          <div className="text-center">
            <p className="text-green-600 font-medium">✓ You are registered as a maker</p>
          </div>
        )}
      </div>

      {/* Order Creation Form */}
      {isRegistered && (
        <div className="space-y-6">
          <h3 className="text-lg font-semibold text-gray-700">Create New Order</h3>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                UPI ID
              </label>
              <input
                type="text"
                name="upiId"
                value={formData.upiId}
                onChange={handleInputChange}
                placeholder="Enter your UPI ID"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Amount (INR)
              </label>
              <input
                type="number"
                name="amount"
                value={formData.amount}
                onChange={handleInputChange}
                placeholder="Enter amount in INR"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Token Address
              </label>
              <input
                type="text"
                name="tokenAddress"
                value={formData.tokenAddress}
                onChange={handleInputChange}
                placeholder="Enter token contract address"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Start Price (Auction)
                </label>
                <input
                  type="number"
                  name="startPrice"
                  value={formData.startPrice}
                  onChange={handleInputChange}
                  placeholder="Starting price"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  End Price (Auction)
                </label>
                <input
                  type="number"
                  name="endPrice"
                  value={formData.endPrice}
                  onChange={handleInputChange}
                  placeholder="Ending price"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <button
              onClick={handlePay}
              className="w-full bg-green-500 text-white py-3 rounded-lg font-medium hover:bg-green-600 transition-colors"
            >
              Pay & Create Order
            </button>
          </div>
        </div>
      )}
    </div>
  );
}