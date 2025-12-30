const mongoose = require('mongoose');

const connectDatabase = async () => {
    try {
        if (!process.env.MONGODB_URI) {
            throw new Error('MONGODB_URI is not defined in environment variables');
        }

        const conn = await mongoose.connect(process.env.MONGODB_URI, {
            useNewUrlParser: true,
            useUnifiedTopology: true,
            serverSelectionTimeoutMS: 5000,
            socketTimeoutMS: 45000,
        });

        console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
        console.log(`📊 Database Name: ${conn.connection.name}`);
        
        const connectionInfo = {
            host: conn.connection.host,
            port: conn.connection.port,
            name: conn.connection.name,
            readyState: getConnectionState(conn.connection.readyState),
            models: Object.keys(mongoose.models).length
        };
        
        console.log('📈 Connection Details:', connectionInfo);
        
    } catch (error) {
        console.error('❌ Database connection failed:', error.message);
        console.error('💡 Connection details:');
        console.error('   - MONGODB_URI:', process.env.MONGODB_URI ? 'Set' : 'Not set');
        console.error('   - NODE_ENV:', process.env.NODE_ENV);
        
        if (error.name === 'MongoParseError') {
            console.error('🔧 Fix: Check your MONGODB_URI format in .env file');
        } else if (error.name === 'MongoNetworkError') {
            console.error('🔧 Fix: Check if MongoDB is running and accessible');
        }
        
        process.exit(1);
    }
};

function getConnectionState(readyState) {
    const states = {
        0: 'disconnected',
        1: 'connected',
        2: 'connecting',
        3: 'disconnecting'
    };
    return states[readyState] || 'unknown';
}

const initializeSampleData = async () => {
    try {
        const User = require('../models/User');
        const Donor = require('../models/Donor');
        const Request = require('../models/Request');
        
        const userCount = await User.countDocuments();
        const donorCount = await Donor.countDocuments();

        if (userCount > 0 || donorCount > 0) {
            console.log(`📊 Database already has ${userCount} users and ${donorCount} donors`);
            return;
        }

        console.log('📥 Initializing sample data for development...');
        
        const sampleUsers = [
            {
                username: 'john_doe',
                email: 'john.doe@example.com',
                password: 'password123',
                name: 'John Doe',
                phone: '+1234567890',
                location: 'New York, USA'
            },
            {
                username: 'jane_smith',
                email: 'jane.smith@example.com',
                password: 'password123',
                name: 'Jane Smith',
                phone: '+1234567891',
                location: 'Los Angeles, USA'
            },
            {
                username: 'mike_wilson',
                email: 'mike.wilson@example.com',
                password: 'password123',
                name: 'Mike Wilson',
                phone: '+1234567892',
                location: 'Chicago, USA'
            }
        ];

        const createdUsers = await User.insertMany(sampleUsers);
        console.log(`✅ Created ${createdUsers.length} sample users`);

        const sampleDonors = [
            {
                user: createdUsers[0]._id,
                name: 'John Doe',
                age: 28,
                bloodGroup: 'O+',
                phone: '+1234567890',
                email: 'john.doe@example.com',
                location: 'New York, USA',
                isAvailable: true,
                totalDonations: 3,
                lastDonationDate: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000),
                healthInfo: {
                    weight: 75,
                    hasDiseases: false
                }
            },
            {
                user: createdUsers[1]._id,
                name: 'Jane Smith',
                age: 32,
                bloodGroup: 'A+',
                phone: '+1234567891',
                email: 'jane.smith@example.com',
                location: 'Los Angeles, USA',
                isAvailable: true,
                totalDonations: 5,
                lastDonationDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
                healthInfo: {
                    weight: 65,
                    hasDiseases: false
                }
            },
            {
                user: createdUsers[2]._id,
                name: 'Mike Wilson',
                age: 45,
                bloodGroup: 'B-',
                phone: '+1234567892',
                email: 'mike.wilson@example.com',
                location: 'Chicago, USA',
                isAvailable: false,
                totalDonations: 2,
                lastDonationDate: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
                healthInfo: {
                    weight: 80,
                    hasDiseases: false
                }
            }
        ];

        const createdDonors = await Donor.insertMany(sampleDonors);
        console.log(`✅ Created ${createdDonors.length} sample donors`);

        console.log('🎉 Sample data initialization completed!');
        console.log('👤 Sample login credentials:');
        console.log('   Username: john_doe / Password: password123');
        console.log('   Username: jane_smith / Password: password123');
        console.log('   Username: mike_wilson / Password: password123');
        
    } catch (error) {
        console.error('❌ Error initializing sample data:', error);
    }
};

mongoose.connection.on('connected', () => {
    console.log('🔗 Mongoose connected to MongoDB');
    initializeSampleData();
});

mongoose.connection.on('error', (err) => {
    console.error('❌ Mongoose connection error:', err);
});

mongoose.connection.on('disconnected', () => {
    console.log('⚠️ Mongoose disconnected from MongoDB');
});

process.on('SIGINT', async () => {
    try {
        await mongoose.connection.close();
        console.log('👋 MongoDB connection closed through app termination');
        process.exit(0);
    } catch (error) {
        console.error('❌ Error closing MongoDB connection:', error);
        process.exit(1);
    }
});

mongoose.set('strictQuery', true);
mongoose.set('debug', process.env.NODE_ENV === 'development');

module.exports = {
    connectDatabase,
    initializeSampleData
};