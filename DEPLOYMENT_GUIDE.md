# 🚀 Smart Contract Deployment & Yellow Network Integration Guide

## Overview

This guide will help you:
1. **Deploy your smart contracts** (OrderProtocol, MakerRegistry, ResolverRegistry) to Base Mainnet
2. **Update configuration** with deployed addresses  
3. **Integrate Yellow Network** with your deployed contracts
4. **Test the complete system**

## Prerequisites

### 1. Install Foundry
```bash
curl -L https://foundry.paradigm.xyz | bash
foundryup
```

### 2. Fund Your Deployer Wallet
- Get ETH on Base Mainnet for gas fees
- Recommended: 0.01 ETH should be sufficient

### 3. Get API Keys
- **Basescan API Key**: For contract verification (optional but recommended)
- **RazorpayX Credentials**: For UPI payment processing

## Step 1: Set Environment Variables

```bash
# Required for deployment
export PRIVATE_KEY=your_deployer_private_key_here
export RELAYER_ADDRESS=your_relayer_address_here

# Optional for contract verification
export BASESCAN_API_KEY=your_basescan_api_key_here
```

## Step 2: Deploy Smart Contracts

Run the deployment script:

```bash
./deploy-base-mainnet.sh
```

This will deploy:
- **MakerRegistry**: For maker registration and management
- **ResolverRegistry**: For resolver registration and staking
- **OrderProtocol**: Main protocol contract for order management

**Expected Output:**
```
Order Protocol deployed to: 0x[NEW_ADDRESS_1]
Maker Registry deployed to: 0x[NEW_ADDRESS_2]  
Resolver Registry deployed to: 0x[NEW_ADDRESS_3]
```

## Step 3: Update Configuration Files

### Backend Configuration (`backend/.env`)
```env
# Contract Addresses - Replace with your deployed addresses
CONTRACT_ADDRESS=0x[OrderProtocol_Address]
RESOLVER_REGISTRY_ADDRESS=0x[ResolverRegistry_Address]
MAKER_REGISTRY_ADDRESS=0x[MakerRegistry_Address]
USDC_TOKEN_ADDRESS=0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913

# Network Configuration
RPC_URL=https://mainnet.base.org
CHAIN_ID=8453

# Yellow Network Configuration
YELLOW_CLEARNODE_URL=wss://clearnet.yellow.com/ws
PARTICIPANT_ADDRESS=0x742d35Cc6635C0532925a3b8D0A9E4C8F4E7f4c8
APPLICATION_ADDRESS=0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc
ENABLE_YELLOW_NETWORK=true
YELLOW_INSTANT_PAYMENTS=true
YELLOW_CROSS_CHAIN=true

# RazorpayX Configuration
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
```

### Frontend Configuration (`frontend/.env.local`)
```env
# Contract Addresses - Replace with your deployed addresses
NEXT_PUBLIC_CONTRACT_ADDRESS=0x[OrderProtocol_Address]
NEXT_PUBLIC_RESOLVER_REGISTRY_ADDRESS=0x[ResolverRegistry_Address]
NEXT_PUBLIC_MAKER_REGISTRY_ADDRESS=0x[MakerRegistry_Address]
NEXT_PUBLIC_USDC_TOKEN_ADDRESS=0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913

# Network Configuration
NEXT_PUBLIC_CHAIN_ID=8453
NEXT_PUBLIC_RPC_URL=https://mainnet.base.org

# Yellow Network Configuration
NEXT_PUBLIC_YELLOW_CLEARNODE_URL=wss://clearnet.yellow.com/ws
NEXT_PUBLIC_PARTICIPANT_ADDRESS=0x742d35Cc6635C0532925a3b8D0A9E4C8F4E7f4c8
NEXT_PUBLIC_APPLICATION_ADDRESS=0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc
```

### Resolver Bot Configuration (`resolver-bot/.env`)
```env
# Private Key for resolver bot
PRIVATE_KEY=your_resolver_private_key

# Contract Addresses - Replace with your deployed addresses
CONTRACT_ADDRESS=0x[OrderProtocol_Address]
RESOLVER_REGISTRY_ADDRESS=0x[ResolverRegistry_Address]
MAKER_REGISTRY_ADDRESS=0x[MakerRegistry_Address]
USDC_TOKEN_ADDRESS=0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913

# Network Configuration
RPC_URL=https://mainnet.base.org
CHAIN_ID=8453

# Backend API
BACKEND_URL=http://localhost:5001

# Yellow Network Configuration
YELLOW_CLEARNODE_URL=wss://clearnet.yellow.com/ws
PARTICIPANT_ADDRESS=0x742d35Cc6635C0532925a3b8D0A9E4C8F4E7f4c8
APPLICATION_ADDRESS=0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc
```

## Step 4: Install Dependencies

```bash
# Backend dependencies
cd backend
npm install

# Frontend dependencies  
cd ../frontend
npm install

# Resolver bot dependencies
cd ../resolver-bot
npm install
```

## Step 5: Test the Integration

Run the comprehensive test with your deployed contracts:

```bash
# From the root directory
node test-full-execution-flow.js
```

This test will:
- ✅ Verify deployed contracts on Base Mainnet
- ✅ Test Yellow Network integration
- ✅ Simulate complete order lifecycle
- ✅ Verify UPI payment processing
- ✅ Test cross-chain settlement capabilities

## Step 6: Start the Services

### Start Backend Service
```bash
cd backend
npm start
```

### Start Frontend Application
```bash
cd frontend
npm run dev
```

### Start Resolver Bot
```bash
cd resolver-bot
node index.js
```

## Yellow Network Integration Benefits

### 🟡 What Yellow Network Adds:

1. **State Channels**: Gas-free order operations
2. **Instant Settlement**: Sub-second cross-chain transfers
3. **Cross-Chain Support**: Base ↔ Ethereum/Polygon/Arbitrum
4. **Cost Savings**: ~95% reduction in gas fees
5. **Real-time Processing**: WebSocket-based order monitoring

### 🔵 How It Works with Your Contracts:

- **Your contracts handle**: Order creation, validation, fulfillment
- **Yellow Network handles**: Payment routing, cross-chain settlement, gas optimization
- **Integration points**: Backend services, resolver bot, frontend hooks

## Troubleshooting

### Common Issues:

1. **Deployment Fails**
   - Check you have enough ETH for gas
   - Verify private key is correct
   - Ensure relayer address is valid

2. **Contract Verification Fails**
   - Check Basescan API key is correct
   - Verification can be done later via Basescan UI

3. **Yellow Network Connection Issues**
   - Verify WebSocket URL is accessible
   - Check participant/application addresses
   - Ensure backend service is running

### Getting Help:

- Check deployment logs for specific error messages
- Verify all environment variables are set correctly
- Test network connectivity to Base Mainnet RPC

## Success Criteria

✅ **Deployment Successful When:**
- All 3 contracts deployed to Base Mainnet
- Contracts verified on Basescan
- Configuration files updated with deployed addresses

✅ **Integration Successful When:**
- Test script shows 100% success rate
- Backend service starts without errors
- Frontend connects to deployed contracts
- Yellow Network integration active

✅ **Production Ready When:**
- All services running smoothly
- Real USDC transactions work
- UPI payments process correctly
- Cross-chain settlements execute

## 🎉 Launch Your UPI ↔ Crypto Bridge!

Once all steps are complete, you'll have a fully functional UPI ↔ Crypto bridge powered by:
- **Your smart contracts** on Base Mainnet
- **Yellow Network** for enhanced performance
- **Complete integration** across all components

**Ready to revolutionize payments in India! 🇮🇳🔵🟡**
