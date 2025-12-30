const mongoose = require('mongoose');

const requestSchema = new mongoose.Schema({
    requester: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Requester is required']
    },
    donor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Donor',
        required: [true, 'Donor is required']
    },
    message: {
        type: String,
        required: [true, 'Message is required'],
        trim: true,
        minlength: [10, 'Message must be at least 10 characters'],
        maxlength: [1000, 'Message cannot exceed 1000 characters']
    },
    status: {
        type: String,
        enum: ['pending', 'accepted', 'rejected', 'completed', 'cancelled'],
        default: 'pending'
    },
    urgency: {
        type: String,
        enum: ['low', 'medium', 'high', 'critical'],
        default: 'medium'
    },
    donorResponse: {
        message: String,
        respondedAt: Date
    },
    contactRevealed: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true
});

requestSchema.index({ requester: 1, createdAt: -1 });
requestSchema.index({ donor: 1, status: 1 });

module.exports = mongoose.model('Request', requestSchema);