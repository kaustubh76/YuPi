const { ethers } = require("ethers");
const winston = require("winston");
const fs = require("fs");
const path = require("path");
const axios = require("axios");
require("dotenv").config();

// Configure logger
const logger = winston.createLogger({
    level: process.env.LOG_LEVEL || "info",
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json()
    ),
    defaultMeta: { service: "resolver-bot" },
    transports: [
        new winston.transports.File({ filename: "error.log", level: "error" }),
        new winston.transports.File({ filename: "combined.log" }),
        new winston.transports.Console({
            format: winston.format.combine(
                winston.format.colorize(),
                winston.format.simple()
            ),
        }),
    ],
});

class ResolverBot {
    constructor() {
        this.provider = null;
        this.wallet = null;
        this.contract = null;
        this.isListening = false;
        this.retryAttempts = 3;
        this.retryDelay = 2000; // 2 seconds
    }

    async initialize() {
        try {
            logger.info("Initializing Resolver Bot...");

            // Validate environment variables
            this.validateEnvironment();

            // Set up blockchain connection
            this.provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
            this.wallet = new ethers.Wallet(
                process.env.PRIVATE_KEY,
                this.provider
            );

            // Load contract ABI
            const abiPath = path.join(__dirname, "abi", "OrderProtocol.json");
            const contractABI = JSON.parse(fs.readFileSync(abiPath, "utf8"));

            // Create contract instance
            this.contract = new ethers.Contract(
                process.env.CONTRACT_ADDRESS,
                contractABI,
                this.wallet
            );

            // Test connection
            await this.testConnection();

            logger.info("Resolver Bot initialized successfully");
            logger.info(`Wallet Address: ${this.wallet.address}`);
            logger.info(`Contract Address: ${process.env.CONTRACT_ADDRESS}`);
            logger.info(`Backend URL: ${process.env.BACKEND_URL}`);
            logger.info(`RazorpayX Key ID: ${process.env.RAZORPAYX_KEY_ID}`);
            logger.info(`RazorpayX configured: ✅`);
        } catch (error) {
            logger.error("Failed to initialize Resolver Bot:", error);
            throw error;
        }
    }

    validateEnvironment() {
        const requiredVars = [
            "PRIVATE_KEY",
            "RPC_URL",
            "CONTRACT_ADDRESS",
            "BACKEND_URL",
            "RAZORPAYX_KEY_ID",
            "RAZORPAYX_KEY_SECRET",
        ];
        for (const varName of requiredVars) {
            if (!process.env[varName]) {
                throw new Error(
                    `Missing required environment variable: ${varName}`
                );
            }
        }
    }

    async testConnection() {
        try {
            const network = await this.provider.getNetwork();
            const balance = await this.provider.getBalance(this.wallet.address);

            logger.info(
                `Connected to network: ${network.name} (Chain ID: ${network.chainId})`
            );
            logger.info(`Wallet balance: ${ethers.formatEther(balance)} ETH`);

            if (balance === 0n) {
                logger.warn(
                    "Wallet has zero balance - may not be able to send transactions"
                );
            }
        } catch (error) {
            logger.error("Connection test failed:", error);
            throw error;
        }
    }

    calculateAcceptedPrice(startPrice, endPrice) {
        // Calculate a random price between start and end price
        // For better strategy, we could implement Dutch auction logic here
        const startPriceBN = BigInt(startPrice);
        const endPriceBN = BigInt(endPrice);

        // Generate random factor between 0.3 and 0.7 (30% to 70% of the range)
        const randomFactor = Math.random() * 0.4 + 0.3;
        const range = startPriceBN - endPriceBN;
        const discount = BigInt(Math.floor(Number(range) * randomFactor));

        const acceptedPrice = startPriceBN - discount;

        logger.info(
            `Price calculation - Start: ${startPrice}, End: ${endPrice}, Accepted: ${acceptedPrice.toString()}`
        );

        return acceptedPrice.toString();
    }

    /**
     * Generate Authorization header for RazorpayX API calls
     * Format: Basic base64(key_id:key_secret)
     * @returns {string} Authorization header value
     */
    getRazorpayXAuthHeader() {
        const keyId = process.env.RAZORPAYX_KEY_ID;
        const keySecret = process.env.RAZORPAYX_KEY_SECRET;

        // Create base64 encoded string of key_id:key_secret
        const credentials = `${keyId}:${keySecret}`;
        const base64Credentials = Buffer.from(credentials).toString("base64");

        return `Basic ${base64Credentials}`;
    }

