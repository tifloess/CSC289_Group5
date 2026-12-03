
const addButton = document.getElementById("add");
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

// Format numbers as US dollar amounts.
function formatCurrency(amount) {
    return Number(amount || 0).toLocaleString("en-US", {
        style: "currency",
        currency: "USD"
    });
}

// Redirect to login if the user is not authenticated.
function handleAuthentication(response) {
    if (response.status === 401) {
        window.location.href = "index.html";
        return false;
    }

    return true;
}

// Open the transaction form.
if (addButton) {
    addButton.addEventListener("click", () => {
        window.location.href = "transactions.html";
    });
}

// Display information inside one of the dashboard panels.
function displayPanelContent(panel, contentId, lines) {
    if (!panel) {
        return;
    }

    let content = document.getElementById(contentId);

    if (!content) {
        content = document.createElement("div");
        content.id = contentId;
        panel.appendChild(content);
    }

    content.innerHTML = "";

    lines.forEach((line) => {
        const paragraph = document.createElement("p");
        paragraph.textContent = line;
        content.appendChild(paragraph);
    });
}

// Retrieve and display dashboard summary calculations.
async function loadDashboardSummary() {
    try {
        const response = await fetch("/api/dashboard-summary", {
            credentials: "same-origin"
        });

        if (!handleAuthentication(response)) {
            return;
        }

        if (!response.ok) {
            throw new Error("Could not retrieve dashboard summary.");
        }

        const summary = await response.json();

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
            if (budgetRemainingElement) {
                budgetRemainingElement.textContent =
                    formatCurrency(summary.budgetRemaining);
            }

            if (budgetUsedPercentageElement) {
                budgetUsedPercentageElement.textContent =
                    `${summary.budgetUsedPercentage}%`;
            }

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

                if (summary.isOverBudget) {
                    budgetProgressElement.style.backgroundColor = "#dc3545";
                } else {
                    budgetProgressElement.style.backgroundColor = "#4caf50";
                }
            }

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

        // Populate the Monthly Overview panel.
        const monthlyPanel = document.querySelector(".monthly");

        displayPanelContent(
            monthlyPanel,
            "monthly-overview-content",
            [
                `Monthly Income: ${formatCurrency(summary.monthlyIncome)}`,
                `Monthly Expenses: ${formatCurrency(summary.totalSpent)}`,
                `Remaining Balance: ${formatCurrency(summary.remaining)}`
            ]
        );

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
        const response = await fetch("/api/transactions", {
            credentials: "same-origin"
        });

        if (!handleAuthentication(response)) {
            return;
        }

        if (!response.ok) {
            throw new Error("Could not retrieve transactions.");
        }

        const result = await response.json();
        const allTransactions = result.transactions || [];

        // Display the most recent 10 transactions.
        const transactions = allTransactions.slice(0, 10);

        if (transactions.length === 0) {
            const row = transactionTableBody.insertRow();
            const cell = row.insertCell();
            cell.colSpan = 4;
            cell.textContent = "No transactions found.";
        } else {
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

                // Display the category name returned by the API.
                categoryCell.textContent =
                    transaction.category_name || "Uncategorized";

                const amount = Number(transaction.amount);
                const sign =
                    transaction.transaction_type === "Income" ? "+" : "-";

                amountCell.textContent =
                    `${sign}${formatCurrency(amount)}`;
            });
        }

        // Calculate expenses by category for the current month.
        const today = new Date();
        const currentMonth = today.getMonth();
        const currentYear = today.getFullYear();

        const categoryTotals = {};

        allTransactions.forEach((transaction) => {
            const transactionDate = new Date(
                transaction.transaction_date
            );

            const isCurrentMonth =
                transactionDate.getMonth() === currentMonth &&
                transactionDate.getFullYear() === currentYear;

            if (
                isCurrentMonth &&
                transaction.transaction_type === "Expense"
            ) {
                const category =
                    transaction.category_name || "Uncategorized";

                categoryTotals[category] =
                    (categoryTotals[category] || 0) +
                    Number(transaction.amount);
            }
        });

        // Sort categories from highest spending to lowest spending.
        const sortedCategories = Object.entries(categoryTotals)
            .sort((a, b) => b[1] - a[1]);

        const categoryLines = sortedCategories.length > 0
            ? sortedCategories.map(([category, amount]) =>
                `${category}: ${formatCurrency(amount)}`
            )
            : ["No expenses recorded this month."];

        // Populate the By Category panel.
        const categoryPanel = document.querySelector(".category");

        displayPanelContent(
            categoryPanel,
            "category-overview-content",
            categoryLines
        );

    } catch (error) {
        console.error("Error loading transactions:", error);

        const row = transactionTableBody.insertRow();
        const cell = row.insertCell();
        cell.colSpan = 4;
        cell.textContent =
            "Unable to load transactions. Check the API server.";
    }
}

