"use client";

import { useState } from 'react';

// Mock data for existing makers and resolvers
const mockMakers = [
  {
    id: 1,
    address: '0x1234567890abcdef1234567890abcdef12345678',
    isIndian: true,
    identityProof: 'test@upi',
    status: 'active'
  },
  {
    id: 2,
    address: '0x9876543210fedcba9876543210fedcba98765432',
    isIndian: false,
    identityProof: 'PASSPORT123456',
    status: 'active'
  }
];

const mockResolvers = [
  {
    id: 1,
    address: '0xabcdef1234567890abcdef1234567890abcdef12',
    status: 'active'
  },
  {
    id: 2,
    address: '0xfedcba9876543210fedcba9876543210fedcba98',
    status: 'active'
  }
];

export default function AdminTab() {
  const [activeSection, setActiveSection] = useState('register-maker');
  const [makerForm, setMakerForm] = useState({
    address: '',
    isIndian: true,
    identityProof: ''
  });
  const [resolverForm, setResolverForm] = useState({
    address: ''
  });
  const [editingMaker, setEditingMaker] = useState<number | null>(null);
  const [editingResolver, setEditingResolver] = useState<number | null>(null);

  const handleMakerInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setMakerForm(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleResolverInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setResolverForm(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleRegisterMaker = () => {
    console.log('Registering maker:', makerForm);
    alert('Maker registered successfully! (Mock implementation)');
    setMakerForm({ address: '', isIndian: true, identityProof: '' });
  };

  const handleRegisterResolver = () => {
    console.log('Registering resolver:', resolverForm);
    alert('Resolver registered successfully! (Mock implementation)');
    setResolverForm({ address: '' });
  };

  const handleEditMaker = (id: number) => {
    alert(`Edit maker functionality for ID: ${id} (Mock implementation)`);
    setEditingMaker(id);
  };

  const handleDeleteMaker = (id: number) => {
    if (confirm('Are you sure you want to delete this maker?')) {
      alert(`Maker with ID: ${id} deleted! (Mock implementation)`);
    }
  };

  const handleEditResolver = (id: number) => {
    alert(`Edit resolver functionality for ID: ${id} (Mock implementation)`);
    setEditingResolver(id);
  };

  const handleDeleteResolver = (id: number) => {
    if (confirm('Are you sure you want to delete this resolver?')) {
      alert(`Resolver with ID: ${id} deleted! (Mock implementation)`);
    }
  };

  const sections = [
    { id: 'register-maker', label: 'Register Maker' },
    { id: 'manage-makers', label: 'Manage Makers' },
    { id: 'register-resolver', label: 'Register Resolver' },
    { id: 'manage-resolvers', label: 'Manage Resolvers' }
  ];

  return (
    <div className="max-w-6xl mx-auto">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">Admin Dashboard</h2>
      
      {/* Section Navigation */}
      <div className="flex flex-wrap gap-2 mb-6 p-1 bg-gray-100 rounded-lg">
        {sections.map((section) => (
          <button
            key={section.id}
            onClick={() => setActiveSection(section.id)}
            className={`px-4 py-2 rounded-md font-medium transition-colors ${
              activeSection === section.id
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            {section.label}
          </button>
        ))}
      </div>

      {/* Register Maker Section */}
      {activeSection === 'register-maker' && (
        <div className="max-w-2xl">
          <h3 className="text-lg font-semibold mb-4 text-gray-700">Register New Maker</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Wallet Address
              </label>
              <input
                type="text"
                name="address"
                value={makerForm.address}
                onChange={handleMakerInputChange}
                placeholder="Enter wallet address"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  name="isIndian"
                  checked={makerForm.isIndian}
                  onChange={handleMakerInputChange}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm font-medium text-gray-700">Is Indian Resident</span>
              </label>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {makerForm.isIndian ? 'UPI ID' : 'Passport Number'}
              </label>
              <input
                type="text"
                name="identityProof"
                value={makerForm.identityProof}
                onChange={handleMakerInputChange}
                placeholder={makerForm.isIndian ? 'Enter UPI ID' : 'Enter Passport Number'}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <button
              onClick={handleRegisterMaker}
              className="w-full bg-blue-500 text-white py-2 rounded-lg font-medium hover:bg-blue-600 transition-colors"
            >
              Register Maker
            </button>
          </div>
        </div>
      )}

      {/* Manage Makers Section */}
      {activeSection === 'manage-makers' && (
        <div>
          <h3 className="text-lg font-semibold mb-4 text-gray-700">Manage Existing Makers</h3>
          <div className="space-y-4">
            {mockMakers.map((maker) => (
              <div key={maker.id} className="border border-gray-200 rounded-lg p-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
                  <div>
                    <p className="text-sm text-gray-600">Address</p>
                    <p className="font-mono text-sm">{maker.address.substring(0, 10)}...{maker.address.substring(38)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Type</p>
                    <p className="font-medium">{maker.isIndian ? 'Indian' : 'Non-Indian'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Identity Proof</p>
                    <p className="font-medium">{maker.identityProof}</p>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleEditMaker(maker.id)}
                      className="bg-yellow-500 text-white px-3 py-1 rounded text-sm hover:bg-yellow-600 transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDeleteMaker(maker.id)}
                      className="bg-red-500 text-white px-3 py-1 rounded text-sm hover:bg-red-600 transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Register Resolver Section */}
      {activeSection === 'register-resolver' && (
        <div className="max-w-2xl">
          <h3 className="text-lg font-semibold mb-4 text-gray-700">Register New Resolver</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Wallet Address
              </label>
              <input
                type="text"
                name="address"
                value={resolverForm.address}
                onChange={handleResolverInputChange}
                placeholder="Enter resolver wallet address"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <button
              onClick={handleRegisterResolver}
              className="w-full bg-green-500 text-white py-2 rounded-lg font-medium hover:bg-green-600 transition-colors"
            >
              Register Resolver
            </button>
          </div>
        </div>
      )}

      {/* Manage Resolvers Section */}
      {activeSection === 'manage-resolvers' && (
        <div>
          <h3 className="text-lg font-semibold mb-4 text-gray-700">Manage Existing Resolvers</h3>
          <div className="space-y-4">
            {mockResolvers.map((resolver) => (
              <div key={resolver.id} className="border border-gray-200 rounded-lg p-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                  <div>
                    <p className="text-sm text-gray-600">Address</p>
                    <p className="font-mono text-sm">{resolver.address.substring(0, 10)}...{resolver.address.substring(38)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Status</p>
                    <p className="font-medium text-green-600 capitalize">{resolver.status}</p>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleEditResolver(resolver.id)}
                      className="bg-yellow-500 text-white px-3 py-1 rounded text-sm hover:bg-yellow-600 transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDeleteResolver(resolver.id)}
                      className="bg-red-500 text-white px-3 py-1 rounded text-sm hover:bg-red-600 transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}