const API_BASE = 'http://localhost:5000/api';

let currentUser = null;
let currentDonorId = null;

console.log('🚀 LifeSaver App Loaded - Version 2.0 with Privacy Features');


// ===== ADD THIS FUNCTION HERE =====
// Add this function to check what blood groups exist in database
async function checkAvailableBloodGroups() {
    console.log('🩸 Checking available blood groups in database...');
    
    try {
        const response = await fetch(`${API_BASE}/donors`);
        const data = await response.json();
        
        if (data.donors && data.donors.length > 0) {
            const bloodGroups = [...new Set(data.donors.map(donor => donor.bloodGroup))];
            console.log('✅ Available blood groups in database:', bloodGroups);
            
            // Count donors per blood group
            const bloodGroupCounts = {};
            data.donors.forEach(donor => {
                bloodGroupCounts[donor.bloodGroup] = (bloodGroupCounts[donor.bloodGroup] || 0) + 1;
            });
            
            console.log('📊 Donors per blood group:', bloodGroupCounts);
            return bloodGroups;
        } else {
            console.log('❌ No donors found in database');
            return [];
        }
    } catch (error) {
        console.error('❌ Error checking blood groups:', error);
        return [];
    }
}
// ===== END OF ADDED FUNCTION =====

document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM loaded, initializing app...');
    checkAuthentication();
    loadDonors();
    loadUserRequests();
    loadUserProfile();
    
    // ===== ADD THIS LINE HERE =====
    // Check available blood groups
    setTimeout(() => {
        checkAvailableBloodGroups();
    }, 1000);
    // ===== END OF ADDED LINE =====
});

async function testSearchFunctionality() {
    console.log('=== Testing Search Functionality ===');
    
    // Test 1: Get all donors
    console.log('Test 1: Fetching all donors...');
    const allResponse = await fetch(`${API_BASE}/donors`);
    const allData = await allResponse.json();
    console.log('All donors:', allData.donors);
    
    // Test 2: Get A+ donors only
    console.log('Test 2: Fetching A+ donors...');
    const aPlusResponse = await fetch(`${API_BASE}/donors?bloodGroup=A+`);
    const aPlusData = await aPlusResponse.json();
    console.log('A+ donors:', aPlusData.donors);
    
    // Test 3: Check if sample data exists
    if (allData.donors && allData.donors.length > 0) {
        console.log('Available blood groups:', [...new Set(allData.donors.map(d => d.bloodGroup))]);
    }
}
// ===== END OF DEBUG FUNCTION =====


document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM loaded, initializing app...');
    checkAuthentication();
    loadDonors();
    loadUserRequests();
    loadUserProfile();
});

function checkAuthentication() {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    
    if (!token || !user) {
        window.location.href = 'login.html';
        return;
    }
    
    try {
        currentUser = JSON.parse(user);
        document.getElementById('user-greeting').textContent = `Welcome, ${currentUser.name}`;
        console.log('User authenticated:', currentUser.name);
    } catch (error) {
        console.error('Error parsing user data:', error);
        logout();
    }
}

function switchTab(tabName) {
    console.log('Switching to tab:', tabName);
    const tabs = document.querySelectorAll('.tab-content');
    tabs.forEach(tab => {
        tab.classList.remove('active');
    });
    
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.classList.remove('active');
    });
    
    document.getElementById(`${tabName}-tab`).classList.add('active');
    
    const activeLink = document.querySelector(`[onclick="switchTab('${tabName}')"]`);
    if (activeLink) {
        activeLink.classList.add('active');
    }
    
    if (tabName === 'donors') {
        loadDonors();
    } else if (tabName === 'requests') {
        loadUserRequests();
    } else if (tabName === 'profile') {
        loadUserProfile();
    } else if (tabName === 'donor-requests') {
        loadDonorRequests();
    }
}

