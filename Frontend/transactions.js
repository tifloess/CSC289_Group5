
const form = document.getElementById("transaction-form");
const message = document.getElementById("message");
const cancelButton = document.getElementById("cancel-button");

// Set today's date as the default transaction date.
document.getElementById("transactionDate").value =
    new Date().toLocaleDateString("en-CA");

// Return to the dashboard when Cancel is clicked.
cancelButton.addEventListener("click", () => {
    window.location.href = "dashboard.html";
});

// Send the form data to the BudgetBuddy API.
form.addEventListener("submit", async (event) => {
    event.preventDefault();

    message.textContent = "Saving transaction...";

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

    try {
        const response = await fetch("/api/transactions", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(transaction)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Unable to save transaction.");
        }

        message.textContent = result.message;

        form.reset();

        // Restore today's date after resetting the form.
        document.getElementById("transactionDate").value =
            new Date().toLocaleDateString("en-CA");

        // Keep the temporary IDs for initial testing.
        document.getElementById("userId").value = "6";
        document.getElementById("categoryId").value = "6";
    } catch (error) {
        message.textContent = "Error: " + error.message;
    }
});
