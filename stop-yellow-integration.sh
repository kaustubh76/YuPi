#!/bin/bash

echo "🛑 Stopping Yellow Network Integration Services"
echo "============================================="

# Kill all node processes (be careful with this in production)
pkill -f "npm start"
pkill -f "npm run dev"
pkill -f "node.*backend"
pkill -f "next.*frontend"

echo "✅ Services stopped"
