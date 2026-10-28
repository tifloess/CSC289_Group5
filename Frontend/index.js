// Button routes to registration form
const registerBtn = document.getElementById('register-btn');

if (registerBtn) {
    registerBtn.addEventListener('click', () => {
        window.location.href = 'register.html';
    });
}


// Registration form
const registerForm = document.getElementById('register-form');
const cancelBtn = document.getElementById('cancel-btn');
const forgotBtn = document.getElementById('forgot-btn');

if (registerForm) {

    // Handle form submission
    registerForm.addEventListener('submit', (event) => {
        event.preventDefault();

        // Get input values
        const usernameInput = document.getElementById('reg-username').value;
        const emailInput = document.getElementById('reg-email').value;
        const passwordInput = document.getElementById('reg-password').value;

        // Log input values
        console.log(
            "Registering User:",
            usernameInput,
            emailInput,
            passwordInput
        );

        // Route back to login
        window.location.href = 'index.html';
    });
}


// Cancel button routes back to login
if (cancelBtn) {
    cancelBtn.addEventListener('click', () => {
        window.location.href = 'index.html';
    });
}

if (forgotBtn) {
    forgotBtn.addEventListener('click', () => {
        window.location.href = 'forgot_password.html';
    });
}

// Login Button route to dashboard
const loginBtn = document.getElementById('login-btn');

if (loginBtn) {
    loginBtn.addEventListener('click', () => {
        window.location.href = 'dashboard.html';
    });
}


 // Add Goal button routes to the Add Goal page
const addGoalBtn = document.getElementById('add-goal');

if (addGoalBtn) {
    addGoalBtn.addEventListener('click', () => {
        window.location.href = 'add_goal.html';
    });
}
