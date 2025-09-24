#!/bin/bash

echo "🟡 Setting up Yellow Network Integration for YuPI Protocol"
echo "========================================================"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    print_error "Node.js is not installed. Please install Node.js first."
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    print_error "npm is not installed. Please install npm first."
    exit 1
fi

print_status "Node.js and npm are installed"

# Install backend dependencies
echo ""
echo "📦 Installing backend dependencies..."
cd backend
if [ ! -f "package.json" ]; then
    print_error "Backend package.json not found"
    exit 1
fi

npm install
if [ $? -eq 0 ]; then
    print_status "Backend dependencies installed successfully"
else
    print_error "Failed to install backend dependencies"
    exit 1
fi

# Copy environment file if it doesn't exist
if [ ! -f ".env" ]; then
    if [ -f "env.example" ]; then
        cp env.example .env
        print_warning "Created .env file from env.example. Please update with your actual values."
    else
        print_error "No env.example file found"
    fi
else
    print_status "Backend .env file already exists"
fi

cd ..

# Install frontend dependencies
echo ""
echo "📦 Installing frontend dependencies..."
cd frontend
if [ ! -f "package.json" ]; then
    print_error "Frontend package.json not found"
    exit 1
fi

npm install
if [ $? -eq 0 ]; then
    print_status "Frontend dependencies installed successfully"
else
    print_error "Failed to install frontend dependencies"
    exit 1
fi

# Copy environment file if it doesn't exist
if [ ! -f ".env.local" ]; then
    if [ -f "env.example" ]; then
        cp env.example .env.local
        print_warning "Created .env.local file from env.example. Please update with your actual values."
    else
        print_error "No env.example file found"
    fi
else
    print_status "Frontend .env.local file already exists"
fi

cd ..

# Install resolver bot dependencies
echo ""
echo "📦 Installing resolver bot dependencies..."
cd resolver-bot
if [ ! -f "package.json" ]; then
    print_error "Resolver bot package.json not found"
    exit 1
fi

npm install
if [ $? -eq 0 ]; then
    print_status "Resolver bot dependencies installed successfully"
else
    print_error "Failed to install resolver bot dependencies"
    exit 1
fi

cd ..

echo ""
echo "🎉 Yellow Network Integration Setup Complete!"
echo "============================================="
echo ""
print_status "All dependencies installed successfully"
echo ""
echo "📝 Next Steps:"
echo "1. Update environment variables in backend/.env"
echo "2. Update environment variables in frontend/.env.local"
echo "3. Start MongoDB: mongod"
echo "4. Start backend: cd backend && npm run dev"
echo "5. Start frontend: cd frontend && npm run dev"
echo "6. Start resolver bot: cd resolver-bot && node index.js"
echo ""
echo "🔧 Important Environment Variables to Configure:"
echo "Backend (.env):"
echo "- PARTICIPANT_ADDRESS: Your Ethereum address for Yellow Network"
echo "- APPLICATION_ADDRESS: Your application address for Yellow Network"
echo "- RAZORPAY_KEY_ID: Your RazorpayX key ID"
echo "- RAZORPAY_KEY_SECRET: Your RazorpayX key secret"
echo ""
echo "Frontend (.env.local):"
echo "- NEXT_PUBLIC_PARTICIPANT_ADDRESS: Same as backend PARTICIPANT_ADDRESS"
echo "- NEXT_PUBLIC_APPLICATION_ADDRESS: Same as backend APPLICATION_ADDRESS"
echo "- NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID: Your WalletConnect project ID"
echo ""
echo "🟡 Yellow Network Integration is ready to use!"
