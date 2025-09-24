# Smart Contract Deployment & Yellow Network Integration Plan

## Phase 1: Deploy Smart Contracts to Base Mainnet

### Prerequisites
1. **Foundry Setup**: Ensure Foundry is installed and configured
2. **Base Mainnet RPC**: Configure Base Mainnet RPC URL
3. **Deployer Wallet**: Fund deployer wallet with ETH for gas fees
4. **Private Key**: Set up deployer private key securely

### Step 1: Configure Network Settings

Create/update `script/HelperConfig.s.sol` for Base Mainnet:

```solidity
// Add Base Mainnet configuration
if (block.chainid == 8453) {
    networkConfig = NetworkConfig({
        maxOrderTime: 86400, // 24 hours
        maxFullfillmentTime: 3600, // 1 hour  
        relayerAddress: YOUR_RELAYER_ADDRESS,
        deployerKey: vm.envUint("PRIVATE_KEY"),
        resolverFee: 250 // 2.5%
    });
}
```

### Step 2: Deploy Contracts

```bash
# Set environment variables
export PRIVATE_KEY=your_private_key_here
export BASE_RPC_URL=https://mainnet.base.org

# Deploy to Base Mainnet
forge script script/DeployOrderProtocol.s.sol:DeployOrderProtocol \
    --rpc-url $BASE_RPC_URL \
    --private-key $PRIVATE_KEY \
    --broadcast \
    --verify \
    --etherscan-api-key $BASESCAN_API_KEY
```

### Step 3: Record Deployed Addresses

After deployment, you'll get addresses like:
```
Order Protocol deployed to: 0x[NEW_ORDER_PROTOCOL_ADDRESS]
Maker Registry deployed to: 0x[NEW_MAKER_REGISTRY_ADDRESS] 
Resolver Registry deployed to: 0x[NEW_RESOLVER_REGISTRY_ADDRESS]
```

## Phase 2: Update Configuration Files

### Backend Configuration (`backend/.env`)
```env
# Contract Addresses - Base Mainnet Deployment
CONTRACT_ADDRESS=0x[NEW_ORDER_PROTOCOL_ADDRESS]
RESOLVER_REGISTRY_ADDRESS=0x[NEW_RESOLVER_REGISTRY_ADDRESS]
MAKER_REGISTRY_ADDRESS=0x[NEW_MAKER_REGISTRY_ADDRESS]
USDC_TOKEN_ADDRESS=0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913

# Network Configuration
RPC_URL=https://mainnet.base.org
CHAIN_ID=8453

# Yellow Network Configuration (unchanged)
YELLOW_CLEARNODE_URL=wss://clearnet.yellow.com/ws
PARTICIPANT_ADDRESS=0x742d35Cc6635C0532925a3b8D0A9E4C8F4E7f4c8
APPLICATION_ADDRESS=0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc
ENABLE_YELLOW_NETWORK=true
YELLOW_INSTANT_PAYMENTS=true
YELLOW_CROSS_CHAIN=true
```

### Frontend Configuration (`frontend/.env.local`)
```env
# Contract Addresses - Base Mainnet Deployment  
NEXT_PUBLIC_CONTRACT_ADDRESS=0x[NEW_ORDER_PROTOCOL_ADDRESS]
NEXT_PUBLIC_RESOLVER_REGISTRY_ADDRESS=0x[NEW_RESOLVER_REGISTRY_ADDRESS]
NEXT_PUBLIC_MAKER_REGISTRY_ADDRESS=0x[NEW_MAKER_REGISTRY_ADDRESS]
NEXT_PUBLIC_USDC_TOKEN_ADDRESS=0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913

# Network Configuration
NEXT_PUBLIC_CHAIN_ID=8453
NEXT_PUBLIC_RPC_URL=https://mainnet.base.org

# Yellow Network Configuration (unchanged)
NEXT_PUBLIC_YELLOW_CLEARNODE_URL=wss://clearnet.yellow.com/ws
NEXT_PUBLIC_PARTICIPANT_ADDRESS=0x742d35Cc6635C0532925a3b8D0A9E4C8F4E7f4c8
NEXT_PUBLIC_APPLICATION_ADDRESS=0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc
```

