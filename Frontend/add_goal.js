
const form = document.getElementById("goal-form");
const cancelButton = document.getElementById("cancel-goal");

// Temporary testing user ID.
// This matches the user ID used by the transaction page.
const userId = 6;

// Handle saving a new savings goal.
form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const goal = {
        userId: userId,
        goalName: document.getElementById("goalName").value.trim(),
        targetAmount: Number(document.getElementById("goalAmount").value),
        goalCategory: document.getElementById("goalCategory").value,
        targetDate: document.getElementById("targetDate").value
    };

    try {
        const response = await fetch("/api/goals", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(goal)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Unable to save savings goal.");
        }

        alert("Savings goal saved successfully!");

        window.location.href = "manage.html";

    } catch (error) {
        alert("Error: " + error.message);
    }
});

// Return to the Manage page when Cancel is clicked.
cancelButton.addEventListener("click", () => {
    window.location.href = "manage.html";
});
