const mongoose = require('mongoose');

const donorSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'User reference is required'],
        unique: true
    },
    name: {
        type: String,
        required: [true, 'Donor name is required'],
        trim: true
    },
    age: {
        type: Number,
        required: [true, 'Age is required'],
        min: [18, 'Donor must be at least 18 years old'],
        max: [65, 'Donor cannot be older than 65 years']
    },
    bloodGroup: {
        type: String,
        required: [true, 'Blood group is required'],
        enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
    },
    phone: {
        type: String,
        required: [true, 'Phone number is required']
    },
    email: {
        type: String,
        required: [true, 'Email is required'],
        validate: {
            validator: function(email) {
                return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
            },
            message: 'Please provide a valid email'
        }
    },
    location: {
        type: String,
        required: [true, 'Location is required']
    },
    isAvailable: {
        type: Boolean,
        default: true
    },
    lastDonationDate: {
        type: Date
    },
    totalDonations: {
        type: Number,
        default: 0
    },
    healthInfo: {
        weight: {
            type: Number,
            min: [40, 'Weight must be at least 40kg to donate blood']
        },
        hasDiseases: {
            type: Boolean,
            default: false
        },
        diseaseDetails: String
    }
}, {
    timestamps: true
});

donorSchema.index({ location: 'text', bloodGroup: 1 });
donorSchema.index({ isAvailable: 1 });

donorSchema.virtual('canDonateAgain').get(function() {
    if (!this.lastDonationDate) return true;
    const daysSinceLastDonation = Math.floor(
        (Date.now() - this.lastDonationDate.getTime()) / (1000 * 60 * 60 * 24)
    );
    return daysSinceLastDonation >= 56;
});

donorSchema.methods.isEligible = function() {
    return this.isAvailable && 
           this.age >= 18 && 
           this.age <= 65 &&
           (!this.healthInfo?.weight || this.healthInfo.weight >= 40) &&
           !this.healthInfo?.hasDiseases &&
           this.canDonateAgain;
};

donorSchema.set('toJSON', { virtuals: true });
donorSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Donor', donorSchema);