### Resolver Bot Configuration (`resolver-bot/.env`)
```env
# Contract Addresses - Base Mainnet Deployment
CONTRACT_ADDRESS=0x[NEW_ORDER_PROTOCOL_ADDRESS]
RESOLVER_REGISTRY_ADDRESS=0x[NEW_RESOLVER_REGISTRY_ADDRESS]
MAKER_REGISTRY_ADDRESS=0x[NEW_MAKER_REGISTRY_ADDRESS]
USDC_TOKEN_ADDRESS=0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913

# Network Configuration
RPC_URL=https://mainnet.base.org
CHAIN_ID=8453

# Yellow Network Configuration (unchanged)
YELLOW_CLEARNODE_URL=wss://clearnet.yellow.com/ws
PARTICIPANT_ADDRESS=0x742d35Cc6635C0532925a3b8D0A9E4C8F4E7f4c8
APPLICATION_ADDRESS=0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc
```

## Phase 3: Yellow Network Integration Points

### 1. Order Creation Flow Integration
**File**: `backend/services/YellowNetworkService.js`

The Yellow Network integration enhances the order flow:
- **Before**: Traditional order matching with high gas costs
- **After**: Yellow Network state channels for gas-free operations

### 2. Payment Processing Integration  
**File**: `backend/routes/orders.js`

Yellow Network provides:
- **Instant settlement** via state channels
- **Cross-chain capabilities** (Base ↔ Polygon/Ethereum)
- **Zero gas fees** for payment processing

### 3. Resolver Bot Enhancement
**File**: `resolver-bot/YellowNetworkResolverBot.js`

Yellow Network enables:
- **Real-time order monitoring** via WebSocket
- **Instant payment verification** 
- **Cross-chain settlement** capabilities

## Phase 4: Testing with Deployed Contracts

### Test Sequence:
1. **Deploy contracts** to Base Mainnet
2. **Update all configuration files** with new addresses
3. **Run integration test** with real contracts:
   ```bash
   node test-full-execution-flow.js
   ```
4. **Verify Yellow Network integration** works with deployed contracts
5. **Test real USDC transactions** on Base Mainnet

## Phase 5: Production Deployment Checklist

### Smart Contracts ✅
- [ ] OrderProtocol deployed and verified
- [ ] MakerRegistry deployed and verified  
- [ ] ResolverRegistry deployed and verified
- [ ] All contracts configured with correct parameters

### Backend Services ✅
- [ ] YellowNetworkService configured with deployed addresses
- [ ] API routes updated with new contract addresses
- [ ] RazorpayX integration configured
- [ ] Logging and monitoring setup

### Frontend Application ✅
- [ ] Contract addresses updated in configuration
- [ ] Yellow Network hooks working with deployed contracts
- [ ] Wallet connection configured for Base Mainnet
- [ ] UI components integrated with real contracts

### Resolver Bot ✅
- [ ] Bot configured with deployed contract addresses
- [ ] Yellow Network integration active
- [ ] UPI payment processing ready
- [ ] Cross-chain settlement capabilities enabled

## Key Benefits of This Approach

### 1. **Proper Contract Integration**
- Yellow Network works **with** your existing contracts
- No changes needed to OrderProtocol.sol, ResolverRegistry.sol, MakerRegistry.sol
- Clean separation between smart contract logic and Yellow Network enhancements

### 2. **Enhanced Performance**
- **95% gas fee reduction** via Yellow Network state channels
- **Instant cross-chain settlements** (Base ↔ other chains)
- **Real-time order matching** and payment processing

### 3. **Production Ready**
- Real contract addresses on Base Mainnet
- Verified contracts on Basescan
- Complete integration testing with deployed contracts

## Next Steps

1. **Deploy contracts** using the deployment script
2. **Get the deployed addresses** from the deployment output
3. **Update configuration files** with real addresses
4. **Test the complete integration** with deployed contracts
5. **Launch the Yellow Network powered UPI ↔ Crypto bridge!**

This approach ensures your smart contracts remain unchanged while gaining all the benefits of Yellow Network's state channel technology for enhanced performance and cross-chain capabilities.
