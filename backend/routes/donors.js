const express = require('express');
const Donor = require('../models/Donor');
const auth = require('../middleware/auth');
const router = express.Router();

// Get all donors (public)
router.get('/', async (req, res) => {
    try {
        const { location, bloodGroup, search, available } = req.query;
        
        console.log('🔍 Search query received:', { 
            location: location || 'not specified', 
            bloodGroup: bloodGroup || 'not specified',
            search: search || 'not specified',
            available: available || 'not specified'
        });
        
        let filter = {};
        
        // Location filter (case-insensitive partial match)
        if (location && location.trim() !== '') {
            filter.location = { $regex: location.trim(), $options: 'i' };
            console.log('📍 Applied location filter:', filter.location);
        }
        
        // Blood group filter (exact match)
        if (bloodGroup && bloodGroup.trim() !== '') {
            filter.bloodGroup = bloodGroup.trim();
            console.log('🩸 Applied blood group filter:', filter.bloodGroup);
        }
        
        // General search (name or location)
        if (search && search.trim() !== '') {
            filter.$or = [
                { name: { $regex: search.trim(), $options: 'i' } },
                { location: { $regex: search.trim(), $options: 'i' } }
            ];
            console.log('🔎 Applied search filter:', filter.$or);
        }
        
        // Availability filter
        if (available !== undefined) {
            filter.isAvailable = available === 'true';
            console.log('✅ Applied availability filter:', filter.isAvailable);
        }

        console.log('🎯 Final MongoDB filter:', JSON.stringify(filter));

        const donors = await Donor.find(filter)
            .populate('user', 'name email phone location _id')
            .sort({ createdAt: -1 });

        console.log(`📊 Found ${donors.length} donors`);
        
        // Log each donor for debugging
        if (donors.length > 0) {
            console.log('👥 Donors found:');
            donors.forEach(donor => {
                console.log(`   - ${donor.name} | ${donor.bloodGroup} | ${donor.location} | Available: ${donor.isAvailable}`);
            });
        } else {
            console.log('❌ No donors found with current filters');
        }

        res.json({
            success: true,
            count: donors.length,
            donors: donors || []
        });
    } catch (error) {
        console.error('❌ Get donors error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching donors'
        });
    }
});
// Register as donor
router.post('/', auth, async (req, res) => {
    try {
        const { name, age, bloodGroup, phone, email, location, healthInfo } = req.body;

        if (!name || !age || !bloodGroup || !phone || !email || !location) {
            return res.status(400).json({
                success: false,
                message: 'Please provide all required fields'
            });
        }

        const existingDonor = await Donor.findOne({ user: req.user._id });
        if (existingDonor) {
            return res.status(400).json({
                success: false,
                message: 'You are already registered as a donor'
            });
        }

        const donor = await Donor.create({
            user: req.user._id,
            name,
            age,
            bloodGroup,
            phone,
            email,
            location,
            healthInfo
        });

        await donor.populate('user', 'name email phone location _id');

        res.status(201).json({
            success: true,
            message: 'Successfully registered as blood donor',
            donor
        });
    } catch (error) {
        console.error('Register donor error:', error);
        
        if (error.name === 'ValidationError') {
            const errors = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors
            });
        }
        
        res.status(500).json({
            success: false,
            message: 'Server error during donor registration'
        });
    }
});

// Get my donor profile
router.get('/my-profile', auth, async (req, res) => {
    try {
        const donor = await Donor.findOne({ user: req.user._id })
            .populate('user', 'name email phone location _id');
        
        if (!donor) {
            return res.status(404).json({
                success: false,
                message: 'You are not registered as a donor'
            });
        }

        res.json({
            success: true,
            donor
        });
    } catch (error) {
        console.error('Get donor profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching donor profile'
        });
    }
});

// Get specific donor
router.get('/:id', auth, async (req, res) => {
    try {
        const donor = await Donor.findById(req.params.id)
            .populate('user', 'name email phone location _id');
        
        if (!donor) {
            return res.status(404).json({
                success: false,
                message: 'Donor not found'
            });
        }

        res.json({
            success: true,
            donor
        });
    } catch (error) {
        console.error('Get donor error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching donor'
        });
    }
});

// Add this route to donors.js (before module.exports)
router.get('/:id/contact', auth, async (req, res) => {
    try {
        const donorId = req.params.id;
        
        // Check if there's an accepted request from this user to this donor
        const acceptedRequest = await Request.findOne({
            donor: donorId,
            requester: req.user._id,
            status: 'accepted'
        });

        if (!acceptedRequest) {
            return res.status(403).json({
                success: false,
                message: 'You need an accepted request to view donor contact information'
            });
        }

        const donor = await Donor.findById(donorId)
            .populate('user', 'name email phone location');

        if (!donor) {
            return res.status(404).json({
                success: false,
                message: 'Donor not found'
            });
        }

        res.json({
            success: true,
            contact: {
                phone: donor.phone,
                email: donor.email,
                name: donor.name,
                location: donor.location
            }
        });
    } catch (error) {
        console.error('Get donor contact error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching donor contact'
        });
    }
});
module.exports = router;