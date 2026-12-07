
// ==========================================
// REGISTRATION FORM
// ==========================================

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
            registerMessage.textContent = error.message;
            registerMessage.style.color = "red";

        } finally {
            registerBtn.disabled = false;
            registerBtn.textContent = "Register";
        }
    });
}


// ==========================================
// REGISTER BUTTON
// ==========================================

// Register button routes from login page to registration page.
const loginRegisterBtn = document.getElementById("register-btn");

if (loginRegisterBtn && !registerForm) {
    loginRegisterBtn.addEventListener("click", () => {
        window.location.href = "register.html";
    });
}


// ==========================================
// CANCEL BUTTON
// ==========================================

const cancelBtn = document.getElementById("cancel-btn");

if (cancelBtn) {
    cancelBtn.addEventListener("click", () => {
        window.location.href = "index.html";
    });
}


// ==========================================
// FORGOT PASSWORD BUTTON
// ==========================================

const forgotBtn = document.getElementById("forgot-btn");

if (forgotBtn) {
    forgotBtn.addEventListener("click", () => {
        window.location.href = "forgot_password.html";
    });
}


// ==========================================
// LOGIN FUNCTIONALITY
// ==========================================

const loginBtn = document.getElementById("login-btn");

if (loginBtn) {

    // Find or create an area to display login messages.
    let loginMessage = document.getElementById("login-message");

    if (!loginMessage) {
        loginMessage = document.createElement("p");
        loginMessage.id = "login-message";
        loginBtn.insertAdjacentElement("afterend", loginMessage);
    }

    loginBtn.addEventListener("click", async () => {

        // Get the login form values.
        const username = document.getElementById("username").value.trim();
        const password = document.getElementById("password").value;

        // Make sure both fields contain information.
        if (!username || !password) {
            loginMessage.textContent =
                "Please enter your username/email and password.";

            loginMessage.style.color = "red";
            return;
        }

        // Prevent multiple login attempts.
        loginBtn.disabled = true;
        loginBtn.textContent = "Logging In...";
        loginMessage.textContent = "";

        try {
            // Send login information to the server.
            const response = await fetch("/api/login", {
                method: "POST",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    username,
                    password
                })
            });

            const result = await response.json();

            // Display any login errors returned by the server.
            if (!response.ok) {
                throw new Error(
                    result.error || "Login failed. Please try again."
                );
            }

            // Display successful login message.
            loginMessage.textContent = "Login successful! Redirecting...";
            loginMessage.style.color = "green";

            // Send the authenticated user to the dashboard.
            window.location.href = "dashboard.html";

        } catch (error) {
            loginMessage.textContent = error.message;
            loginMessage.style.color = "red";

        } finally {
            loginBtn.disabled = false;
            loginBtn.textContent = "Login";
        }
    });
}


// ==========================================
// ADD GOAL BUTTON
// ==========================================

const addGoalBtn = document.getElementById("add-goal");

if (addGoalBtn) {
    addGoalBtn.addEventListener("click", () => {
        window.location.href = "add_goal.html";
    });
}
