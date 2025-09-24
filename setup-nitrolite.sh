#!/bin/bash

# Yellow Network Nitrolite Setup Script
# Sets up the clean Yellow Network Nitrolite integration

echo "🟡 Yellow Network Nitrolite Setup"
echo "=================================="

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "❌ Error: Please run this script from the project root directory"
    exit 1
fi

echo "📁 Setting up directory structure..."

# Create necessary directories if they don't exist
mkdir -p backend/services
mkdir -p backend/routes
mkdir -p frontend/src/hooks
mkdir -p frontend/src/components
mkdir -p resolver-bot

echo "✅ Directory structure ready"

echo "📦 Installing dependencies..."

# Install main dependencies
echo "Installing main project dependencies..."
npm install

# Install backend dependencies
echo "Installing backend dependencies..."
cd backend
npm install ws ethers
cd ..

# Install frontend dependencies  
echo "Installing frontend dependencies..."
cd frontend
npm install @erc7824/nitrolite viem wagmi
cd ..

# Install resolver bot dependencies
echo "Installing resolver bot dependencies..."
cd resolver-bot
npm install ws ethers
cd ..

echo "✅ Dependencies installed"

echo "⚙️ Setting up configuration..."

# Create environment files if they don't exist
if [ ! -f ".env" ]; then
    cp .env.example .env
    echo "📄 Created .env from example"
fi

if [ ! -f ".env.yellow" ]; then
    cp .env.yellow.example .env.yellow
    echo "📄 Created .env.yellow from example"
fi

# Setup resolver bot environment
if [ ! -f "resolver-bot/.env" ]; then
    cat > resolver-bot/.env << EOF
# Yellow Network Nitrolite Configuration
VITE_NITROLITE_WS_URL=wss://clearnet.yellow.com/ws
YELLOW_CLEARNODE_URL=wss://clearnet.yellow.com/ws

# Backend signer for Nitrolite operations
BACKEND_SIGNER_PRIVATE_KEY=your_backend_private_key_here

# YuPI Backend URL
BACKEND_URL=http://localhost:5001

# Logging
LOG_LEVEL=info
EOF
    echo "📄 Created resolver-bot/.env"
fi

echo "✅ Configuration files ready"

echo "🧪 Running integration tests..."

# Run the integration test
node test-nitrolite-integration.js

if [ $? -eq 0 ]; then
    echo ""
    echo "🎉 Yellow Network Nitrolite setup completed successfully!"
    echo ""
    echo "📚 Next Steps:"
    echo "1. Update environment variables in .env files with your actual values"
    echo "2. Install Nitrolite SDK: npm install @erc7824/nitrolite"
    echo "3. Start backend: cd backend && npm start"
    echo "4. Start frontend: cd frontend && npm run dev"  
    echo "5. Start resolver bot: cd resolver-bot && node index.js"
    echo "6. Review YELLOW_NETWORK_NITROLITE_COMPLETE_GUIDE.md for detailed usage"
    echo ""
    echo "🟡 Yellow Network Nitrolite integration is ready!"
else
    echo ""
    echo "⚠️ Setup completed with warnings. Please review the test results above."
    echo "Some components may need manual configuration."
fi
