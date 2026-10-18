

const form = document.getElementById("transaction-form");
const message = document.getElementById("message");
const cancelButton = document.getElementById("cancel-button");
const loadTransactionsButton = document.getElementById("load-transactions-button");
const transactionsList = document.getElementById("transactions-list");

let editingTransactionId = null;

// Set today's date as the default transaction date.
function setTodayDate() {
    const today = new Date();
    const localDate = new Date(
        today.getTime() - today.getTimezoneOffset() * 60000
    ).toISOString().slice(0, 10);

    document.getElementById("transactionDate").value = localDate;
}

// Reset the form and return to add mode.
function resetTransactionForm() {
    form.reset();
    editingTransactionId = null;

    document.querySelector("#transaction-form button[type='submit']")
        .textContent = "Save Transaction";

    document.querySelector("h2").textContent = "Add Transaction";

    document.getElementById("userId").value = "6";
    document.getElementById("categoryId").value = "6";
    setTodayDate();
}

// Return to the dashboard when Cancel is clicked.
cancelButton.addEventListener("click", () => {
    window.location.href = "dashboard.html";
});

// Load saved transactions and display an Edit button for each.
async function loadTransactions() {
    const userId = Number(document.getElementById("userId").value);

    transactionsList.textContent = "Loading transactions...";

    try {
        const response = await fetch(
            `/api/transactions?userId=${encodeURIComponent(userId)}`
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Unable to load transactions.");
        }

        transactionsList.replaceChildren();

        if (!result.transactions || result.transactions.length === 0) {
            transactionsList.textContent = "No transactions found for this user.";
            return;
        }

        result.transactions.forEach((transaction) => {
            const item = document.createElement("div");
            item.style.borderBottom = "1px solid #ccc";
            item.style.padding = "12px 0";

            const details = document.createElement("p");
            const date = String(transaction.transaction_date).slice(0, 10);
            const amount = Number(transaction.amount).toFixed(2);

            details.textContent =
                `${date} | ${transaction.description} | ` +
                `${transaction.transaction_type} | $${amount} | ` +
                `Category ${transaction.category_id}`;

            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.textContent = "Edit";
            editButton.style.width = "auto";

            editButton.addEventListener("click", () => {
                editTransaction(transaction);
            });

            item.append(details, editButton);
            transactionsList.appendChild(item);
        });
    } catch (error) {
        transactionsList.textContent = "Error: " + error.message;
    }
}

// Load a selected transaction into the form.
function editTransaction(transaction) {
    editingTransactionId = transaction.transaction_id;

    document.getElementById("userId").value = transaction.user_id;
    document.getElementById("categoryId").value = transaction.category_id;
    document.getElementById("description").value = transaction.description;
    document.getElementById("amount").value = Number(transaction.amount).toFixed(2);
    document.getElementById("transactionDate").value =
        String(transaction.transaction_date).slice(0, 10);
    document.getElementById("transactionType").value =
        transaction.transaction_type;
    document.getElementById("source").value = transaction.source || "";
    document.getElementById("note").value = transaction.note || "";

    document.querySelector("#transaction-form button[type='submit']")
        .textContent = "Update Transaction";

    document.querySelector("h2").textContent = "Edit Transaction";

    message.textContent =
        `Editing transaction #${transaction.transaction_id}. Make your changes and click Update Transaction.`;

    form.scrollIntoView({ behavior: "smooth", block: "start" });
}

// Save a new transaction or update the selected transaction.
form.addEventListener("submit", async (event) => {
    event.preventDefault();

    message.textContent = editingTransactionId === null
        ? "Saving transaction..."
        : "Updating transaction...";

    const transaction = {
        userId: Number(document.getElementById("userId").value),
        categoryId: Number(document.getElementById("categoryId").value),
        description: document.getElementById("description").value.trim(),
        amount: Number(document.getElementById("amount").value),
        transactionDate: document.getElementById("transactionDate").value,
        transactionType: document.getElementById("transactionType").value,
        source: document.getElementById("source").value.trim(),
        note: document.getElementById("note").value.trim()
    };

    const isEditing = editingTransactionId !== null;
    const url = isEditing
        ? `/api/transactions/${editingTransactionId}`
        : "/api/transactions";

    try {
        const response = await fetch(url, {
            method: isEditing ? "PUT" : "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(transaction)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.error ||
                (isEditing
                    ? "Unable to update transaction."
                    : "Unable to save transaction.")
            );
        }

        message.textContent = result.message;

        resetTransactionForm();
        await loadTransactions();
    } catch (error) {
        message.textContent = "Error: " + error.message;
    }
});

// Refresh the transaction list when requested.
loadTransactionsButton.addEventListener("click", loadTransactions);

// Load the transaction list when the page opens.
setTodayDate();
loadTransactions();
