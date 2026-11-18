
// ==========================================
// SAVINGS GOALS
// ==========================================

// Get the HTML element where the goals will be displayed.
const goalsList = document.getElementById("goals-list");

// Retrieve and display the logged-in user's saved goals.
async function loadGoals() {
    try {
        const response = await fetch("/api/goals", {
            credentials: "same-origin"
        });

        // Redirect to login if the user is not authenticated.
        if (response.status === 401) {
            window.location.href = "index.html";
            return;
        }

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Unable to load savings goals.");
        }

        // Remove any existing goals from the list.
        goalsList.innerHTML = "";

        // Display a message if the user has no saved goals.
        if (!result.goals || result.goals.length === 0) {
            const message = document.createElement("li");
            message.textContent = "You don't have any savings goals yet.";
            goalsList.appendChild(message);
            return;
        }

        // Create a list entry for each saved goal.
        result.goals.forEach((goal) => {
            const listItem = document.createElement("li");

            const goalName = document.createElement("strong");
            goalName.textContent = goal.goal_name;

            const goalDetails = document.createElement("p");

            const targetAmount = Number(goal.target_amount).toLocaleString(
                "en-US",
                {
                    style: "currency",
                    currency: "USD"
                }
            );

            const currentAmount = Number(goal.current_amount).toLocaleString(
                "en-US",
                {
                    style: "currency",
                    currency: "USD"
                }
            );

            goalDetails.textContent =
                `Target: ${targetAmount} | Saved: ${currentAmount}`;

            listItem.appendChild(goalName);
            listItem.appendChild(goalDetails);

            if (goal.goal_category) {
                const category = document.createElement("p");
                category.textContent = `Category: ${goal.goal_category}`;
                listItem.appendChild(category);
            }

            if (goal.target_date) {
                const targetDate = document.createElement("p");

                // Use the date portion to avoid timezone display problems.
                const dateOnly = String(goal.target_date).split("T")[0];
                const dateParts = dateOnly.split("-");

                targetDate.textContent =
                    `Target Date: ${dateParts[1]}/${dateParts[2]}/${dateParts[0]}`;

                listItem.appendChild(targetDate);
            }

            goalsList.appendChild(listItem);
        });

    } catch (error) {
        console.error("Error loading goals:", error);
        goalsList.innerHTML = "<li>Unable to load savings goals.</li>";
    }
}


// ==========================================
// MONTHLY BUDGETS
// ==========================================

// Get the budget form and its HTML elements.
const budgetForm = document.getElementById("budget-form");
const budgetCategory = document.getElementById("budget-category");
const budgetAmount = document.getElementById("budget-amount");
const budgetsList = document.getElementById("budgets-list");
const budgetMessage = document.getElementById("budget-message");
const budgetPeriod = document.getElementById("budget-period");


// Display the current month and year.
function displayBudgetPeriod() {
    const today = new Date();

    const monthYear = today.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric"
    });

    budgetPeriod.textContent = `Budget Period: ${monthYear}`;
}


// Load the logged-in user's categories into the dropdown.
async function loadCategories() {
    try {
        const response = await fetch("/api/categories", {
            credentials: "same-origin"
        });

        if (response.status === 401) {
            window.location.href = "index.html";
            return;
        }

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Unable to load categories.");
        }

        // Clear the dropdown before adding categories.
        budgetCategory.innerHTML = "";

        // Add the default selection.
        const defaultOption = document.createElement("option");
        defaultOption.value = "";
        defaultOption.textContent = "Select a category";
        budgetCategory.appendChild(defaultOption);

        // Add each category returned by the database.
        result.categories.forEach((category) => {
            const option = document.createElement("option");

            option.value = category.category_id;
            option.textContent = category.category_name;

            budgetCategory.appendChild(option);
        });

    } catch (error) {
        console.error("Error loading categories:", error);

        budgetCategory.innerHTML =
            '<option value="">Unable to load categories</option>';

        budgetMessage.textContent = error.message;
    }
}


// Load and display the user's saved monthly budgets.
async function loadBudgets() {
    try {
        const response = await fetch("/api/budgets", {
            credentials: "same-origin"
        });

        if (response.status === 401) {
            window.location.href = "index.html";
            return;
        }

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Unable to load budgets.");
        }

        // Clear the existing budget list.
        budgetsList.innerHTML = "";

        // Show a message if no budgets have been saved.
        if (!result.budgets || result.budgets.length === 0) {
            const message = document.createElement("li");
            message.textContent = "No monthly budgets have been saved yet.";

            budgetsList.appendChild(message);
            return;
        }

        // Display each saved budget.
        result.budgets.forEach((budget) => {
            const listItem = document.createElement("li");

            const categoryName = document.createElement("strong");
            categoryName.textContent = budget.category_name;

            const amount = Number(budget.budget_amount).toLocaleString(
                "en-US",
                {
                    style: "currency",
                    currency: "USD"
                }
            );

            const budgetDetails = document.createElement("p");
            budgetDetails.textContent = `Monthly Budget: ${amount}`;

            listItem.appendChild(categoryName);
            listItem.appendChild(budgetDetails);

            budgetsList.appendChild(listItem);
        });

    } catch (error) {
        console.error("Error loading budgets:", error);

        budgetsList.innerHTML =
            "<li>Unable to load monthly budgets.</li>";
    }
}


// Save a new monthly budget or update an existing one.
budgetForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    budgetMessage.textContent = "";

    const categoryId = Number(budgetCategory.value);
    const amount = Number(budgetAmount.value);

    // Basic validation before sending information to the server.
    if (!categoryId || !Number.isInteger(categoryId)) {
        budgetMessage.textContent = "Please select a category.";
        return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
        budgetMessage.textContent =
            "Please enter a budget amount greater than zero.";
        return;
    }

    // Information sent to the server.
    const budget = {
        categoryId: categoryId,
        budgetAmount: amount
    };

    try {
        const response = await fetch("/api/budgets", {
            method: "POST",
            credentials: "same-origin",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(budget)
        });

        if (response.status === 401) {
            window.location.href = "index.html";
            return;
        }

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.error || "Unable to save monthly budget."
            );
        }

        // Display a successful save message.
        budgetMessage.textContent =
            "Monthly budget saved successfully!";

        // Clear the amount field.
        budgetAmount.value = "";

        // Refresh the list to show the saved budget.
        await loadBudgets();

    } catch (error) {
        console.error("Error saving budget:", error);
        budgetMessage.textContent = "Error: " + error.message;
    }
});


// ==========================================
// PAGE INITIALIZATION
// ==========================================

// Load the information when the Manage page opens.
displayBudgetPeriod();
loadGoals();
loadCategories();
loadBudgets();
