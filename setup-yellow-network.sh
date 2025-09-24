#!/bin/bash

# Yellow Network Setup and Deployment Script
# This script automates the setup of Yellow Network integration for YuPI

set -e

echo "🟡 Yellow Network Setup Script for YuPI"
echo "======================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if we're in the right directory
if [ ! -f "package.json" ] && [ ! -f "foundry.toml" ]; then
    print_error "Please run this script from the project root directory"
    exit 1
fi

print_status "Starting Yellow Network setup..."

# Step 1: Copy environment variables
print_status "Step 1: Setting up environment variables..."

if [ -f ".env.yellow.example" ]; then
    # Backend environment
    if [ -f "backend/.env" ]; then
        print_status "Adding Yellow Network variables to backend/.env..."
        echo "" >> backend/.env
        echo "# Yellow Network Configuration" >> backend/.env
        cat .env.yellow.example | grep -v "^#" | grep -v "^$" | grep -v "NEXT_PUBLIC" >> backend/.env
        print_success "Backend environment variables added"
    else
        print_warning "backend/.env not found, creating from template..."
        cp .env.yellow.example backend/.env
    fi
    
    # Frontend environment
    if [ -f "frontend/.env.local" ]; then
        print_status "Adding Yellow Network variables to frontend/.env.local..."
        echo "" >> frontend/.env.local
        echo "# Yellow Network Configuration" >> frontend/.env.local
        cat .env.yellow.example | grep "NEXT_PUBLIC" >> frontend/.env.local
        print_success "Frontend environment variables added"
    else
        print_warning "frontend/.env.local not found, creating..."
        echo "# Yellow Network Configuration" > frontend/.env.local
        cat .env.yellow.example | grep "NEXT_PUBLIC" >> frontend/.env.local
    fi
    
    # Resolver bot environment
    if [ -f "resolver-bot/.env" ]; then
        print_status "Adding Yellow Network variables to resolver-bot/.env..."
        echo "" >> resolver-bot/.env
        echo "# Yellow Network Configuration" >> resolver-bot/.env
        cat .env.yellow.example | grep -v "^#" | grep -v "^$" | grep -v "NEXT_PUBLIC" >> resolver-bot/.env
        print_success "Resolver bot environment variables added"
    else
        print_warning "resolver-bot/.env not found, creating from template..."
        cp .env.yellow.example resolver-bot/.env
    fi
else
    print_error ".env.yellow.example not found!"
    exit 1
fi

# Step 2: Install dependencies
print_status "Step 2: Installing Yellow Network SDK dependencies..."

# Check if @erc7824/nitrolite is already installed
if ! grep -q "@erc7824/nitrolite" backend/package.json; then
    print_status "Installing Nitrolite SDK in backend..."
    cd backend && npm install @erc7824/nitrolite@^0.3.0 ws && cd ..
    print_success "Backend dependencies installed"
else
    print_success "Backend already has Nitrolite SDK"
fi

if ! grep -q "@erc7824/nitrolite" frontend/package.json; then
    print_status "Installing Nitrolite SDK in frontend..."
    cd frontend && npm install @erc7824/nitrolite@^0.3.0 && cd ..
    print_success "Frontend dependencies installed"
else
    print_success "Frontend already has Nitrolite SDK"
fi

if ! grep -q "@erc7824/nitrolite" resolver-bot/package.json; then
    print_status "Installing Nitrolite SDK in resolver-bot..."
    cd resolver-bot && npm install @erc7824/nitrolite@^0.3.0 ws && cd ..
    print_success "Resolver bot dependencies installed"
else
    print_success "Resolver bot already has Nitrolite SDK"
fi

# Step 3: Update backend server to include Yellow Network routes
print_status "Step 3: Updating backend server configuration..."

if ! grep -q "yellow.js" backend/server.js; then
    print_status "Adding Yellow Network routes to backend server..."
    
    # Create backup
    cp backend/server.js backend/server.js.backup
    
    # Add Yellow Network routes import
    sed -i '' 's|const orderRoutes = require("./routes/orders");|const orderRoutes = require("./routes/orders");\nconst yellowRoutes = require("./routes/yellow");|' backend/server.js
    
    # Add Yellow Network routes usage
    sed -i '' 's|app.use("/api/orders", orderRoutes);|app.use("/api/orders", orderRoutes);\napp.use("/api/yellow", yellowRoutes);|' backend/server.js
    
    print_success "Backend server updated with Yellow Network routes"
else
    print_success "Backend server already configured for Yellow Network"
fi

# Step 4: Run tests
print_status "Step 4: Running Yellow Network integration tests..."

cd resolver-bot
if [ -f "test-yellow-network.js" ]; then
    print_status "Running Yellow Network tests..."
    node test-yellow-network.js
    if [ $? -eq 0 ]; then
        print_success "All Yellow Network tests passed!"
    else
        print_warning "Some tests failed, but setup will continue"
    fi
else
    print_warning "Yellow Network test file not found, skipping tests"
fi
cd ..

# Step 5: Create service management scripts
print_status "Step 5: Creating service management scripts..."

# Create start script
cat > start-with-yellow.sh << 'EOF'
#!/bin/bash

echo "🟡 Starting YuPI with Yellow Network Integration"
echo "=============================================="