async function loadDonors() {
    const donorsList = document.getElementById('donors-list');
    
    donorsList.innerHTML = `
        <div class="loading-message">
            <i class="fas fa-spinner fa-spin"></i>
            <p>Loading available donors...</p>
        </div>
    `;
    
    try {
        // ===== ADD THIS LINE TO CALL THE TEST =====
        await testSearchFunctionality();
        // ===== END OF ADDED LINE =====
        
        const response = await fetch(`${API_BASE}/donors`);
        
        if (!response.ok) {
            throw new Error('Failed to fetch donors');
        }
        
        const data = await response.json();
        console.log('Donors loaded:', data.donors);
        
        if (data.donors && data.donors.length > 0) {
            displayDonors(data.donors);
        } else {
            donorsList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-users"></i>
                    <h3>No donors found</h3>
                    <p>There are currently no registered donors in the system.</p>
                    <button class="submit-btn" style="margin-top: 20px;" onclick="switchTab('register-donor')">
                        <i class="fas fa-user-plus"></i> Become the First Donor
                    </button>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error loading donors:', error);
        showNotification('Failed to load donors. Please try again.', true);
        
        donorsList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-triangle"></i>
                <h3>Error loading donors</h3>
                <p>Please check your connection and try again.</p>
                <button class="submit-btn" style="margin-top: 20px;" onclick="loadDonors()">
                    <i class="fas fa-redo"></i> Retry
                </button>
            </div>
        `;
    }
}

function displayDonors(donors) {
    const donorsList = document.getElementById('donors-list');
    console.log('Displaying donors with privacy features');
    
    donorsList.innerHTML = donors.map(donor => {
        const isEligible = donor.isAvailable && 
                          (!donor.lastDonationDate || 
                           (Date.now() - new Date(donor.lastDonationDate).getTime()) > 56 * 24 * 60 * 60 * 1000);
        
        // Check if current user is viewing their own profile
        const isOwnProfile = currentUser && donor.user && donor.user._id === currentUser.id;
        
        return `
            <div class="donor-card">
                <div class="donor-header">
                    <div class="donor-name">${donor.name}</div>
                    <div class="donor-blood">${donor.bloodGroup}</div>
                </div>
                <div class="donor-body">
                    <div class="donor-info">
                        <!-- Blood Group with highlight -->
                        <div class="donor-info-item blood-group-highlight">
                            <i class="fas fa-tint" style="color: #ff6b6b;"></i>
                            <span style="font-weight: bold; color: #333;">Blood Group: </span>
                            <span class="blood-type" style="font-weight: bold; color: #e74c3c;">${donor.bloodGroup}</span>
                        </div>
                        
                        <div class="donor-info-item">
                            <i class="fas fa-map-marker-alt"></i>
                            <span><strong>Location:</strong> ${donor.location}</span>
                        </div>
                        
                        <div class="donor-info-item">
                            <i class="fas fa-birthday-cake"></i>
                            <span><strong>Age:</strong> ${donor.age} years</span>
                        </div>
                        
                        <div class="donor-info-item">
                            <i class="fas fa-phone"></i>
                            <span class="${isOwnProfile ? '' : 'contact-hidden'}">
                                <strong>Phone:</strong> ${isOwnProfile ? donor.phone : '**** ******'}
                            </span>
                        </div>
                        
                        <div class="donor-info-item">
                            <i class="fas fa-envelope"></i>
                            <span class="${isOwnProfile ? '' : 'contact-hidden'}">
                                <strong>Email:</strong> ${isOwnProfile ? donor.email : '***@****.***'}
                            </span>
                        </div>
                        
                        <div class="donor-info-item">
                            <i class="fas fa-heart"></i>
                            <span><strong>Total Donations:</strong> ${donor.totalDonations || 0}</span>
                        </div>
                    </div>
                    
                    <div class="availability ${isEligible ? 'available' : 'not-available'}">
                        <i class="fas ${isEligible ? 'fa-check-circle' : 'fa-times-circle'}"></i>
                        <span>${isEligible ? 'Available to donate' : 'Currently unavailable'}</span>
                    </div>
                    
                    ${!isOwnProfile ? `
                        <button class="request-btn" onclick="openRequestModal('${donor._id}')" ${!isEligible ? 'disabled' : ''}>
                            <i class="fas fa-hand-holding-heart"></i>
                            ${isEligible ? 'Request Blood' : 'Not Available'}
                        </button>
                    ` : `
                        <button class="request-btn own-profile-btn" disabled>
                            <i class="fas fa-user"></i>
                            Your Profile
                        </button>
                    `}
                </div>
            </div>
        `;
    }).join('');
}
async function searchDonors() {
    const location = document.getElementById('search-location').value.trim();
    const bloodType = document.getElementById('search-blood-type').value;
    
    console.log('🔍 Frontend Search Started:', { 
        location: location || 'any location', 
        bloodType: bloodType || 'any blood type' 
    });
    
    const donorsList = document.getElementById('donors-list');
    donorsList.innerHTML = `
        <div class="loading-message">
            <i class="fas fa-spinner fa-spin"></i>
            <p>Searching for blood donors...</p>
        </div>
    `;
    
    try {
        // Build URL with parameters
        const params = new URLSearchParams();
        
        if (location) {
            params.append('location', location);
        }
        
        if (bloodType && bloodType !== '') {
            params.append('bloodGroup', bloodType);
        }
        
        const url = `${API_BASE}/donors?${params.toString()}`;
        console.log('🌐 Making API request to:', url);
        
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`API returned status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('✅ API Response received:', {
            success: data.success,
            count: data.count,
            donorsCount: data.donors ? data.donors.length : 0
        });
        
        if (data.donors && data.donors.length > 0) {
            console.log(`🎉 Found ${data.donors.length} donor(s)! Displaying now...`);
            displayDonors(data.donors);
            
            // Show success notification
            if (bloodType && bloodType !== '') {
                showNotification(`Found ${data.donors.length} ${bloodType} blood donor(s)!`);
            } else if (location) {
                showNotification(`Found ${data.donors.length} donor(s) in ${location}`);
            } else {
                showNotification(`Found ${data.donors.length} available donor(s)`);
            }
            
        } else {
            console.log('ℹ️ No donors found for the search criteria');
            
            let message, details;
            
            if (bloodType && bloodType !== '') {
                message = `No ${bloodType} Blood Donors Found`;
                details = location ? 
                    `No ${bloodType} blood type donors found in "${location}". Try searching in a different area.` :
                    `No ${bloodType} blood type donors are currently available. Please try a different blood type.`;
            } else if (location) {
                message = `No Donors Found in ${location}`;
                details = 'No blood donors found in this location. Try searching in a different area.';
            } else {
                message = 'No Donors Available';
                details = 'There are currently no registered blood donors in the system.';
            }
            
            donorsList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-search"></i>
                    <h3>${message}</h3>
                    <p>${details}</p>
                    <div style="margin-top: 20px; display: flex; gap: 10px; justify-content: center; flex-wrap: wrap;">
                        <button class="submit-btn" onclick="loadDonors()">
                            <i class="fas fa-users"></i> Show All Donors
                        </button>
                        <button class="submit-btn" style="background: #667eea;" onclick="switchTab('register-donor')">
                            <i class="fas fa-user-plus"></i> Become a Donor
                        </button>
                    </div>
                </div>
            `;
        }
        
    } catch (error) {
        console.error('❌ Search failed:', error);
        
        donorsList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-triangle"></i>
                <h3>Search Failed</h3>
                <p>Unable to connect to the server. Please check your internet connection and try again.</p>
                <button class="submit-btn" style="margin-top: 20px;" onclick="searchDonors()">
                    <i class="fas fa-redo"></i> Try Again
                </button>
            </div>
        `;
        
        showNotification('Search failed. Please check your connection.', true);
    }
}
async function openRequestModal(donorId) {
    currentDonorId = donorId;
    console.log('Opening request modal for donor:', donorId);
    
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/donors/${donorId}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            const donor = data.donor;
            
            document.getElementById('modal-donor-info').innerHTML = `
                <div class="donor-card" style="margin-bottom: 20px; box-shadow: none;">
                    <div class="donor-header">
                        <div class="donor-name">${donor.name}</div>
                        <div class="donor-blood">${donor.bloodGroup}</div>
                    </div>
                    <div class="donor-body">
                        <div class="donor-info">
                            <div class="donor-info-item">
                                <i class="fas fa-map-marker-alt"></i>
                                <span>${donor.location}</span>
                            </div>
                            <div class="donor-info-item">
                                <i class="fas fa-phone"></i>
                                <span class="contact-hidden">**** ******</span>
                            </div>
                            <div class="donor-info-item">
                                <i class="fas fa-envelope"></i>
                                <span class="contact-hidden">***@****.***</span>
                            </div>
                        </div>
                        <div class="availability available">
                            <i class="fas fa-check-circle"></i>
                            <span>Available to donate</span>
                        </div>
                    </div>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error fetching donor details:', error);
        document.getElementById('modal-donor-info').innerHTML = `
            <div class="notification" style="margin-bottom: 20px;">
                <i class="fas fa-info-circle"></i>
                <span>Donor information</span>
            </div>
        `;
    }
    
    document.getElementById('request-modal').style.display = 'flex';
}

function closeRequestModal() {
    document.getElementById('request-modal').style.display = 'none';
    currentDonorId = null;
    document.getElementById('request-message').value = '';
    document.getElementById('request-urgency').value = 'medium';
}

async function sendBloodRequest() {
    const message = document.getElementById('request-message').value.trim();
    const urgency = document.getElementById('request-urgency').value;
    
    if (!message) {
        showNotification('Please enter a message for the donor.', true);
        return;
    }
    
    if (message.length < 10) {
        showNotification('Please provide more details in your message (at least 10 characters).', true);
        return;
    }
    
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/requests`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                donorId: currentDonorId,
                message,
                urgency
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showNotification('Blood request sent successfully! The donor will be notified.');
            closeRequestModal();
            loadUserRequests();
        } else {
            throw new Error(data.message || 'Failed to send request');
        }
    } catch (error) {
        console.error('Error sending request:', error);
        showNotification(error.message || 'Failed to send request. Please try again.', true);
    }
}