    async acceptOrder(orderId, acceptedPrice) {
        try {
            logger.info(
                `Sending API request to accept order ${orderId} at price ${acceptedPrice}`
            );

            const backendUrl = process.env.BACKEND_URL;
            const apiEndpoint = `${backendUrl}/api/orders/${orderId}/accept`;

            const requestPayload = {
                acceptedPrice: acceptedPrice,
                resolverAddress: this.wallet.address,
            };

            logger.info(`Making request to: ${apiEndpoint}`);
            logger.info(`Request payload:`, requestPayload);

            // Make API call to backend
            const response = await axios.post(apiEndpoint, requestPayload, {
                headers: {
                    "Content-Type": "application/json",
                },
                timeout: 30000, // 30 second timeout
            });

            if (response.status === 200 && response.data.success) {
                const { transactionHash, blockNumber, gasUsed } =
                    response.data.data;
                logger.info(
                    `✅ Order ${orderId} accepted successfully via API!`
                );
                logger.info(`Transaction Hash: ${transactionHash}`);
                logger.info(`Block Number: ${blockNumber}`);
                logger.info(`Gas Used: ${gasUsed}`);
                return true;
            } else {
                logger.error(
                    `❌ API request failed for order ${orderId}:`,
                    response.data
                );
                return false;
            }
        } catch (error) {
            logger.error(
                `Failed to accept order ${orderId} via API:`,
                error.message
            );

            // Parse API error responses
            if (error.response) {
                const { status, data } = error.response;
                logger.error(`API Error ${status}:`, data);

                // Log specific error messages
                if (status === 409) {
                    logger.warn(
                        `Order ${orderId} was already accepted by another resolver`
                    );
                } else if (status === 400) {
                    logger.warn(
                        `Invalid price or parameters for order ${orderId}`
                    );
                } else if (status === 403) {
                    logger.error(
                        `Resolver ${this.wallet.address} is not registered as a resolver`
                    );
                } else if (status === 404) {
                    logger.warn(`Order ${orderId} does not exist`);
                }
            } else if (error.code === "ECONNREFUSED") {
                logger.error(
                    "Cannot connect to backend server. Is it running?"
                );
            } else if (error.code === "ETIMEDOUT") {
                logger.error("Request to backend server timed out");
            }

            return false;
        }
    }

    async handleOrderCreated(orderId, maker, amount, event) {
        try {
            const startTime = Date.now();
            logger.info(
                `🚨 New order detected! ID: ${orderId}, Maker: ${maker}, Amount: ${amount}`
            );

            // Get order details
            const order = await this.contract.getOrder(orderId);

            logger.info(`Order details:`, {
                maker: order.maker,
                startPrice: order.startPrice.toString(),
                endPrice: order.endPrice.toString(),
                token: order.token,
                amount: order.amount.toString(),
            });

            // Check if order is still valid and not accepted
            if (order.accepted) {
                logger.warn(`Order ${orderId} is already accepted`);
                return;
            }

            if (order.fullfilled) {
                logger.warn(`Order ${orderId} is already fulfilled`);
                return;
            }

            // Calculate accepted price
            const acceptedPrice = this.calculateAcceptedPrice(
                order.startPrice.toString(),
                order.endPrice.toString()
            );

            // Accept the order
            const success = await this.acceptOrder(orderId, acceptedPrice);

            const processingTime = Date.now() - startTime;
            logger.info(`Order processing completed in ${processingTime}ms`);

            if (success) {
                logger.info(
                    `🎉 Successfully accepted order ${orderId} in ${processingTime}ms`
                );
            }
        } catch (error) {
            logger.error(`Error handling OrderCreated event:`, error);
        }
    }

    async startListening() {
        try {
            if (this.isListening) {
                logger.warn("Bot is already listening for events");
                return;
            }

            logger.info("🎧 Starting to listen for OrderCreated events...");

            // Listen for OrderCreated events
            this.contract.on(
                "OrderCreated",
                async (orderId, maker, amount, event) => {
                    await this.handleOrderCreated(
                        orderId,
                        maker,
                        amount,
                        event
                    );
                }
            );

            // Listen for other relevant events for monitoring
            this.contract.on(
                "OrderAccepted",
                (orderId, taker, acceptedPrice, event) => {
                    logger.info(
                        `📋 Order ${orderId} accepted by ${taker} at price ${acceptedPrice}`
                    );
                }
            );

            this.isListening = true;
            logger.info("✅ Bot is now actively listening for events");
        } catch (error) {
            logger.error("Failed to start listening:", error);
            throw error;
        }
    }

    async stopListening() {
        try {
            if (!this.isListening) {
                logger.warn("Bot is not currently listening");
                return;
            }

            logger.info("🛑 Stopping event listener...");

            // Remove all listeners
            this.contract.removeAllListeners();
            this.isListening = false;

            logger.info("✅ Event listener stopped");
        } catch (error) {
            logger.error("Error stopping listener:", error);
        }
    }

    async start() {
        try {
            await this.initialize();
            await this.startListening();

            logger.info("🚀 Resolver Bot is now running 24x7!");
            logger.info("Press Ctrl+C to stop the bot");

            // Handle graceful shutdown
            process.on("SIGINT", async () => {
                logger.info("\n📴 Received shutdown signal...");
                await this.stopListening();
                process.exit(0);
            });

            process.on("SIGTERM", async () => {
                logger.info("\n📴 Received termination signal...");
                await this.stopListening();
                process.exit(0);
            });

            // Keep the process alive
            process.on("uncaughtException", (error) => {
                logger.error("Uncaught Exception:", error);
                process.exit(1);
            });

            process.on("unhandledRejection", (reason, promise) => {
                logger.error(
                    "Unhandled Rejection at:",
                    promise,
                    "reason:",
                    reason
                );
            });
        } catch (error) {
            logger.error("Failed to start Resolver Bot:", error);
            process.exit(1);
        }
    }
}

// Create and start the bot
const resolverBot = new ResolverBot();
resolverBot.start();

module.exports = ResolverBot;
