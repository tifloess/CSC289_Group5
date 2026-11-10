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

// Monthly Budget Form
const budgetForm = document.getElementById("budget-form");
const budgetCategory = document.getElementById("budget-category");
const budgetAmount = document.getElementById("budget-amount");
const budgetMonth = document.getElementById("budget-month");
const budgetMessage = document.getElementById("budget-message");

// Temporary user ID for integration testing.
const budgetUserId = 6;

// Set the default month to the current month.
if (budgetMonth) {
    const today = new Date();

    budgetMonth.value =
        `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
}

// Load the user's categories into the dropdown.
async function loadBudgetCategories() {
    if (!budgetCategory) {
        return;
    }

    try {
        const response = await fetch(
            `http://localhost:3000/api/categories?userId=${budgetUserId}`
        );

        if (!response.ok) {
            throw new Error("Could not load categories.");
        }

        const result = await response.json();

        budgetCategory.replaceChildren();

        const defaultOption = document.createElement("option");
        defaultOption.value = "";
        defaultOption.textContent = "Select a category";
        budgetCategory.appendChild(defaultOption);

        result.categories.forEach((category) => {
            const option = document.createElement("option");

            option.value = category.category_id;
            option.textContent = category.category_name;

            budgetCategory.appendChild(option);
        });

    } catch (error) {
        console.error("Error loading budget categories:", error);

        if (budgetMessage) {
            budgetMessage.textContent = "Unable to load categories.";
        }
    }
}

// Save or update a monthly budget.
if (budgetForm) {
    budgetForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const categoryId = Number(budgetCategory.value);
        const amount = Number(budgetAmount.value);
        const [year, month] = budgetMonth.value.split("-");

        if (!categoryId || !amount || amount <= 0 || !month || !year) {
            budgetMessage.textContent =
                "Please enter a valid category, amount, and month.";
            return;
        }

        try {
            const response = await fetch(
                "http://localhost:3000/api/budgets",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        userId: budgetUserId,
                        categoryId,
                        budgetAmount: amount,
                        month: Number(month),
                        year: Number(year)
                    })
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || "Unable to save budget.");
            }

            budgetMessage.textContent = "Budget saved successfully!";

            budgetAmount.value = "";

            console.log("Monthly budget saved successfully.");

        } catch (error) {
            console.error("Error saving budget:", error);

            budgetMessage.textContent = error.message;
        }
    });

    // Load categories when Manage opens.
    loadBudgetCategories();
}