async function registerAsDonor() {
    const name = document.getElementById('donor-name').value.trim();
    const age = parseInt(document.getElementById('donor-age').value);
    const bloodGroup = document.getElementById('donor-blood-type').value;
    const phone = document.getElementById('donor-phone').value.trim();
    const email = document.getElementById('donor-email').value.trim();
    const location = document.getElementById('donor-location').value.trim();
    
    if (!name || !age || !bloodGroup || !phone || !email || !location) {
        showNotification('Please fill in all required fields.', true);
        return;
    }
    
    if (age < 18 || age > 65) {
        showNotification('Age must be between 18 and 65 to donate blood.', true);
        return;
    }
    
    if (phone.length < 10) {
        showNotification('Please enter a valid phone number.', true);
        return;
    }
    
    if (!email.includes('@')) {
        showNotification('Please enter a valid email address.', true);
        return;
    }
    
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/donors`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                name,
                age,
                bloodGroup,
                phone,
                email,
                location
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showNotification('Successfully registered as a blood donor! Thank you for saving lives.');
            document.getElementById('donor-registration-form').reset();
            switchTab('donors');
        } else {
            throw new Error(data.message || 'Registration failed');
        }
    } catch (error) {
        console.error('Error registering as donor:', error);
        showNotification(error.message || 'Failed to register as donor. Please try again.', true);
    }
}

async function loadUserRequests() {
    const requestsList = document.getElementById('requests-list');
    
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/requests/my-requests`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (!response.ok) {
            throw new Error('Failed to fetch requests');
        }
        
        const data = await response.json();
        
        if (data.requests && data.requests.length > 0) {
            displayRequests(data.requests);
        } else {
            requestsList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-inbox"></i>
                    <h3>No requests yet</h3>
                    <p>Your blood request history will appear here</p>
                    <button class="submit-btn" style="margin-top: 20px;" onclick="switchTab('donors')">
                        <i class="fas fa-search"></i> Find Donors
                    </button>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error loading requests:', error);
        showNotification('Failed to load requests. Please try again.', true);
        
        requestsList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-triangle"></i>
                <h3>Error loading requests</h3>
                <p>Please check your connection and try again.</p>
                <button class="submit-btn" style="margin-top: 20px;" onclick="loadUserRequests()">
                    <i class="fas fa-redo"></i> Retry
                </button>
            </div>
        `;
    }
}

function displayRequests(requests) {
    const requestsList = document.getElementById('requests-list');
    
    requestsList.innerHTML = requests.map(request => {
        const statusClass = `status-${request.status}`;
        const statusText = request.status.charAt(0).toUpperCase() + request.status.slice(1);
        const urgencyClass = `urgency-${request.urgency}`;
        
        // Hide contact info unless request is accepted
        const showContact = request.status === 'accepted';
        
        return `
            <div class="request-card">
                <div class="request-header">
                    <div class="request-donor">
                        <i class="fas fa-user"></i>
                        ${request.donor.name}
                        <span class="blood-badge">${request.donor.bloodGroup}</span>
                    </div>
                    <div class="request-status ${statusClass}">${statusText}</div>
                </div>
                <div class="request-urgency ${urgencyClass}">
                    <i class="fas fa-exclamation-circle"></i>
                    ${request.urgency.toUpperCase()} Priority
                </div>
                <div class="request-message">${request.message}</div>
                
                ${request.donorResponse ? `
                    <div class="donor-response">
                        <strong>Donor's Response:</strong>
                        <p>${request.donorResponse.message}</p>
                        <small>Responded on ${new Date(request.donorResponse.respondedAt).toLocaleDateString()}</small>
                    </div>
                ` : ''}
                
                ${showContact ? `
                    <div class="donor-response" style="background: #d4edda; border-left-color: #155724;">
                        <strong>✅ Contact Information (Request Accepted):</strong>
                        <div class="contact-info">
                            <p><i class="fas fa-phone"></i> ${request.donor.phone}</p>
                            <p><i class="fas fa-envelope"></i> ${request.donor.email}</p>
                            <p><i class="fas fa-map-marker-alt"></i> ${request.donor.location}</p>
                        </div>
                    </div>
                ` : request.status === 'pending' ? `
                    <div class="donor-response" style="background: #fff3cd; border-left-color: #856404;">
                        <strong>⏳ Waiting for donor response</strong>
                        <p>Contact information will be revealed when the donor accepts your request.</p>
                    </div>
                ` : request.status === 'rejected' ? `
                    <div class="donor-response" style="background: #f8d7da; border-left-color: #721c24;">
                        <strong>❌ Request Rejected</strong>
                        <p>The donor has declined your blood request.</p>
                    </div>
                ` : ''}
                
                <div class="request-details">
                    <div><i class="fas fa-map-marker-alt"></i> ${request.donor.location}</div>
                    <div><i class="fas fa-calendar"></i> Sent: ${new Date(request.createdAt).toLocaleDateString()}</div>
                </div>
            </div>
        `;
    }).join('');
}

async function loadDonorRequests() {
    const donorRequestsList = document.getElementById('donor-requests-list');
    
    donorRequestsList.innerHTML = `
        <div class="loading-message">
            <i class="fas fa-spinner fa-spin"></i>
            <p>Loading requests...</p>
        </div>
    `;
    
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/requests/donor-requests`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (!response.ok) {
            throw new Error('Failed to fetch donor requests');
        }
        
        const data = await response.json();
        
        if (data.requests && data.requests.length > 0) {
            displayDonorRequests(data.requests);
        } else {
            donorRequestsList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-bell-slash"></i>
                    <h3>No requests yet</h3>
                    <p>You haven't received any blood requests yet</p>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error loading donor requests:', error);
        showNotification('Failed to load donor requests. Please try again.', true);
        
        donorRequestsList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-triangle"></i>
                <h3>Error loading requests</h3>
                <p>Please check your connection and try again.</p>
                <button class="submit-btn" style="margin-top: 20px;" onclick="loadDonorRequests()">
                    <i class="fas fa-redo"></i> Retry
                </button>
            </div>
        `;
    }
}

function displayDonorRequests(requests) {
    const donorRequestsList = document.getElementById('donor-requests-list');
    
    donorRequestsList.innerHTML = requests.map(request => {
        const urgencyClass = `urgency-${request.urgency}`;
        const statusClass = `status-${request.status}`;
        
        return `
            <div class="request-card">
                <div class="request-header">
                    <div class="request-donor">
                        <i class="fas fa-user"></i>
                        ${request.requester.name}
                        <span class="blood-badge">${request.donor.bloodGroup}</span>
                    </div>
                    <div class="request-status ${statusClass}">
                        ${request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                    </div>
                </div>
                
                <div class="request-urgency ${urgencyClass}">
                    <i class="fas fa-exclamation-circle"></i>
                    ${request.urgency.toUpperCase()} Priority
                </div>
                
                <div class="request-message">
                    <strong>Message:</strong> ${request.message}
                </div>
                
                <div class="request-details">
                    <div><i class="fas fa-map-marker-alt"></i> ${request.requester.location || 'Location not specified'}</div>
                    <div><i class="fas fa-calendar"></i> Received: ${new Date(request.createdAt).toLocaleDateString()}</div>
                </div>
                
                ${request.status === 'pending' ? `
                    <div class="request-actions" style="margin-top: 15px; display: flex; gap: 10px;">
                        <button class="submit-btn" style="padding: 8px 15px; background: #00b894;" onclick="updateRequestStatus('${request._id}', 'accepted')">
                            <i class="fas fa-check"></i> Accept
                        </button>
                        <button class="cancel-btn" style="padding: 8px 15px;" onclick="updateRequestStatus('${request._id}', 'rejected')">
                            <i class="fas fa-times"></i> Reject
                        </button>
                    </div>
                ` : ''}
                
                ${request.status === 'accepted' ? `
                    <div class="donor-response" style="background: #d4edda; border-left-color: #155724;">
                        <strong>✅ You accepted this request</strong>
                        ${request.donorResponse?.message ? `<p>Your response: ${request.donorResponse.message}</p>` : ''}
                        <div style="margin-top: 10px;">
                            <strong>Requester Contact Information:</strong>
                            <div class="contact-info">
                                <p><i class="fas fa-phone"></i> ${request.requester.phone || 'Not provided'}</p>
                                <p><i class="fas fa-envelope"></i> ${request.requester.email}</p>
                                <p><i class="fas fa-map-marker-alt"></i> ${request.requester.location || 'Location not specified'}</p>
                            </div>
                        </div>
                    </div>
                ` : ''}
                
                ${request.status === 'rejected' ? `
                    <div class="donor-response" style="background: #f8d7da; border-left-color: #721c24;">
                        <strong>❌ You rejected this request</strong>
                        ${request.donorResponse?.message ? `<p>Your response: ${request.donorResponse.message}</p>` : ''}
                    </div>
                ` : ''}
            </div>
        `;
    }).join('');
}

async function updateRequestStatus(requestId, status) {
    try {
        const responseMessage = prompt(status === 'accepted' 
            ? 'Add an optional message to the requester:' 
            : 'Add an optional reason for rejection:'
        );

        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/requests/${requestId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                status,
                responseMessage: responseMessage || ''
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showNotification(`Request ${status} successfully!`);
            loadDonorRequests();
            
            // If accepted, also refresh requester's view
            if (status === 'accepted') {
                setTimeout(() => loadUserRequests(), 1000);
            }
        } else {
            throw new Error(data.message || 'Failed to update request');
        }
    } catch (error) {
        console.error('Error updating request status:', error);
        showNotification(error.message || 'Failed to update request. Please try again.', true);
    }
}

async function loadUserProfile() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/users/profile`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (!response.ok) {
            throw new Error('Failed to fetch profile');
        }
        
        const data = await response.json();
        const user = data.user;
        
        document.getElementById('profile-name').textContent = user.name;
        document.getElementById('profile-email').textContent = user.email;
        document.getElementById('profile-joined').textContent = `Member since ${new Date(user.createdAt).toLocaleDateString()}`;
        
        document.getElementById('profile-name-input').value = user.name;
        document.getElementById('profile-phone').value = user.phone || '';
        document.getElementById('profile-location').value = user.location || '';
        
        loadUserStats();
        
    } catch (error) {
        console.error('Error loading profile:', error);
        showNotification('Failed to load profile. Please try again.', true);
    }
}

async function loadUserStats() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/users/stats`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            const stats = data.stats;
            
            document.getElementById('stat-requests').textContent = stats.requests;
            document.getElementById('stat-donations').textContent = stats.donations;
            document.getElementById('stat-lives').textContent = stats.lives;
        }
        
    } catch (error) {
        console.error('Error loading user stats:', error);
        document.getElementById('stat-requests').textContent = '0';
        document.getElementById('stat-donations').textContent = '0';
        document.getElementById('stat-lives').textContent = '0';
    }
}

async function updateProfile() {
    const name = document.getElementById('profile-name-input').value.trim();
    const phone = document.getElementById('profile-phone').value.trim();
    const location = document.getElementById('profile-location').value.trim();
    
    if (!name) {
        showNotification('Name is required.', true);
        return;
    }
    
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/users/profile`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                name,
                phone,
                location
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showNotification('Profile updated successfully!');
            
            if (currentUser) {
                currentUser.name = name;
                currentUser.phone = phone;
                currentUser.location = location;
                localStorage.setItem('user', JSON.stringify(currentUser));
                document.getElementById('user-greeting').textContent = `Welcome, ${name}`;
            }
            
            loadUserProfile();
        } else {
            throw new Error(data.message || 'Failed to update profile');
        }
    } catch (error) {
        console.error('Error updating profile:', error);
        showNotification(error.message || 'Failed to update profile. Please try again.', true);
    }
}

function showNotification(message, isError = false) {
    const notification = document.getElementById('notification');
    const messageElement = document.getElementById('notification-message');
    
    messageElement.textContent = message;
    
    if (isError) {
        notification.classList.add('error');
    } else {
        notification.classList.remove('error');
    }
    
    notification.style.display = 'flex';
    
    setTimeout(() => {
        notification.style.display = 'none';
    }, 5000);
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'login.html';
}

window.onclick = function(event) {
    const modal = document.getElementById('request-modal');
    if (event.target === modal) {
        closeRequestModal();
    }
};

document.addEventListener('keypress', function(event) {
    if (event.key === 'Enter') {
        const activeTab = document.querySelector('.tab-content.active');
        if (activeTab && activeTab.id === 'donors-tab') {
            searchDonors();
        }
    }
});