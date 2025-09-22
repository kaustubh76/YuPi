const express = require("express");
const router = express.Router();
const Order = require("../models/Order");

// Validation middleware
const validateWalletAddress = (req, res, next) => {
    const walletAddress =
        req.body?.walletAddress ||
        req.params?.address ||
        req.params?.walletAddress;
    if (!walletAddress || !/^0x[a-fA-F0-9]{40}$/.test(walletAddress)) {
        return res.status(400).json({
            error: "Invalid wallet address format",
            message: "Wallet address must be a valid Ethereum address (0x...)",
        });
    }
    next();
};

const validateOrderData = (req, res, next) => {
    const {
        orderId,
        amount,
        tokenAddress,
        startPrice,
        endPrice,
        recipientUpiAddress,
        transactionHash,
        blockNumber,
    } = req.body;

    const errors = [];

    if (!orderId || typeof orderId !== "string") {
        errors.push("orderId is required and must be a string");
    }

    if (!amount || typeof amount !== "string") {
        errors.push("amount is required and must be a string");
    }

    if (!tokenAddress || !/^0x[a-fA-F0-9]{40}$/.test(tokenAddress)) {
        errors.push("tokenAddress must be a valid Ethereum address");
    }

    if (!startPrice || typeof startPrice !== "string") {
        errors.push("startPrice is required and must be a string");
    }

    if (!endPrice || typeof endPrice !== "string") {
        errors.push("endPrice is required and must be a string");
    }

    if (
        !recipientUpiAddress ||
        typeof recipientUpiAddress !== "string" ||
        recipientUpiAddress.trim().length === 0
    ) {
        errors.push(
            "recipientUpiAddress is required and must be a non-empty string"
        );
    }

    if (!transactionHash || !/^0x[a-fA-F0-9]{64}$/.test(transactionHash)) {
        errors.push("transactionHash must be a valid transaction hash");
    }

    if (!blockNumber || typeof blockNumber !== "number" || blockNumber < 0) {
        errors.push("blockNumber is required and must be a positive number");
    }

    if (errors.length > 0) {
        return res.status(400).json({
            error: "Validation failed",
            messages: errors,
        });
    }

    next();
};

// POST /api/orders - Create a new order record
router.post("/", validateWalletAddress, validateOrderData, async (req, res) => {
    try {
        const {
            orderId,
            walletAddress,
            amount,
            tokenAddress,
            startPrice,
            endPrice,
            recipientUpiAddress,
            transactionHash,
            blockNumber,
        } = req.body;

        // Check if order already exists
        const existingOrder = await Order.findByOrderId(orderId);
        if (existingOrder) {
            return res.status(409).json({
                error: "Order already exists",
                message: `Order with ID ${orderId} already exists in database`,
            });
        }

        // Check if transaction hash already exists
        const existingTx = await Order.findOne({ transactionHash });
        if (existingTx) {
            return res.status(409).json({
                error: "Transaction already recorded",
                message: `Order with transaction hash ${transactionHash} already exists`,
            });
        }

        // Create new order
        const newOrder = new Order({
            orderId,
            walletAddress: walletAddress.toLowerCase(),
            amount,
            tokenAddress: tokenAddress.toLowerCase(),
            startPrice,
            endPrice,
            recipientUpiAddress: recipientUpiAddress.trim(),
            transactionHash,
            blockNumber,
        });

        await newOrder.save();

        res.status(201).json({
            success: true,
            message: "Order created successfully",
            data: newOrder.toFormattedJSON(),
        });
    } catch (error) {
        console.error("Error creating order:", error);

        if (error.code === 11000) {
            // Duplicate key error
            const field = Object.keys(error.keyPattern)[0];
            return res.status(409).json({
                error: "Duplicate entry",
                message: `An order with this ${field} already exists`,
            });
        }

        res.status(500).json({
            error: "Failed to create order",
            message: "An internal server error occurred",
        });
    }
});

// GET /api/orders/wallet/:address - Get all orders for a wallet address
router.get("/wallet/:address", validateWalletAddress, async (req, res) => {
    try {
        const { address } = req.params;
        const { status, limit = 50, skip = 0 } = req.query;

        const options = {
            limit: Math.min(parseInt(limit), 100), // Max 100 orders per request
            skip: parseInt(skip) || 0,
        };

        if (
            status &&
            ["created", "accepted", "fulfilled", "failed"].includes(status)
        ) {
            options.status = status;
        }

        const orders = await Order.findByWallet(address, options);
        const totalOrders = await Order.countDocuments({
            walletAddress: address.toLowerCase(),
            ...(options.status && { status: options.status }),
        });

        res.json({
            success: true,
            data: {
                orders: orders.map((order) => order.toFormattedJSON()),
                pagination: {
                    total: totalOrders,
                    limit: options.limit,
                    skip: options.skip,
                    hasMore: totalOrders > options.skip + options.limit,
                },
            },
        });
    } catch (error) {
        console.error("Error fetching orders:", error);
        res.status(500).json({
            error: "Failed to fetch orders",
            message: "An internal server error occurred",
        });
    }
});

// GET /api/orders/:orderId - Get a specific order by orderId
router.get("/:orderId", async (req, res) => {
    try {
        const { orderId } = req.params;

        if (!orderId) {
            return res.status(400).json({
                error: "Order ID is required",
            });
        }

        const order = await Order.findByOrderId(orderId);

        if (!order) {
            return res.status(404).json({
                error: "Order not found",
                message: `No order found with ID ${orderId}`,
            });
        }

        res.json({
            success: true,
            data: order.toFormattedJSON(),
        });
    } catch (error) {
        console.error("Error fetching order:", error);
        res.status(500).json({
            error: "Failed to fetch order",
            message: "An internal server error occurred",
        });
    }
});

// PUT /api/orders/:orderId/status - Update order status
router.put("/:orderId/status", async (req, res) => {
    try {
        const { orderId } = req.params;
        const { status } = req.body;

        if (!["created", "accepted", "fulfilled", "failed"].includes(status)) {
            return res.status(400).json({
                error: "Invalid status",
                message:
                    "Status must be one of: created, accepted, fulfilled, failed",
            });
        }

        const order = await Order.findByOrderId(orderId);

        if (!order) {
            return res.status(404).json({
                error: "Order not found",
                message: `No order found with ID ${orderId}`,
            });
        }

        order.status = status;
        await order.save();

        res.json({
            success: true,
            message: "Order status updated successfully",
            data: order.toFormattedJSON(),
        });
    } catch (error) {
        console.error("Error updating order status:", error);
        res.status(500).json({
            error: "Failed to update order status",
            message: "An internal server error occurred",
        });
    }
});

// GET /api/orders/stats/:address - Get order statistics for a wallet
router.get("/stats/:address", validateWalletAddress, async (req, res) => {
    try {
        const { address } = req.params;

        const stats = await Order.aggregate([
            { $match: { walletAddress: address.toLowerCase() } },
            {
                $group: {
                    _id: "$status",
                    count: { $sum: 1 },
                },
            },
        ]);

        const totalOrders = await Order.countDocuments({
            walletAddress: address.toLowerCase(),
        });

        const formattedStats = {
            total: totalOrders,
            created: 0,
            accepted: 0,
            fulfilled: 0,
            failed: 0,
        };

        stats.forEach((stat) => {
            formattedStats[stat._id] = stat.count;
        });

        res.json({
            success: true,
            data: formattedStats,
        });
    } catch (error) {
        console.error("Error fetching order stats:", error);
        res.status(500).json({
            error: "Failed to fetch order statistics",
            message: "An internal server error occurred",
        });
    }
});

module.exports = router;