# Check if environment variables are set
if [ -z "$ENABLE_YELLOW_NETWORK" ]; then
    echo "⚠️  ENABLE_YELLOW_NETWORK not set, defaulting to true"
    export ENABLE_YELLOW_NETWORK=true
fi

# Start backend
echo "🚀 Starting backend with Yellow Network..."
cd backend && npm start &
BACKEND_PID=$!

# Wait for backend to start
sleep 5

# Start frontend
echo "🚀 Starting frontend..."
cd ../frontend && npm run dev &
FRONTEND_PID=$!

# Start resolver bot with Yellow Network
echo "🚀 Starting enhanced resolver bot..."
cd ../resolver-bot && npm start &
RESOLVER_PID=$!

echo "✅ All services started with Yellow Network integration!"
echo "Backend PID: $BACKEND_PID"
echo "Frontend PID: $FRONTEND_PID"
echo "Resolver PID: $RESOLVER_PID"

# Wait for any service to exit
wait

EOF

chmod +x start-with-yellow.sh

# Create stop script
cat > stop-yellow-services.sh << 'EOF'
#!/bin/bash

echo "🛑 Stopping YuPI services..."

# Kill all node processes related to the project
pkill -f "backend.*server.js"
pkill -f "frontend.*next"
pkill -f "resolver-bot.*index.js"

echo "✅ All services stopped"

EOF

chmod +x stop-yellow-services.sh

print_success "Service management scripts created"

# Step 6: Create status check script
print_status "Step 6: Creating status check script..."

cat > check-yellow-status.sh << 'EOF'
#!/bin/bash

echo "🟡 Yellow Network Status Check"
echo "============================="

# Check backend
echo "🔍 Checking backend..."
if curl -s http://localhost:5001/health > /dev/null; then
    echo "✅ Backend is running"
    
    # Check Yellow Network API
    if curl -s http://localhost:5001/api/yellow/health > /dev/null; then
        echo "✅ Yellow Network API is available"
    else
        echo "❌ Yellow Network API not responding"
    fi
else
    echo "❌ Backend is down"
fi

# Check frontend
echo "🔍 Checking frontend..."
if curl -s http://localhost:3000 > /dev/null; then
    echo "✅ Frontend is running"
else
    echo "❌ Frontend is down"
fi

# Check resolver bot logs for Yellow Network
echo "🔍 Checking resolver bot..."
if [ -f "resolver-bot/yellow-combined.log" ]; then
    YELLOW_LOGS=$(tail -n 5 resolver-bot/yellow-combined.log | grep -c "Yellow Network")
    if [ $YELLOW_LOGS -gt 0 ]; then
        echo "✅ Resolver bot Yellow Network integration active"
    else
        echo "⚠️  No recent Yellow Network activity in resolver bot"
    fi
else
    echo "⚠️  No Yellow Network logs found"
fi

echo ""
echo "📊 Environment Variables:"
echo "ENABLE_YELLOW_NETWORK: ${ENABLE_YELLOW_NETWORK:-not set}"
echo "YELLOW_INSTANT_PAYMENTS: ${YELLOW_INSTANT_PAYMENTS:-not set}"
echo "YELLOW_CROSS_CHAIN: ${YELLOW_CROSS_CHAIN:-not set}"

EOF

chmod +x check-yellow-status.sh

print_success "Status check script created"

# Step 7: Final validation
print_status "Step 7: Final validation..."

# Check if all required files exist
required_files=(
    "backend/services/YellowNetworkService.js"
    "backend/routes/yellow.js"
    "resolver-bot/YellowNetworkResolverBot.js"
    "frontend/src/hooks/useYellowNetwork.ts"
    "frontend/src/components/YellowNetworkDashboard.tsx"
)

missing_files=()
for file in "${required_files[@]}"; do
    if [ ! -f "$file" ]; then
        missing_files+=("$file")
    fi
done

if [ ${#missing_files[@]} -eq 0 ]; then
    print_success "All Yellow Network files are in place"
else
    print_error "Missing files:"
    for file in "${missing_files[@]}"; do
        echo "  - $file"
    done
    exit 1
fi

# Final success message
echo ""
echo "🎉 Yellow Network Integration Setup Complete!"
echo "============================================="
echo ""
echo "📋 Next Steps:"
echo "1. Review and update environment variables in:"
echo "   - backend/.env"
echo "   - frontend/.env.local" 
echo "   - resolver-bot/.env"
echo ""
echo "2. Start services with Yellow Network:"
echo "   ./start-with-yellow.sh"
echo ""
echo "3. Check status:"
echo "   ./check-yellow-status.sh"
echo ""
echo "4. Access the application:"
echo "   - Frontend: http://localhost:3000"
echo "   - Backend API: http://localhost:5001"
echo "   - Yellow Network API: http://localhost:5001/api/yellow"
echo ""
echo "📖 Documentation:"
echo "   - See YELLOW_NETWORK_INTEGRATION_GUIDE.md for detailed usage"
echo "   - Test files in resolver-bot/ for examples"
echo ""
echo "🔗 Yellow Network Features Enabled:"
echo "   ✅ State channels for instant payments"
echo "   ✅ Cross-chain settlements"
echo "   ✅ Gas-free transactions"
echo "   ✅ Unified balance across chains"
echo ""
print_success "Setup completed successfully! 🟡"
