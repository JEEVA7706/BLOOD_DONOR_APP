const express = require('express');
const Request = require('../models/Request');
const Donor = require('../models/Donor');
const auth = require('../middleware/auth');
const router = express.Router();

// Create blood request
router.post('/', auth, async (req, res) => {
    try {
        const { donorId, message, urgency } = req.body;

        if (!donorId || !message) {
            return res.status(400).json({
                success: false,
                message: 'Donor ID and message are required'
            });
        }

        const donor = await Donor.findById(donorId);
        if (!donor) {
            return res.status(404).json({
                success: false,
                message: 'Donor not found'
            });
        }

        if (!donor.isAvailable) {
            return res.status(400).json({
                success: false,
                message: 'Donor is not currently available for donations'
            });
        }

        const existingRequest = await Request.findOne({
            requester: req.user._id,
            donor: donorId,
            status: 'pending'
        });

        if (existingRequest) {
            return res.status(400).json({
                success: false,
                message: 'You already have a pending request with this donor'
            });
        }

        const request = await Request.create({
            requester: req.user._id,
            donor: donorId,
            message,
            urgency: urgency || 'medium'
        });

        await request.populate('donor', 'name bloodGroup location phone email');
        await request.populate('requester', 'name email phone');

        res.status(201).json({
            success: true,
            message: 'Blood request sent successfully',
            request
        });
    } catch (error) {
        console.error('Create request error:', error);
        
        if (error.name === 'CastError') {
            return res.status(400).json({
                success: false,
                message: 'Invalid donor ID'
            });
        }
        
        res.status(500).json({
            success: false,
            message: 'Server error creating blood request'
        });
    }
});

// Get my requests (for requester)
router.get('/my-requests', auth, async (req, res) => {
    try {
        const requests = await Request.find({ requester: req.user._id })
            .populate('donor', 'name bloodGroup location phone email')
            .populate('requester', 'name email phone')
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            requests: requests || []
        });
    } catch (error) {
        console.error('Get my requests error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching requests'
        });
    }
});

// Get requests for donor (requests made to me)
router.get('/donor-requests', auth, async (req, res) => {
    try {
        const donor = await Donor.findOne({ user: req.user._id });
        
        if (!donor) {
            return res.status(404).json({
                success: false,
                message: 'You are not registered as a donor'
            });
        }

        const requests = await Request.find({ donor: donor._id })
            .populate('requester', 'name email phone location')
            .populate('donor', 'name bloodGroup')
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            requests: requests || []
        });
    } catch (error) {
        console.error('Get donor requests error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching donor requests'
        });
    }
});

// Update request status (accept/reject by donor)
router.put('/:id/status', auth, async (req, res) => {
    try {
        const { status, responseMessage } = req.body;
        const requestId = req.params.id;

        if (!['accepted', 'rejected', 'completed', 'cancelled'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid status'
            });
        }

        const request = await Request.findById(requestId)
            .populate('donor')
            .populate('requester', 'name email phone');

        if (!request) {
            return res.status(404).json({
                success: false,
                message: 'Request not found'
            });
        }

        // Check if current user is the donor
        const donor = await Donor.findOne({ user: req.user._id });
        if (!donor || request.donor._id.toString() !== donor._id.toString()) {
            return res.status(403).json({
                success: false,
                message: 'You are not authorized to update this request'
            });
        }

        request.status = status;
        request.donorResponse = {
            message: responseMessage || '',
            respondedAt: new Date()
        };

        // If donor accepts, reveal contact information
        if (status === 'accepted') {
            request.contactRevealed = true;
        }

        await request.save();

        // Get donor contact info only if accepted
        let donorContact = null;
        if (status === 'accepted') {
            donorContact = {
                phone: request.donor.phone,
                email: request.donor.email
            };
        }

        res.json({
            success: true,
            message: `Request ${status} successfully`,
            request: {
                ...request.toObject(),
                donorContact
            }
        });
    } catch (error) {
        console.error('Update request status error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error updating request status'
        });
    }
});

// Get request details with contact info (only if accepted)
router.get('/:id', auth, async (req, res) => {
    try {
        const request = await Request.findById(req.params.id)
            .populate('donor', 'name bloodGroup location phone email')
            .populate('requester', 'name email phone location');

        if (!request) {
            return res.status(404).json({
                success: false,
                message: 'Request not found'
            });
        }

        // Check if user is either requester or donor
        const donor = await Donor.findOne({ user: req.user._id });
        const isRequester = request.requester._id.toString() === req.user._id.toString();
        const isDonor = donor && request.donor._id.toString() === donor._id.toString();

        if (!isRequester && !isDonor) {
            return res.status(403).json({
                success: false,
                message: 'You are not authorized to view this request'
            });
        }

        // Prepare response data
        let responseData = {
            ...request.toObject()
        };

        // Hide donor contact info unless request is accepted
        if (request.status !== 'accepted') {
            responseData.donor.phone = 'Contact hidden';
            responseData.donor.email = 'Contact hidden';
        }

        // For donor, also include requester info
        if (isDonor && request.status === 'accepted') {
            responseData.requesterContact = {
                phone: request.requester.phone,
                email: request.requester.email,
                location: request.requester.location
            };
        }

        res.json({
            success: true,
            request: responseData
        });
    } catch (error) {
        console.error('Get request error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching request'
        });
    }
});

module.exports = router;