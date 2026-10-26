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
            `/api/dashboard-summary?userId=${userId}`
        );

        if (!response.ok) {
            throw new Error("Could not retrieve dashboard summary.");
        }

        const summary = await response.json();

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
    } catch (error) {
        console.error("Error loading dashboard summary:", error);

        const summaryElements = [
            monthlyBudgetElement,
            totalSpendElement,
            remainingElement,
            averageDailySpendElement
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