
const form = document.getElementById("transaction-form");
const message = document.getElementById("message");
const cancelButton = document.getElementById("cancel-button");
const loadTransactionsButton = document.getElementById("load-transactions-button");
const transactionsList = document.getElementById("transactions-list");
const categorySelect = document.getElementById("categoryId");

let editingTransactionId = null;
let availableCategories = [];

// Redirect to login if the user is not authenticated.
function handleAuthentication(response) {
    if (response.status === 401) {
        window.location.href = "index.html";
        return false;
    }

    return true;
}

// Set today's date as the default transaction date.
function setTodayDate() {
    const today = new Date();
    const localDate = new Date(
        today.getTime() - today.getTimezoneOffset() * 60000
    ).toISOString().slice(0, 10);

    document.getElementById("transactionDate").value = localDate;
}

// Load categories belonging to the logged-in user.
async function loadCategories() {
    categorySelect.disabled = true;
    categorySelect.replaceChildren();

    const loadingOption = document.createElement("option");
    loadingOption.value = "";
    loadingOption.textContent = "Loading categories...";
    categorySelect.appendChild(loadingOption);

    try {
        const response = await fetch("/api/categories", {
            credentials: "same-origin"
        });

        if (!handleAuthentication(response)) {
            return false;
        }

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Unable to load categories.");
        }

        availableCategories = result.categories || [];
        categorySelect.replaceChildren();

        if (availableCategories.length === 0) {
            const option = document.createElement("option");
            option.value = "";
            option.textContent = "No categories available";
            categorySelect.appendChild(option);

            message.textContent =
                "No categories were found for your account.";

            return false;
        }

        const placeholder = document.createElement("option");
        placeholder.value = "";
        placeholder.textContent = "Select a category";
        categorySelect.appendChild(placeholder);

        availableCategories.forEach((category) => {
            const option = document.createElement("option");

            option.value = category.category_id;
            option.textContent = category.category_name;

            categorySelect.appendChild(option);
        });

        categorySelect.disabled = false;

        return true;

    } catch (error) {
        categorySelect.replaceChildren();

        const option = document.createElement("option");
        option.value = "";
        option.textContent = "Unable to load categories";
        categorySelect.appendChild(option);

        message.textContent = "Error: " + error.message;

        return false;
    } finally {
        if (availableCategories.length === 0) {
            categorySelect.disabled = true;
        }
    }
}

// Reset the form and return to add mode.
function resetTransactionForm() {
    form.reset();
    editingTransactionId = null;

    document.querySelector("#transaction-form button[type='submit']")
        .textContent = "Save Transaction";

    document.querySelector("h2").textContent = "Add Transaction";

    // Select the first available category instead of using a hardcoded ID.
    if (availableCategories.length > 0) {
        categorySelect.value = String(
            availableCategories[0].category_id
        );
    }

    setTodayDate();
}

// Return to the dashboard when Cancel is clicked.
cancelButton.addEventListener("click", () => {
    window.location.href = "dashboard.html";
});

// Delete a transaction after user confirmation.
async function deleteTransaction(transactionId) {
    const confirmed = window.confirm(
        "Are you sure you want to delete this transaction? This action cannot be undone."
    );

    if (!confirmed) {
        return;
    }

    message.textContent = "Deleting transaction...";

    try {
        const response = await fetch(
            `/api/transactions/${transactionId}`,
            {
                method: "DELETE",
                credentials: "same-origin"
            }
        );

        if (!handleAuthentication(response)) {
            return;
        }

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.error || "Unable to delete transaction."
            );
        }

        // If the deleted transaction was being edited, reset the form.
        if (Number(editingTransactionId) === Number(transactionId)) {
            resetTransactionForm();
        }

        message.textContent =
            result.message || "Transaction deleted successfully.";

        await loadTransactions();

    } catch (error) {
        message.textContent = "Error: " + error.message;
    }
}

// Load saved transactions and display Edit and Delete buttons.
async function loadTransactions() {
    transactionsList.textContent = "Loading transactions...";

    try {
        const response = await fetch("/api/transactions", {
            credentials: "same-origin"
        });

        if (!handleAuthentication(response)) {
            return;
        }

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Unable to load transactions.");
        }

        transactionsList.replaceChildren();

        if (!result.transactions || result.transactions.length === 0) {
            transactionsList.textContent = "No transactions found.";
            return;
        }

        result.transactions.forEach((transaction) => {
            const item = document.createElement("div");
            item.style.borderBottom = "1px solid #ccc";
            item.style.padding = "12px 0";

            const details = document.createElement("p");
            const date = String(transaction.transaction_date).slice(0, 10);
            const amount = Number(transaction.amount).toFixed(2);

            const category = availableCategories.find(
                item => Number(item.category_id) ===
                    Number(transaction.category_id)
            );

            const categoryName = category
                ? category.category_name
                : "Unknown category";

            details.textContent =
                `${date} | ${transaction.description} | ` +
                `${transaction.transaction_type} | $${amount} | ` +
                `${categoryName}`;

            // Edit button.
            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.textContent = "Edit";
            editButton.style.width = "auto";

            editButton.addEventListener("click", () => {
                editTransaction(transaction);
            });

            // Delete button.
            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.textContent = "Delete";
            deleteButton.style.width = "auto";
            deleteButton.style.marginLeft = "8px";

            deleteButton.addEventListener("click", () => {
                deleteTransaction(transaction.transaction_id);
            });

            // Display both buttons beside the transaction.
            item.append(details, editButton, deleteButton);
            transactionsList.appendChild(item);
        });

    } catch (error) {
        transactionsList.textContent = "Error: " + error.message;
    }
}

// Load a selected transaction into the form.
function editTransaction(transaction) {
    editingTransactionId = transaction.transaction_id;

    categorySelect.value = String(transaction.category_id);

    document.getElementById("description").value = transaction.description;
    document.getElementById("amount").value =
        Number(transaction.amount).toFixed(2);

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

    const selectedCategoryId = categorySelect.value;

    if (!selectedCategoryId) {
        message.textContent = "Please select a category.";
        return;
    }

    message.textContent = editingTransactionId === null
        ? "Saving transaction..."
        : "Updating transaction...";

    // The server gets the user's ID from the login session.
    const transaction = {
        categoryId: Number(selectedCategoryId),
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
            credentials: "same-origin",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(transaction)
        });

        if (!handleAuthentication(response)) {
            return;
        }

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

// Load categories before loading transactions.
async function initializeTransactionPage() {
    setTodayDate();

    const categoriesLoaded = await loadCategories();

    if (categoriesLoaded) {
        resetTransactionForm();
        await loadTransactions();
    } else {
        transactionsList.textContent =
            "Transactions cannot be loaded until categories are available.";
    }
}

initializeTransactionPage();
