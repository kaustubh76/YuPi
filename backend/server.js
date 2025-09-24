const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
require("dotenv").config();

const app = express();

// Security middleware
app.use(helmet());
app.use(
    cors({
        origin: process.env.FRONTEND_URL || "http://localhost:3000",
        credentials: true,
    })
);

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
});
app.use(limiter);

// Body parsing middleware
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// MongoDB connection
const connectDB = async () => {
    try {
        const conn = await mongoose.connect(
            process.env.MONGODB_URI ||
                "mongodb://localhost:27017/orderprotocol",
            {
                useNewUrlParser: true,
                useUnifiedTopology: true,
            }
        );
        console.log(`MongoDB Connected: ${conn.connection.host}`);
    } catch (error) {
        console.error("Database connection error:", error);
        process.exit(1);
    }
};

// Connect to database
connectDB();

// Import services
const YellowNodeService = require('./services/YellowNodeService');

// Initialize Yellow Node Service
const yellowNodeService = new YellowNodeService({
    clearnodeUrl: process.env.YELLOW_CLEARNODE_URL,
    backendPrivateKey: process.env.BACKEND_SIGNER_PRIVATE_KEY,
    participantAddress: process.env.PARTICIPANT_ADDRESS,
    applicationAddress: process.env.APPLICATION_ADDRESS
});

// Make Yellow Node service available to routes
app.set('yellowNodeService', yellowNodeService);

// Import routes
const orderRoutes = require("./routes/orders");
const yellowRoutes = require("./routes/yellow");
const yellowNodeRoutes = require("./routes/yellowNode");

// Use routes
app.use("/api/orders", orderRoutes);
app.use("/api/yellow", yellowRoutes);
app.use("/api/yellow-node", yellowNodeRoutes);

// Health check endpoint
app.get("/health", (req, res) => {
    res.status(200).json({ status: "OK", timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({
        error: "Something went wrong!",
        message:
            process.env.NODE_ENV === "development"
                ? err.message
                : "Internal server error",
    });
});

// 404 handler
app.use("*", (req, res) => {
    res.status(404).json({ error: "Route not found" });
});

const PORT = process.env.PORT || 5001;

// Initialize Yellow Node Service
const initializeYellowNode = async () => {
    try {
        console.log('🟡 Initializing Yellow Node Service...');
        await yellowNodeService.initialize();
        console.log('✅ Yellow Node Service initialized successfully');
    } catch (error) {
        console.error('❌ Yellow Node Service initialization failed:', error);
        // Don't exit the process - continue without Yellow Network
        console.warn('⚠️ Server continuing without Yellow Network functionality');
    }
};

app.listen(PORT, async () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || "development"}`);
    
    // Initialize Yellow Node Service after server starts
    await initializeYellowNode();
});

module.exports = app;
