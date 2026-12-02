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

// Temporary user ID for integration testing
const budgetUserId = 6;

// Add Goal Form
const goalForm = document.getElementById('goal-form');
const goalMessage = document.getElementById('goal-message');

// Save a new savings goal
if (goalForm) {
    goalForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const goalName = document.getElementById('goalName').value.trim();
        const goalAmount = Number(document.getElementById('goalAmount').value);
        const targetDate = document.getElementById('targetDate').value;

        if (!goalName || !goalAmount || goalAmount <= 0) {
            goalMessage.textContent = 'Please enter a goal name and valid amount.';
            return;
        }

        try {
            const response = await fetch('http://localhost:3000/api/goals', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    userId: budgetUserId,
                    goalName: goalName,
                    targetAmount: goalAmount,
                    targetDate: targetDate || null
                })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || 'Unable to save goal.');
            }

            goalMessage.textContent = 'Goal saved successfully!';

            goalForm.reset();

            // Return to dashboard after saving
            window.location.href = 'dashboard.html';

        } catch (error) {
            console.error('Error saving goal:', error);
            goalMessage.textContent = error.message;
        }
    });
}

// Load savings goals on the dashboard
const goalsList = document.getElementById('goals-list');

async function loadSavingsGoals() {
    if (!goalsList) {
        return;
    }

    try {
        const response = await fetch(
            `http://localhost:3000/api/goals?userId=${budgetUserId}`
        );

        if (!response.ok) {
            throw new Error('Unable to load savings goals.');
        }

        const result = await response.json();

        goalsList.replaceChildren();

        if (!result.goals || result.goals.length === 0) {
            goalsList.textContent = 'No goals available.';
            return;
        }

        result.goals.forEach((goal) => {
            const goalItem = document.createElement('div');

            const goalName = document.createElement('h4');
            goalName.textContent = goal.goal_name;

            const currentAmount = Number(goal.current_amount);
            const targetAmount = Number(goal.target_amount);

            const amountText = document.createElement('p');
            amountText.textContent =
                `$${currentAmount.toFixed(2)} saved of $${targetAmount.toFixed(2)}`;

            const progress = document.createElement('p');

            let percentage = (currentAmount / targetAmount) * 100;
            percentage = Math.min(percentage, 100);

            progress.textContent = `Progress: ${percentage.toFixed(0)}%`;

            goalItem.appendChild(goalName);
            goalItem.appendChild(amountText);
            goalItem.appendChild(progress);

            goalsList.appendChild(goalItem);
        });

    } catch (error) {
        console.error('Error loading savings goals:', error);
        goalsList.textContent = 'Unable to load savings goals.';
    }
}

loadSavingsGoals();

// Monthly Budget Form
const budgetForm = document.getElementById("budget-form");
const budgetCategory = document.getElementById("budget-category");
const budgetAmount = document.getElementById("budget-amount");
const budgetMonth = document.getElementById("budget-month");
const budgetMessage = document.getElementById("budget-message");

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
