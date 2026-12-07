const goalForm = document.getElementById("goal-form");
const goalMessage = document.getElementById("goal-message");
const cancelButton = document.getElementById("cancel-goal");

// Handle saving a new savings goal.
if (goalForm) {
    goalForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const goalName = document.getElementById("goalName").value.trim();
        const goalAmount = Number(document.getElementById("goalAmount").value);
        const targetDate = document.getElementById("targetDate").value;
        const goalCategory = document.getElementById("goalCategory").value;

        // Check that all fields have values.
        if (!goalName || !goalAmount || !targetDate || !goalCategory) {
            goalMessage.textContent = "Please complete all fields.";
            return;
        }

        const goal = {
            goalName: goalName,
            targetAmount: goalAmount,
            goalCategory: goalCategory,
            targetDate: targetDate
        };

        try {
            const response = await fetch("/api/goals", {
                method: "POST",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(goal)
            });

            if (response.status === 401) {
                window.location.href = "index.html";
                return;
            }

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || "Unable to save savings goal.");
            }

            goalMessage.textContent = "Savings goal saved successfully!";
            window.location.href = "manage.html";

        } catch (error) {
            goalMessage.textContent = "Error: " + error.message;
        }
    });
}

// Return to the Manage page when Cancel is clicked.
if (cancelButton) {
    cancelButton.addEventListener("click", () => {
        window.location.href = "manage.html";
    });
}
