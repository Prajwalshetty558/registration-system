// ========================================
// BACKEND API CONFIGURATION
// ========================================

const API_BASE_URL = 'http://localhost:3000/api';

// ========================================
// VALIDATION RULES
// ========================================

const validationRules = {
    firstName: {
        minLength: 3,
        maxLength: 25,
        pattern: /^[a-zA-Z\s'-]+$/,
        spamPattern: /(.)\1{3,}/,
        messages: {
            empty: 'First name is required',
            minLength: 'First name must be at least 3 characters',
            maxLength: 'First name cannot exceed 25 characters',
            pattern: 'First name can only contain letters, spaces, hyphens and apostrophes',
            spam: 'Invalid name format - please avoid repeated characters'
        }
    },
    lastName: {
        minLength: 2,
        maxLength: 25,
        pattern: /^[a-zA-Z\s'-]+$/,
        spamPattern: /(.)\1{3,}/,
        messages: {
            empty: 'Last name is required',
            minLength: 'Last name must be at least 2 characters',
            maxLength: 'Last name cannot exceed 25 characters',
            pattern: 'Last name can only contain letters, spaces, hyphens and apostrophes',
            spam: 'Invalid name format - please avoid repeated characters'
        }
    },
    email: {
        pattern: /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.(com|in|net|org|edu|gov|mil|co|io|ai|dev|app|tech|info|biz|us|uk|ca|au)$/i,
        messages: {
            empty: 'Email address is required',
            invalid: 'Please enter a valid email address (e.g., user@example.com)'
        }
    },
    dateOfBirth: {
        minAge: 12,
        maxAge: 120,
        messages: {
            empty: 'Date of birth is required',
            tooYoung: 'You must be at least 12 years old to register',
            tooOld: 'Please enter a valid date of birth',
            future: 'Date of birth cannot be in the future',
            invalid: 'Please enter a valid date'
        }
    },
    country: {
        messages: {
            empty: 'Please select your country'
        }
    },
    password: {
        minLength: 12,
        maxLength: 25,
        requirements: {
            uppercase: /[A-Z]/,
            lowercase: /[a-z]/,
            number: /[0-9]/,
            special: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/
        },
        messages: {
            empty: 'Password is required',
            minLength: 'Password must be at least 12 characters long',
            maxLength: 'Password cannot exceed 25 characters',
            uppercase: 'Password must include at least one uppercase letter (A-Z)',
            lowercase: 'Password must include at least one lowercase letter (a-z)',
            number: 'Password must include at least one number (0-9)',
            special: 'Password must include at least one special character (!@#$%^&*...)'
        }
    },
    confirmPassword: {
        messages: {
            empty: 'Please confirm your password',
            mismatch: 'Passwords do not match'
        }
    },
    terms: {
        messages: {
            required: 'You must accept the Terms & Conditions to continue'
        }
    }
};

const validationState = {
    firstName: false,
    lastName: false,
    email: false,
    dateOfBirth: false,
    country: false,
    password: false,
    confirmPassword: false,
    terms: false
};

// ========================================
// API FUNCTIONS
// ========================================

async function trackVisitor() {
    try {
        const response = await fetch(`${API_BASE_URL}/track-visitor`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });
        const data = await response.json();
        if (data.success) {
            updateStatsDisplay();
        }
    } catch (error) {
        console.log('Visitor tracking failed:', error);
    }
}

async function getStats() {
    try {
        const response = await fetch(`${API_BASE_URL}/stats`);
        const data = await response.json();
        if (data.success) {
            document.getElementById('totalVisitors').textContent = data.totalVisitors;
            document.getElementById('totalRegistrations').textContent = data.totalRegistrations;
        }
    } catch (error) {
        console.log('Failed to fetch stats:', error);
    }
}

async function submitRegistration(formData) {
    try {
        const response = await fetch(`${API_BASE_URL}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });
        
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Registration error:', error);
        return { success: false, message: 'Network error. Please try again.' };
    }
}

// ========================================
// UTILITY FUNCTIONS
// ========================================

function capitalizeFirstLetter(str) {
    if (!str) return str;
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

function showError(fieldId, message) {
    const field = document.getElementById(fieldId);
    const formGroup = field.closest('.form-group');
    const errorElement = formGroup.querySelector('.error-message');
    
    errorElement.textContent = message;
    field.classList.remove('valid');
    field.classList.add('invalid');
}

function showSuccess(fieldId) {
    const field = document.getElementById(fieldId);
    const formGroup = field.closest('.form-group');
    const errorElement = formGroup.querySelector('.error-message');
    
    errorElement.textContent = '';
    field.classList.remove('invalid');
    field.classList.add('valid');
}

function updateSubmitButton() {
    const submitBtn = document.getElementById('submitBtn');
    const allValid = Object.values(validationState).every(isValid => isValid === true);
    submitBtn.disabled = !allValid;
}

function updatePasswordStrength(password) {
    const strengthBar = document.querySelector('.strength-progress');
    const strengthText = document.querySelector('.strength-text');
    
    if (!password) {
        strengthBar.className = 'strength-progress';
        strengthText.textContent = '';
        return;
    }
    
    let strength = 0;
    const rules = validationRules.password;
    
    if (password.length >= rules.minLength) strength++;
    if (rules.requirements.uppercase.test(password)) strength++;
    if (rules.requirements.lowercase.test(password)) strength++;
    if (rules.requirements.number.test(password)) strength++;
    if (rules.requirements.special.test(password)) strength++;
    
    if (strength <= 2) {
        strengthBar.className = 'strength-progress weak';
        strengthText.textContent = 'Weak password';
        strengthText.style.color = 'var(--error)';
    } else if (strength <= 4) {
        strengthBar.className = 'strength-progress medium';
        strengthText.textContent = 'Medium strength';
        strengthText.style.color = 'var(--warning)';
    } else {
        strengthBar.className = 'strength-progress strong';
        strengthText.textContent = 'Strong password';
        strengthText.style.color = 'var(--success)';
    }
}

function updateStatsDisplay() {
    getStats();
}

// ========================================
// VALIDATION FUNCTIONS
// ========================================

function validateFirstName(value) {
    const rules = validationRules.firstName;
    const trimmedValue = value.trim();
    
    if (!trimmedValue) return { valid: false, message: rules.messages.empty };
    if (trimmedValue.length < rules.minLength) return { valid: false, message: rules.messages.minLength };
    if (trimmedValue.length > rules.maxLength) return { valid: false, message: rules.messages.maxLength };
    if (!rules.pattern.test(trimmedValue)) return { valid: false, message: rules.messages.pattern };
    if (rules.spamPattern.test(trimmedValue)) return { valid: false, message: rules.messages.spam };
    
    return { valid: true, message: '' };
}

function validateLastName(value) {
    const rules = validationRules.lastName;
    const trimmedValue = value.trim();
    
    if (!trimmedValue) return { valid: false, message: rules.messages.empty };
    if (trimmedValue.length < rules.minLength) return { valid: false, message: rules.messages.minLength };
    if (trimmedValue.length > rules.maxLength) return { valid: false, message: rules.messages.maxLength };
    if (!rules.pattern.test(trimmedValue)) return { valid: false, message: rules.messages.pattern };
    if (rules.spamPattern.test(trimmedValue)) return { valid: false, message: rules.messages.spam };
    
    return { valid: true, message: '' };
}

function validateEmail(value) {
    const rules = validationRules.email;
    const trimmedValue = value.trim().toLowerCase();
    
    if (!trimmedValue) return { valid: false, message: rules.messages.empty };
    if (!rules.pattern.test(trimmedValue)) return { valid: false, message: rules.messages.invalid };
    
    return { valid: true, message: '' };
}

function validateDateOfBirth(value) {
    const rules = validationRules.dateOfBirth;
    
    if (!value) return { valid: false, message: rules.messages.empty };
    
    const birthDate = new Date(value);
    const today = new Date();
    
    if (isNaN(birthDate.getTime())) return { valid: false, message: rules.messages.invalid };
    if (birthDate > today) return { valid: false, message: rules.messages.future };
    
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    const dayDiff = today.getDate() - birthDate.getDate();
    
    if (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)) age--;
    
    if (age < rules.minAge) return { valid: false, message: rules.messages.tooYoung };
    if (age > rules.maxAge) return { valid: false, message: rules.messages.tooOld };
    
    return { valid: true, message: '' };
}

function validateCountry(value) {
    if (!value || value === '') return { valid: false, message: validationRules.country.messages.empty };
    return { valid: true, message: '' };
}

function validatePassword(value) {
    const rules = validationRules.password;
    
    if (!value) return { valid: false, message: rules.messages.empty };
    if (value.length < rules.minLength) return { valid: false, message: rules.messages.minLength };
    if (value.length > rules.maxLength) return { valid: false, message: rules.messages.maxLength };
    if (!rules.requirements.uppercase.test(value)) return { valid: false, message: rules.messages.uppercase };
    if (!rules.requirements.lowercase.test(value)) return { valid: false, message: rules.messages.lowercase };
    if (!rules.requirements.number.test(value)) return { valid: false, message: rules.messages.number };
    if (!rules.requirements.special.test(value)) return { valid: false, message: rules.messages.special };
    
    return { valid: true, message: '' };
}

function validateConfirmPassword(value, passwordValue) {
    const rules = validationRules.confirmPassword;
    
    if (!value) return { valid: false, message: rules.messages.empty };
    if (value !== passwordValue) return { valid: false, message: rules.messages.mismatch };
    
    return { valid: true, message: '' };
}

function validateTerms(checked) {
    if (!checked) return { valid: false, message: validationRules.terms.messages.required };
    return { valid: true, message: '' };
}

function validateField(fieldId, value) {
    let result;
    
    switch(fieldId) {
        case 'firstName': result = validateFirstName(value); break;
        case 'lastName': result = validateLastName(value); break;
        case 'email': result = validateEmail(value); break;
        case 'dateOfBirth': result = validateDateOfBirth(value); break;
        case 'country': result = validateCountry(value); break;
        case 'password':
            result = validatePassword(value);
            updatePasswordStrength(value);
            const confirmPasswordField = document.getElementById('confirmPassword');
            if (confirmPasswordField.value) validateField('confirmPassword', confirmPasswordField.value);
            break;
        case 'confirmPassword':
            result = validateConfirmPassword(value, document.getElementById('password').value);
            break;
        case 'terms':
            result = validateTerms(document.getElementById('terms').checked);
            break;
        default:
            result = { valid: false, message: 'Unknown field' };
    }
    
    validationState[fieldId] = result.valid;
    
    if (result.valid) {
        showSuccess(fieldId);
    } else if (result.message) {
        showError(fieldId, result.message);
    }
    
    updateSubmitButton();
    return result;
}

// ========================================
// EVENT HANDLERS
// ========================================

function handleInputChange(e) {
    const field = e.target;
    const fieldId = field.id;
    let value = field.value;
    
    if (fieldId === 'firstName' || fieldId === 'lastName') {
        value = capitalizeFirstLetter(value);
        field.value = value;
    }
    
    validateField(fieldId, value);
}

function handleCheckboxChange(e) {
    validateField(e.target.id, e.target.checked);
}

function handlePasswordToggle(e) {
    const button = e.currentTarget;
    const targetId = button.getAttribute('data-target');
    const passwordField = document.getElementById(targetId);
    
    passwordField.type = passwordField.type === 'password' ? 'text' : 'password';
}

async function handleFormSubmit(e) {
    e.preventDefault();
    
    const allValid = Object.values(validationState).every(isValid => isValid === true);
    
    if (!allValid) {
        alert('Please fix all errors before submitting.');
        return;
    }
    
    const formData = {
        firstName: document.getElementById('firstName').value.trim(),
        lastName: document.getElementById('lastName').value.trim(),
        email: document.getElementById('email').value.trim().toLowerCase(),
        dateOfBirth: document.getElementById('dateOfBirth').value,
        country: document.getElementById('country').value
    };
    
    // Show loading
    const form = document.getElementById('registrationForm');
    const loadingIndicator = document.getElementById('loadingIndicator');
    const successMessage = document.getElementById('successMessage');
    
    form.style.display = 'none';
    loadingIndicator.classList.remove('hidden');
    
    // Submit to backend
    const result = await submitRegistration(formData);
    
    loadingIndicator.classList.add('hidden');
    
    if (result.success) {
        successMessage.classList.remove('hidden');
        updateStatsDisplay();
        console.log('✅ Registration successful!', result);
    } else {
        form.style.display = 'block';
        alert('Registration failed: ' + result.message);
    }
}

function resetForm() {
    const form = document.getElementById('registrationForm');
    const successMessage = document.getElementById('successMessage');
    
    form.reset();
    successMessage.classList.add('hidden');
    form.style.display = 'block';
    
    Object.keys(validationState).forEach(key => validationState[key] = false);
    
    document.querySelectorAll('.form-group input, .form-group select').forEach(field => {
        field.classList.remove('valid', 'invalid');
    });
    
    document.querySelectorAll('.error-message').forEach(el => el.textContent = '');
    
    updateSubmitButton();
}

function copyShareLink() {
    const url = window.location.href;
    navigator.clipboard.writeText(url).then(() => {
        alert('Link copied to clipboard! Share it with others.');
    });
}

function shareViaEmail() {
    const subject = encodeURIComponent('Registration Form');
    const body = encodeURIComponent(`Please fill out this registration form: ${window.location.href}`);
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
}

// ========================================
// INITIALIZATION
// ========================================

document.addEventListener('DOMContentLoaded', function() {
    // Track visitor and load stats
    trackVisitor();
    getStats();
    
    // Form event listeners
    const form = document.getElementById('registrationForm');
    const textFields = ['firstName', 'lastName', 'email', 'dateOfBirth', 'country', 'password', 'confirmPassword'];
    
    textFields.forEach(fieldId => {
        const field = document.getElementById(fieldId);
        field.addEventListener('input', handleInputChange);
        field.addEventListener('blur', handleInputChange);
    });
    
    document.getElementById('terms').addEventListener('change', handleCheckboxChange);
    
    document.querySelectorAll('.toggle-password').forEach(button => {
        button.addEventListener('click', handlePasswordToggle);
    });
    
    form.addEventListener('submit', handleFormSubmit);
    
    // Other buttons
    const registerAnotherBtn = document.getElementById('registerAnotherBtn');
    if (registerAnotherBtn) {
        registerAnotherBtn.addEventListener('click', resetForm);
    }
    
    document.getElementById('copyLinkBtn').addEventListener('click', copyShareLink);
    document.getElementById('shareEmailBtn').addEventListener('click', shareViaEmail);
    
    updateSubmitButton();
    
    console.log('📋 Registration Form Ready!');
    console.log('🔗 Connected to backend:', API_BASE_URL);
});