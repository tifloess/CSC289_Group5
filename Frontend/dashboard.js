
const addButton = document.getElementById("add");
const setBudgetButton = document.getElementById("set");
let currentMonthlyBudget = 0;
const transactionTableBody = document.getElementById(
    "transaction-table-body"
);

// Dashboard summary elements.
const monthlyBudgetElement = document.getElementById("monthly-budget");
const totalSpendElement = document.getElementById("total-spend");
const remainingElement = document.getElementById("remaining");
const averageDailySpendElement = document.getElementById(
    "average-daily-spend"
);

// Spending vs. Budget elements.
const budgetSpentElement = document.getElementById("budget-spent");
const budgetRemainingElement = document.getElementById(
    "budget-remaining"
);
const budgetUsedPercentageElement = document.getElementById(
    "budget-used-percentage"
);
const budgetProgressElement = document.getElementById("budget-progress");
const budgetAlertElement = document.getElementById("budget-alert");

// Temporary user ID for integration testing.
// This will need to come from the authenticated user later.
const userId = 6;

// Format numbers as US dollar amounts.
function formatCurrency(amount) {
    return Number(amount).toLocaleString("en-US", {
        style: "currency",
        currency: "USD"
    });
}

// Open the transaction form.
if (addButton) {
    addButton.addEventListener("click", () => {
        window.location.href = "transactions.html";
    });
}

// Open the set budget prompt.
// Open the set budget prompt.
if (setBudgetButton) {
    setBudgetButton.addEventListener("click", async () => {
        const userInput = prompt(
            "Enter your monthly budget:",
            currentMonthlyBudget.toFixed(2)
        );

        // User clicked Cancel.
        if (userInput === null) {
            return;
        }

        const amount = Number(userInput.trim());

        if (userInput.trim() === "" || !Number.isFinite(amount) || amount < 0) {
            alert("Please enter a valid amount.");
            return;
        }

        try {
            const response = await fetch("/api/budgets", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ userId, monthlyBudget: amount })
            });

            if (!response.ok) {
                throw new Error("Failed to save budget.");
            }

            await loadDashboardSummary(); // refresh the cards and progress bar
        } catch (error) {
            console.error("Error saving budget:", error);
            alert("Could not save your budget. Please try again.");
        }
    });
}

// Retrieve and display dashboard summary calculations.
async function loadDashboardSummary() {
    try {
        const response = await fetch(
            `/api/dashboard-summary?userId=${userId}`
        );

        if (!response.ok) {
            const errorBody = await response.text();
            throw new Error(`Server returned ${response.status}: ${errorBody}`);
        }   

        const summary = await response.json();

        currentMonthlyBudget = summary.monthlyBudget;

        // Update the existing dashboard summary cards.
        if (monthlyBudgetElement) {
            monthlyBudgetElement.textContent =
                formatCurrency(summary.monthlyBudget);
        }

        if (totalSpendElement) {
            totalSpendElement.textContent =
                formatCurrency(summary.totalSpent);
        }

        if (remainingElement) {
            remainingElement.textContent =
                formatCurrency(summary.remaining);
        }

        if (averageDailySpendElement) {
            averageDailySpendElement.textContent =
                formatCurrency(summary.averageDailySpend);
        }

        // Update the Spending vs. Budget section.
        if (budgetSpentElement) {
            budgetSpentElement.textContent =
                formatCurrency(summary.totalSpent);
        }

        if (summary.monthlyBudget > 0) {
            // Display the remaining monthly budget.
            if (budgetRemainingElement) {
                budgetRemainingElement.textContent =
                    formatCurrency(summary.budgetRemaining);
            }

            // Display the percentage of the budget used.
            if (budgetUsedPercentageElement) {
                budgetUsedPercentageElement.textContent =
                    `${summary.budgetUsedPercentage}%`;
            }

            // Update the progress bar.
            if (budgetProgressElement) {
                const progress = Math.min(
                    Math.max(summary.budgetUsedPercentage, 0),
                    100
                );

                budgetProgressElement.style.width = `${progress}%`;

                budgetProgressElement.setAttribute(
                    "aria-valuenow",
                    progress
                );

                // Change the progress bar appearance if over budget.
                if (summary.isOverBudget) {
                    budgetProgressElement.style.backgroundColor = "#dc3545";
                } else {
                    budgetProgressElement.style.backgroundColor = "#4caf50";
                }
            }

            // Display an appropriate budget message.
            if (budgetAlertElement) {
                if (summary.isOverBudget) {
                    budgetAlertElement.textContent =
                        `Warning: You are ${formatCurrency(
                            Math.abs(summary.budgetRemaining)
                        )} over your monthly budget.`;
                } else {
                    budgetAlertElement.textContent =
                        "You are within your monthly budget.";
                }
            }
        } else {
            // Handle users who have not created a monthly budget.
            if (budgetRemainingElement) {
                budgetRemainingElement.textContent = "No budget set";
            }

            if (budgetUsedPercentageElement) {
                budgetUsedPercentageElement.textContent = "N/A";
            }

            if (budgetProgressElement) {
                budgetProgressElement.style.width = "0%";
                budgetProgressElement.setAttribute("aria-valuenow", "0");
            }

            if (budgetAlertElement) {
                budgetAlertElement.textContent =
                    "Set a monthly budget to track your spending.";
            }
        }
    } catch (error) {
        console.error("Error loading dashboard summary:", error);

        const summaryElements = [
            monthlyBudgetElement,
            totalSpendElement,
            remainingElement,
            averageDailySpendElement,
            budgetSpentElement,
            budgetRemainingElement,
            budgetUsedPercentageElement,
            budgetAlertElement
        ];

        summaryElements.forEach((element) => {
            if (element) {
                element.textContent = "Unable to load";
            }
        });
    }
}

// Retrieve and display saved transactions.
async function loadRecentTransactions() {
    if (!transactionTableBody) {
        return;
    }

    transactionTableBody.innerHTML = "";

    try {
        const response = await fetch(
            `/api/transactions?userId=${userId}`
        );

        if (!response.ok) {
            throw new Error("Could not retrieve transactions.");
        }

        const result = await response.json();

        // Display the most recent 10 transactions.
        const transactions = result.transactions.slice(0, 10);

        if (transactions.length === 0) {
            const row = transactionTableBody.insertRow();
            const cell = row.insertCell();
            cell.colSpan = 4;
            cell.textContent = "No transactions found.";
            return;
        }

        transactions.forEach((transaction) => {
            const row = transactionTableBody.insertRow();

            const dateCell = row.insertCell();
            const descriptionCell = row.insertCell();
            const categoryCell = row.insertCell();
            const amountCell = row.insertCell();

            dateCell.textContent = new Date(
                transaction.transaction_date
            ).toLocaleDateString();

            descriptionCell.textContent = transaction.description;

            // The current API returns category_id, not category_name.
            categoryCell.textContent = transaction.category_id;

            const amount = Number(transaction.amount);
            const sign =
                transaction.transaction_type === "Income" ? "+" : "-";

            amountCell.textContent =
                `${sign}${formatCurrency(amount)}`;
        });
    } catch (error) {
        console.error("Error loading transactions:", error);

        const row = transactionTableBody.insertRow();
        const cell = row.insertCell();
        cell.colSpan = 4;
        cell.textContent =
            "Unable to load transactions. Check the API server.";
    }
}

// Load dashboard calculations and recent transactions.
loadDashboardSummary();
loadRecentTransactions();
