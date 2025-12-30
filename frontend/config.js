// Frontend Configuration
const CONFIG = {
    API_BASE_URL: 'http://localhost:5000/api',
    endpoints: {
        auth: {
            login: '/auth/login',
            register: '/auth/register',
            me: '/auth/me'
        },
        users: {
            profile: '/users/profile',
            stats: '/users/stats'
        },
        donors: {
            list: '/donors',
            register: '/donors',
            myProfile: '/donors/my-profile',
            detail: '/donors'
        },
        requests: {
            create: '/requests',
            myRequests: '/requests/my-requests'
        }
    },
    bloodGroups: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
    urgencyLevels: [
        { value: 'low', label: 'Low', color: '#00b894' },
        { value: 'medium', label: 'Medium', color: '#fdcb6e' },
        { value: 'high', label: 'High', color: '#e17055' },
        { value: 'critical', label: 'Critical', color: '#d63031' }
    ]
};