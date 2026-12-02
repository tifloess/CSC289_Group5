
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

// Retrieve and display dashboard summary calculations.
async function loadDashboardSummary() {
    try {
        const response = await fetch(
            `http://localhost:3000/api/dashboard-summary?userId=${userId}`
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

        if (monthlyBudget > 0) {

            // Display the remaining monthly budget.
            if (budgetRemainingElement) {
                budgetRemainingElement.textContent =
                    formatCurrency(budgetRemaining);
            }

            // Display the percentage of the budget used.
            if (budgetUsedPercentageElement) {
                budgetUsedPercentageElement.textContent =
                    `${budgetUsedPercentage.toFixed(0)}%`;
            }

            // Update the progress bar.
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
                if (isOverBudget) {
                    budgetProgressElement.style.backgroundColor = "red";
                } else {
                    budgetProgressElement.style.backgroundColor = "green";
                }
            }

            // Display an appropriate budget message.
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
            `http://localhost:3000/api/transactions?userId=${userId}`
        );

        if (!response.ok) {
            throw new Error("Could not retrieve transactions.");
        }

        const result = await response.json();

        // Store transactions retrieved from the database.
        savedTransactions = result.transactions || [];

        // Display the most recent 10 transactions.
        const transactions = savedTransactions.slice(0, 10);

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

            // Display the category name returned by the API.
            categoryCell.textContent =
                transaction.category_name || "Uncategorized";

            const amount = Number(transaction.amount);
            const sign =
                transaction.transaction_type === "Income" ? "+" : "-";

            amountCell.textContent =
                `${sign}${formatCurrency(amount)}`;
        });

        // Load charts using saved database transactions.
        loadMonthlyOverview();
        loadCategoryChart();
        loadMonthlySpendingChart();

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
