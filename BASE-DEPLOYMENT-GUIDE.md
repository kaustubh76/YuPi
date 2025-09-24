# 🟡 YuPI Contracts Deployment to Base Mainnet

This guide will help you deploy the YuPI contracts to Base mainnet and integrate them with Yellow Network.

## 📋 Prerequisites

1. **Foundry installed**
   ```bash
   curl -L https://foundry.paradigm.xyz | bash
   foundryup
   ```

2. **Funded wallet on Base mainnet**
   - You need ETH on Base for deployment
   - Minimum 0.01 ETH recommended

3. **Environment setup**
   - Copy `.env.base.example` to `.env`
   - Fill in your private key and other details

## 🚀 Quick Deployment

### Step 1: Pre-deployment Check
```bash
./pre-deployment-check.sh
```

This will verify:
- ✅ Foundry tools installed
- ✅ Contract files present
- ✅ Environment variables set
- ✅ Network connectivity
- ✅ Wallet balance sufficient
- ✅ Contracts compile successfully

### Step 2: Deploy Contracts
```bash
./deploy-base-contracts.sh
```

This will:
- 🏗️  Build and test contracts
- 🚀 Deploy to Base mainnet
- ✅ Verify contracts on Basescan
- 📝 Save contract addresses
- 🟡 Configure Yellow Network integration

### Step 3: Start Yellow Network Integration
```bash
./start-yellow-integration.sh
```

## 📊 What Gets Deployed

| Contract | Purpose |
|----------|---------|
| **OrderProtocol** | Main contract for P2P orders |
| **MakerRegistry** | Registry for order makers |
| **ResolverRegistry** | Registry for order resolvers |

## 🟡 Yellow Network Integration

After deployment, the contracts are automatically configured for Yellow Network:

- **Application Address**: Set to OrderProtocol contract
- **Participant Address**: Set to your wallet address
- **ClearNode URL**: `wss://clenet.yellow.com/ws`

## 🔧 Configuration Files

The deployment process creates/updates:

1. **`.env`** - Updated with contract addresses
2. **`.env.yellow`** - Yellow Network configuration
3. **`deployed-contracts-base.json`** - Deployment summary
4. **`yellow-network-base-config.json`** - Yellow Network config

## ⚠️ Important Notes

- **Private Keys**: Never share your private keys
- **Gas Costs**: Deployment typically costs 0.005-0.01 ETH
- **Verification**: Contracts are auto-verified on Basescan
- **Testing**: Test on testnet first if needed

## 🔍 Verification

After deployment, verify:

1. **Contracts on Basescan**
   - Check contract addresses in terminal output
   - Verify source code is published

2. **Yellow Network Ready**
   - Run: `node yellow-network-status-demo.js`
   - Should show 100% integration ready

3. **Backend Integration**
   - Contract addresses in `.env`
   - Yellow Network config updated

## 🚨 Troubleshooting

### Deployment Fails
- Check wallet has sufficient ETH
- Verify private key format (0x...)
- Check network connectivity

### Verification Fails
- Set `BASESCAN_API_KEY` in `.env`
- Manually verify at basescan.org

### Yellow Network Issues
- Check contract addresses in `.env.yellow`
- Verify participant address matches wallet

## 📞 Support

- 📚 Check documentation files
- 🔍 Run diagnostics: `./pre-deployment-check.sh`
- 📊 Check status: `node yellow-network-status-demo.js`

---

## 🎉 Success!

Once deployed, you'll have:
- ✅ YuPI contracts on Base mainnet
- ✅ Yellow Network integration ready
- ✅ Gas-free P2P trading enabled
- ✅ Cross-chain settlements available

**Ready to start trading with zero gas fees! 🟡**
