const API_BASE = 'http://localhost:5000/api';

const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const formSubtitle = document.getElementById('form-subtitle');

function showNotification(message, isError = false, isSuccess = false) {
    if (isSuccess) {
        const successNotification = document.getElementById('success-notification');
        const successMessage = document.getElementById('success-message');
        
        successMessage.textContent = message;
        successNotification.style.display = 'flex';
        
        setTimeout(() => {
            successNotification.style.display = 'none';
        }, 3000);
        return;
    }

    let errorElement, errorText;
    
    if (isError) {
        errorElement = document.getElementById('login-error-message');
        errorText = document.getElementById('login-error-text');
    } else {
        errorElement = document.getElementById('register-error-message');
        errorText = document.getElementById('register-error-text');
    }

    if (errorElement && errorText) {
        errorText.textContent = message;
        errorElement.style.display = 'flex';
        
        setTimeout(() => {
            errorElement.style.display = 'none';
        }, 5000);
    }
}

function showRegisterForm() {
    loginForm.style.display = 'none';
    registerForm.style.display = 'block';
    formSubtitle.textContent = 'Create your LifeSaver account';
    clearFormErrors();
}

function showLoginForm() {
    loginForm.style.display = 'block';
    registerForm.style.display = 'none';
    formSubtitle.textContent = 'Join our life-saving community';
    clearFormErrors();
}

function clearFormErrors() {
    const errorMessages = document.querySelectorAll('.notification');
    errorMessages.forEach(msg => {
        msg.style.display = 'none';
    });
}

async function register() {
    const name = document.getElementById('reg-name').value.trim();
    const username = document.getElementById('reg-username').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-password').value;
    const confirmPassword = document.getElementById('reg-confirm-password').value;
    const phone = document.getElementById('reg-phone').value.trim();
    const location = document.getElementById('reg-location').value.trim();

    console.log('Registration data:', { name, username, email, phone, location });

    // Validation
    if (!name || !username || !email || !password || !confirmPassword) {
        showNotification('Please fill in all required fields', true);
        return;
    }

    if (password.length < 6) {
        showNotification('Password must be at least 6 characters long', true);
        return;
    }

    if (password !== confirmPassword) {
        showNotification('Passwords do not match', true);
        return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        showNotification('Please enter a valid email address', true);
        return;
    }

    try {
        console.log('Sending registration request to:', `${API_BASE}/auth/register`);
        
        const response = await fetch(`${API_BASE}/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                name,
                username,
                email,
                password,
                phone,
                location
            })
        });

        console.log('Response status:', response.status);
        const data = await response.json();
        console.log('Response data:', data);

        if (response.ok) {
            // Store token and user data
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            
            showNotification('Account created successfully! Welcome to LifeSaver!', false, true);
            
            // Redirect to main app after delay
            setTimeout(() => {
                window.location.href = "app.html";
            }, 2000);
            
        } else {
            throw new Error(data.message || 'Registration failed');
        }

    } catch (error) {
        console.error('Registration error:', error);
        showNotification(error.message || 'Registration failed. Please try again.', true);
    }
}

async function login() {
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;

    if (!username || !password) {
        showNotification('Please enter both username/email and password', true);
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (response.ok) {
            // Store token and user data
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            
            // Redirect to main application
            window.location.href = "app.html";
            
        } else {
            throw new Error(data.message || 'Login failed');
        }

    } catch (error) {
        console.error('Login error:', error);
        showNotification(error.message || 'Login failed. Please check your credentials.', true);
    }
}

// Enter key support
document.addEventListener('keypress', function(event) {
    if (event.key === 'Enter') {
        if (registerForm.style.display !== 'none') {
            register();
        } else {
            login();
        }
    }
});

// Check if user is already logged in
window.addEventListener('load', function() {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    
    if (token && user) {
        window.location.href = "app.html";
    }
});