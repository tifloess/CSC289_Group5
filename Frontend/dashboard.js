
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
        const response = await fetch(
            `/api/dashboard-summary?userId=${userId}`
        );

        if (!response.ok) {
            throw new Error("Could not retrieve dashboard summary.");
        }

        const summary = await response.json();

        const monthlyBudget = Number(summary.monthlyBudget) || 0;
        const totalSpent = Number(summary.totalSpent) || 0;

        // Calculate the remaining monthly budget.
        const budgetRemaining = monthlyBudget - totalSpent;

        const budgetUsedPercentage = monthlyBudget > 0
            ? (totalSpent / monthlyBudget) * 100
            : 0;

        const isOverBudget = budgetRemaining < 0;

        // Update the existing dashboard summary cards.
        if (monthlyBudgetElement) {
            monthlyBudgetElement.textContent =
                formatCurrency(monthlyBudget);
        }

        if (totalSpendElement) {
            totalSpendElement.textContent =
                formatCurrency(totalSpent);
        }

        // Remaining now uses the monthly budget calculation.
        if (remainingElement) {
            remainingElement.textContent =
                formatCurrency(budgetRemaining);
        }

        if (averageDailySpendElement) {
            averageDailySpendElement.textContent =
                formatCurrency(Number(summary.averageDailySpend) || 0);
        }

        // Update the Spending vs. Budget section.
        if (budgetSpentElement) {
            budgetSpentElement.textContent =
                formatCurrency(totalSpent);
        }

        if (summary.monthlyBudget > 0) {
            // Display the remaining monthly budget.
            if (budgetRemainingElement) {
                budgetRemainingElement.textContent =
                    formatCurrency(budgetRemaining);
            }

            if (budgetUsedPercentageElement) {
                budgetUsedPercentageElement.textContent =
                    `${budgetUsedPercentage.toFixed(0)}%`;
            }

            if (budgetProgressElement) {
                const progress = Math.min(
                    Math.max(budgetUsedPercentage, 0),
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
                    budgetProgressElement.style.backgroundColor = "green";
                }
            }

            if (budgetAlertElement) {
                if (isOverBudget) {
                    budgetAlertElement.textContent =
                        `Warning: You are ${formatCurrency(
                            Math.abs(budgetRemaining)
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
                budgetProgressElement.style.backgroundColor = "green";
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

// Retrieve and display spending warnings.
async function loadSpendingWarnings() {
    const warningsList = document.getElementById(
        "spending-warnings-list"
    );

    if (!warningsList) {
        return;
    }

    warningsList.textContent = "Loading spending warnings...";

    try {
        const response = await fetch(
            `http://localhost:3000/api/spending-warnings?userId=${userId}`
        );

        if (!response.ok) {
            throw new Error("Could not retrieve spending warnings.");
        }

        const result = await response.json();

        warningsList.replaceChildren();

        if (!result.warnings || result.warnings.length === 0) {
            warningsList.textContent =
                "No category budgets found for this month.";
            return;
        }

        result.warnings.forEach((warning) => {
            const warningCard = document.createElement("div");

            warningCard.style.padding = "15px";
            warningCard.style.border = "1px solid green";
            warningCard.style.borderRadius = "8px";
            warningCard.style.backgroundColor = "white";

            let warningColor = "forestgreen";

            if (warning.status === "Approaching limit") {
                warningColor = "orange";
            } else if (warning.status === "Over budget") {
                warningColor = "red";
            }

            const categoryName = document.createElement("h4");
            categoryName.textContent = warning.categoryName;

            const spendingDetails = document.createElement("p");
            spendingDetails.textContent =
                `${formatCurrency(warning.totalSpent)} spent of ` +
                `${formatCurrency(warning.budgetAmount)}`;

            const remainingDetails = document.createElement("p");
            remainingDetails.textContent =
                warning.remaining >= 0
                    ? `${formatCurrency(warning.remaining)} remaining`
                    : `${formatCurrency(Math.abs(warning.remaining))} over budget`;

            const percentageDetails = document.createElement("p");
            percentageDetails.textContent =
                `${warning.percentage}% of budget used`;

            const status = document.createElement("p");
            status.textContent = warning.status;
            status.style.color = warningColor;
            status.style.fontWeight = "bold";

            const progressBarBackground = document.createElement("div");
            progressBarBackground.style.width = "100%";
            progressBarBackground.style.height = "12px";
            progressBarBackground.style.backgroundColor = "lightgray";
            progressBarBackground.style.borderRadius = "10px";
            progressBarBackground.style.overflow = "hidden";

            const progressBar = document.createElement("div");
            progressBar.style.width =
                `${Math.min(warning.percentage, 100)}%`;
            progressBar.style.height = "100%";
            progressBar.style.backgroundColor = warningColor;
            progressBar.style.borderRadius = "10px";

            progressBarBackground.appendChild(progressBar);

            warningCard.append(
                categoryName,
                spendingDetails,
                remainingDetails,
                percentageDetails,
                progressBarBackground,
                status
            );

            warningsList.appendChild(warningCard);
        });

    } catch (error) {
        console.error("Error loading spending warnings:", error);

        warningsList.textContent =
            "Unable to load spending warnings. Check the API server.";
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
loadSpendingWarnings();

// Load Dashboard charts.
const currentDate = new Date();
const currentMonth = currentDate.getMonth();
const currentYear = currentDate.getFullYear();

// Store transactions retrieved from PostgreSQL.
let savedTransactions = [];

// Calculate monthly income and expenses.
function loadMonthlyOverview() {
    const monthlyTransactions = savedTransactions.filter(transaction => {
        const date = new Date(transaction.transaction_date);

        return (
            date.getMonth() === currentMonth &&
            date.getFullYear() === currentYear
        );
    });

    const income = monthlyTransactions
        .filter(transaction => transaction.transaction_type === "Income")
        .reduce((total, transaction) =>
            total + Number(transaction.amount), 0);

    const expenses = monthlyTransactions
        .filter(transaction => transaction.transaction_type === "Expense")
        .reduce((total, transaction) =>
            total + Number(transaction.amount), 0);

    const net = income - expenses;

    const incomeElement = document.getElementById("monthly-income");
    const expensesElement = document.getElementById("monthly-expenses");
    const netElement = document.getElementById("monthly-net");

    if (incomeElement) {
        incomeElement.textContent = formatCurrency(income);
    }

    if (expensesElement) {
        expensesElement.textContent = formatCurrency(expenses);
    }

    if (netElement) {
        netElement.textContent = formatCurrency(net);
    }
}

// Create pie chart showing expenses by category.
function loadCategoryChart() {
    const chartElement = document.getElementById("category-chart");

    if (!chartElement) {
        return;
    }

    const expenses = savedTransactions.filter(
        transaction => transaction.transaction_type === "Expense"
    );

    const categories = {};

    expenses.forEach(transaction => {
        const category =
            transaction.category_name || "Uncategorized";

        if (!categories[category]) {
            categories[category] = 0;
        }

        categories[category] += Number(transaction.amount);
    });

    new Chart(chartElement, {
        type: "pie",

        data: {
            labels: Object.keys(categories),

            datasets: [{
                data: Object.values(categories),
                backgroundColor: [
                    "forestgreen",
                    "yellowgreen",
                    "lightgreen",
                    "darkseagreen",
                    "teal"
                ]
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false
        }
    });
}

// Create line chart showing spending over six months.
function loadMonthlySpendingChart() {
    const chartElement = document.getElementById("monthly-spending-chart");

    if (!chartElement) {
        return;
    }

    const months = [];
    const spending = [];

    for (let i = 5; i >= 0; i--) {
        const date = new Date(currentYear, currentMonth - i, 1);

        months.push(date.toLocaleDateString("en-US", {
            month: "short"
        }));

        const month = date.getMonth();
        const year = date.getFullYear();

        const monthlyTotal = savedTransactions
            .filter(transaction => {
                const transactionDate = new Date(
                    transaction.transaction_date
                );

                return (
                    transaction.transaction_type === "Expense" &&
                    transactionDate.getMonth() === month &&
                    transactionDate.getFullYear() === year
                );
            })
            .reduce((total, transaction) =>
                total + Number(transaction.amount), 0);

        spending.push(monthlyTotal);
    }

    new Chart(chartElement, {
        type: "line",

        data: {
            labels: months,

            datasets: [{
                label: "Monthly Spending",
                data: spending,
                borderColor: "green",
                backgroundColor: "lightgreen",
                fill: true,
                tension: 0.3
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}

// Load the dashboard charts and recent transactions.
loadRecentTransactions();
loadSavingsGoals();
