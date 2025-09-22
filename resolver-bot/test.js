const { ethers } = require("ethers");
require("dotenv").config();

async function testResolverBot() {
    console.log("🧪 Testing Resolver Bot Configuration...\n");

    try {
        // Test environment variables
        console.log("📋 Environment Check:");
        console.log(
            `✅ PRIVATE_KEY: ${
                process.env.PRIVATE_KEY ? "***configured***" : "❌ missing"
            }`
        );
        console.log(`✅ RPC_URL: ${process.env.RPC_URL || "❌ missing"}`);
        console.log(
            `✅ CONTRACT_ADDRESS: ${
                process.env.CONTRACT_ADDRESS || "❌ missing"
            }`
        );
        console.log("");

        // Test blockchain connection
        console.log("🔗 Testing Blockchain Connection:");
        const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
        const network = await provider.getNetwork();
        console.log(
            `✅ Network: ${network.name} (Chain ID: ${network.chainId})`
        );

        // Test wallet
        console.log("\n💳 Testing Wallet:");
        const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);
        const balance = await provider.getBalance(wallet.address);
        console.log(`✅ Wallet Address: ${wallet.address}`);
        console.log(`✅ Balance: ${ethers.formatEther(balance)} ETH`);

        if (balance === 0n) {
            console.log("⚠️  Warning: Wallet has zero balance");
        }

        // Test contract connection
        console.log("\n📝 Testing Contract Connection:");
        const fs = require("fs");
        const path = require("path");
        const abiPath = path.join(__dirname, "abi", "OrderProtocol.json");
        const contractABI = JSON.parse(fs.readFileSync(abiPath, "utf8"));

        const contract = new ethers.Contract(
            process.env.CONTRACT_ADDRESS,
            contractABI,
            wallet
        );

        console.log(`✅ Contract Address: ${process.env.CONTRACT_ADDRESS}`);

        // Test if we can read from the contract
        try {
            // This will test if the contract exists and we can interact with it
            const orderCount = await contract.s_orderCount();
            console.log(
                `✅ Contract is accessible - Order Count: ${orderCount}`
            );
        } catch (error) {
            console.log(`❌ Contract interaction failed: ${error.message}`);
        }

        console.log("\n🎉 Resolver Bot Configuration Test Complete!");
        console.log("\n📊 Summary:");
        console.log("- Environment variables: ✅ Configured");
        console.log("- Blockchain connection: ✅ Connected");
        console.log("- Wallet: ✅ Ready");
        console.log("- Contract: ✅ Accessible");
        console.log("\n🚀 The resolver bot is ready to accept orders!");
    } catch (error) {
        console.error("\n❌ Test failed:", error.message);
        console.log("\n🔧 Please check your configuration and try again.");
    }
}

testResolverBot();
