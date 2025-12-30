const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

// Import routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const donorRoutes = require('./routes/donors');
const requestRoutes = require('./routes/requests');

const app = express();

// CORS Middleware
app.use(cors({
    origin: [
        "http://localhost:3000", 
        "http://127.0.0.1:3000", 
        "http://localhost:5500", 
        "http://127.0.0.1:5500",
        "http://localhost:8080",
        "http://127.0.0.1:8080"
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

app.use(express.json());

// Connect to MongoDB
const { connectDatabase } = require('./config/database');
connectDatabase();

// Use routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/donors', donorRoutes);
app.use('/api/requests', requestRoutes);

// Health check
app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        message: '🚀 LifeSaver API is running!',
        timestamp: new Date().toISOString(),
        database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
        environment: process.env.NODE_ENV || 'development'
    });
});

// Create sample data endpoint
app.post('/api/sample-data', async (req, res) => {
    try {
        const { initializeSampleData } = require('./config/database');
        await initializeSampleData();
        res.json({ 
            success: true, 
            message: 'Sample data created successfully' 
        });
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            message: error.message 
        });
    }
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('🚨 Error:', err.stack);
    res.status(500).json({
        success: false,
        message: 'Something went wrong!',
        error: process.env.NODE_ENV === 'development' ? err.message : {}
    });
});

// 404 handler
app.use('*', (req, res) => {
    res.status(404).json({
        success: false,
        message: 'API endpoint not found'
    });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`🎯 Server running on port ${PORT}`);
    console.log(`🏥 Health check: http://localhost:${PORT}/api/health`);
    console.log(`🔐 Auth: http://localhost:${PORT}/api/auth`);
    console.log(`🩸 Donors: http://localhost:${PORT}/api/donors`);
    console.log(`💉 Create sample data: POST http://localhost:${PORT}/api/sample-data`);
});