// Retrieve and display savings goals.
async function loadSavingsGoals() {
    const goalsPanel = document.querySelector(".goals");

    if (!goalsPanel) {
        return;
    }

    try {
        const response = await fetch("/api/goals", {
            credentials: "same-origin"
        });

        if (!handleAuthentication(response)) {
            return;
        }

        if (!response.ok) {
            throw new Error("Could not retrieve savings goals.");
        }

        const result = await response.json();
        const goals = result.goals || [];

        // Remove any previous goal display.
        const existingContent = document.getElementById(
            "savings-goals-content"
        );

        if (existingContent) {
            existingContent.remove();
        }

        const goalsContent = document.createElement("div");
        goalsContent.id = "savings-goals-content";

        if (goals.length === 0) {
            const message = document.createElement("p");
            message.textContent = "No savings goals yet.";
            goalsContent.appendChild(message);
        }

        goals.forEach((goal) => {
            const currentAmount = Number(goal.current_amount || 0);
            const targetAmount = Number(goal.target_amount || 0);

            const percentage = targetAmount > 0
                ? Math.min(
                    Math.max((currentAmount / targetAmount) * 100, 0),
                    100
                )
                : 0;

            const goalContainer = document.createElement("div");
            goalContainer.style.marginBottom = "20px";

            const name = document.createElement("h4");
            name.textContent = goal.goal_name;

            const category = document.createElement("p");
            category.textContent =
                `Category: ${goal.goal_category || "Other"}`;

            const amounts = document.createElement("p");
            amounts.textContent =
                `Saved: ${formatCurrency(currentAmount)} / ` +
                `${formatCurrency(targetAmount)}`;

            const progress = document.createElement("p");
            progress.textContent =
                `${percentage.toFixed(1)}% complete`;

            const progressBar = document.createElement("div");
            progressBar.style.width = "100%";
            progressBar.style.height = "12px";
            progressBar.style.backgroundColor = "#e0e0e0";
            progressBar.style.borderRadius = "6px";
            progressBar.style.overflow = "hidden";

            const progressFill = document.createElement("div");
            progressFill.style.width = `${percentage}%`;
            progressFill.style.height = "100%";
            progressFill.style.backgroundColor = "#4caf50";
            progressFill.style.borderRadius = "6px";

            progressBar.appendChild(progressFill);

            // Format the target date without timezone conversion.
            const targetDate = document.createElement("p");

            if (goal.target_date) {
                const dateParts = String(goal.target_date)
                    .slice(0, 10)
                    .split("-");

                if (dateParts.length === 3) {
                    const [year, month, day] = dateParts;

                    targetDate.textContent =
                        `Target Date: ${month}/${day}/${year}`;
                } else {
                    targetDate.textContent = "Invalid target date.";
                }
            } else {
                targetDate.textContent = "No target date set.";
            }

            goalContainer.appendChild(name);
            goalContainer.appendChild(category);
            goalContainer.appendChild(amounts);
            goalContainer.appendChild(progress);
            goalContainer.appendChild(progressBar);
            goalContainer.appendChild(targetDate);

            goalsContent.appendChild(goalContainer);
        });

        // Insert goal information before the Add Goal button.
        const addGoalButton = document.getElementById("add-goal");

        if (addGoalButton) {
            goalsPanel.insertBefore(goalsContent, addGoalButton);
        } else {
            goalsPanel.appendChild(goalsContent);
        }

    } catch (error) {
        console.error("Error loading savings goals:", error);

        const message = document.createElement("p");
        message.textContent = "Unable to load savings goals.";

        goalsPanel.appendChild(message);
    }
}

// Load dashboard calculations, transactions, and savings goals.
loadDashboardSummary();
loadRecentTransactions();
loadSavingsGoals();
