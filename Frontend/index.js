
// Registration form
const registerForm = document.getElementById("register-form");
const registerMessage = document.getElementById("register-message");
const registerBtn = document.getElementById("register-btn");

if (registerForm) {
    registerForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        // Get the registration form values.
        const username = document.getElementById("reg-username").value.trim();
        const email = document.getElementById("reg-email").value.trim();
        const password = document.getElementById("reg-password").value;

        // Prevent multiple submissions.
        registerBtn.disabled = true;
        registerBtn.textContent = "Creating Account...";

        try {
            // Send registration information to the server.
            const response = await fetch("/api/register", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    username,
                    email,
                    password
                })
            });

            const result = await response.json();

            // Display any error returned by the server.
            if (!response.ok) {
                throw new Error(result.error || "Registration failed.");
            }

            // Display successful registration message.
            registerMessage.textContent =
                "Account created successfully! You can now log in.";

            registerMessage.style.color = "green";

            // Clear the form after successful registration.
            registerForm.reset();

        } catch (error) {
            // Display registration errors.
            registerMessage.textContent = error.message;
            registerMessage.style.color = "red";

        } finally {
            // Restore the registration button.
            registerBtn.disabled = false;
            registerBtn.textContent = "Register";
        }
    });
}


// Register button routes from login page to registration page.
const loginRegisterBtn = document.getElementById("register-btn");

if (loginRegisterBtn && !registerForm) {
    loginRegisterBtn.addEventListener("click", () => {
        window.location.href = "register.html";
    });
}


// Cancel button routes back to login.
const cancelBtn = document.getElementById("cancel-btn");

if (cancelBtn) {
    cancelBtn.addEventListener("click", () => {
        window.location.href = "index.html";
    });
}


// Forgot password button routes to password recovery.
const forgotBtn = document.getElementById("forgot-btn");

if (forgotBtn) {
    forgotBtn.addEventListener("click", () => {
        window.location.href = "forgot_password.html";
    });
}


// Login button routes to dashboard.
const loginBtn = document.getElementById("login-btn");

if (loginBtn) {
    loginBtn.addEventListener("click", () => {
        window.location.href = "dashboard.html";
    });
}


// Add Goal button routes to the Add Goal page.
const addGoalBtn = document.getElementById("add-goal");

if (addGoalBtn) {
    addGoalBtn.addEventListener("click", () => {
        window.location.href = "add_goal.html";
    });
}
