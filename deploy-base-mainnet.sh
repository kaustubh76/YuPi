#!/bin/bash

# Deploy Smart Contracts to Base Mainnet
# This script deploys OrderProtocol, MakerRegistry, and ResolverRegistry

echo "🔵 Deploying Smart Contracts to Base Mainnet..."
echo "================================================="

# Check if required environment variables are set
if [ -z "$PRIVATE_KEY" ]; then
    echo "❌ Error: PRIVATE_KEY environment variable not set"
    echo "Please set your deployer private key:"
    echo "export PRIVATE_KEY=your_private_key_here"
    exit 1
fi

if [ -z "$RELAYER_ADDRESS" ]; then
    echo "❌ Error: RELAYER_ADDRESS environment variable not set"
    echo "Please set your relayer address:"
    echo "export RELAYER_ADDRESS=0x..."
    exit 1
fi

if [ -z "$BASESCAN_API_KEY" ]; then
    echo "⚠️  Warning: BASESCAN_API_KEY not set - contracts won't be verified"
    echo "Set it with: export BASESCAN_API_KEY=your_api_key"
fi

# Base Mainnet configuration
BASE_RPC_URL="https://mainnet.base.org"
CHAIN_ID=8453

echo "🔧 Configuration:"
echo "   Network: Base Mainnet (Chain ID: $CHAIN_ID)"
echo "   RPC URL: $BASE_RPC_URL"
echo "   Relayer Address: $RELAYER_ADDRESS"
echo ""

# Check if foundry is installed
if ! command -v forge &> /dev/null; then
    echo "❌ Error: Foundry not installed"
    echo "Please install Foundry: curl -L https://foundry.paradigm.xyz | bash"
    exit 1
fi

echo "🏗️  Building contracts..."
forge build

if [ $? -ne 0 ]; then
    echo "❌ Build failed"
    exit 1
fi

echo "✅ Build successful"
echo ""

echo "🚀 Deploying contracts to Base Mainnet..."
echo "This may take a few minutes..."
echo ""

# Deploy contracts
if [ -n "$BASESCAN_API_KEY" ]; then
    # Deploy with verification
    forge script script/DeployOrderProtocol.s.sol:DeployOrderProtocol \
        --rpc-url $BASE_RPC_URL \
        --private-key $PRIVATE_KEY \
        --broadcast \
        --verify \
        --etherscan-api-key $BASESCAN_API_KEY \
        -vvvv
else
    # Deploy without verification
    forge script script/DeployOrderProtocol.s.sol:DeployOrderProtocol \
        --rpc-url $BASE_RPC_URL \
        --private-key $PRIVATE_KEY \
        --broadcast \
        -vvvv
fi

DEPLOY_EXIT_CODE=$?

if [ $DEPLOY_EXIT_CODE -eq 0 ]; then
    echo ""
    echo "🎉 Deployment successful!"
    echo "================================================="
    echo ""
    echo "📋 Next Steps:"
    echo "1. Copy the deployed contract addresses from the output above"
    echo "2. Update your environment files:"
    echo "   - backend/.env"
    echo "   - frontend/.env.local"  
    echo "   - resolver-bot/.env"
    echo ""
    echo "3. Update contract addresses in:"
    echo "   CONTRACT_ADDRESS=0x[OrderProtocol_Address]"
    echo "   RESOLVER_REGISTRY_ADDRESS=0x[ResolverRegistry_Address]"
    echo "   MAKER_REGISTRY_ADDRESS=0x[MakerRegistry_Address]"
    echo ""
    echo "4. Test the integration:"
    echo "   node test-full-execution-flow.js"
    echo ""
    echo "🟡 Your Yellow Network integration is ready to work with deployed contracts!"
else
    echo ""
    echo "❌ Deployment failed with exit code $DEPLOY_EXIT_CODE"
    echo "Please check the error messages above and try again."
    exit 1
fi
