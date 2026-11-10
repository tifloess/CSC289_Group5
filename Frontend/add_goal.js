const goalForm = document.getElementById("goal-form");
const goalMessage = document.getElementById("goal-message");

// Handle goal form submission.
if (goalForm) {
    goalForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const goalName = document.getElementById("goalName").value.trim();
        const goalAmount = document.getElementById("goalAmount").value;
        const targetDate = document.getElementById("targetDate").value;
        const goalCategory = document.getElementById("goalCategory").value;

        // Check that all fields have values.
        if (!goalName || !goalAmount || !targetDate || !goalCategory) {
            goalMessage.textContent = "Please complete all fields.";
            return;
        }

        // Temporary message until the backend is connected.
        goalMessage.textContent = "Goal information entered successfully. Saving is not connected yet.";
    });
}

// Return to dashboard when Cancel is clicked.
const cancelButton = document.getElementById("cancel-goal");

if (cancelButton) {
    cancelButton.addEventListener("click", () => {
        window.location.href = "dashboard.html";
    });
}