// Get the HTML element where the goals will be displayed.
const goalsList = document.getElementById("goals-list");

// Temporary testing user ID.
// This matches the user ID used by the transaction and Add Goal pages.
const userId = 6;

// Retrieve and display the user's saved goals.
async function loadGoals() {
    try {
        const response = await fetch(`/api/goals?userId=${userId}`);

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Unable to load savings goals.");
        }

        // Remove any existing goals from the list.
        goalsList.innerHTML = "";

        // Display a message if the user has no saved goals.
        if (result.goals.length === 0) {
            const message = document.createElement("li");
            message.textContent = "You don't have any savings goals yet.";
            goalsList.appendChild(message);
            return;
        }

        // Create a list entry for each saved goal.
        result.goals.forEach((goal) => {
            const listItem = document.createElement("li");

            const goalName = document.createElement("strong");
            goalName.textContent = goal.goal_name;

            const goalDetails = document.createElement("p");

            const targetAmount = Number(goal.target_amount).toLocaleString(
                "en-US",
                {
                    style: "currency",
                    currency: "USD"
                }
            );

            const currentAmount = Number(goal.current_amount).toLocaleString(
                "en-US",
                {
                    style: "currency",
                    currency: "USD"
                }
            );

            goalDetails.textContent =
                `Target: ${targetAmount} | Saved: ${currentAmount}`;

            listItem.appendChild(goalName);
            listItem.appendChild(goalDetails);

            if (goal.goal_category) {
                const category = document.createElement("p");
                category.textContent = `Category: ${goal.goal_category}`;
                listItem.appendChild(category);
            }

            if (goal.target_date) {
                const targetDate = document.createElement("p");

                // Use the date portion to avoid timezone display problems.
                const dateOnly = String(goal.target_date).split("T")[0];
                const dateParts = dateOnly.split("-");

                targetDate.textContent =
                    `Target Date: ${dateParts[1]}/${dateParts[2]}/${dateParts[0]}`;

                listItem.appendChild(targetDate);
            }

            goalsList.appendChild(listItem);
        });

    } catch (error) {
        console.error("Error loading goals:", error);
        goalsList.innerHTML = "<li>Unable to load savings goals.</li>";
    }
}

// Load the goals when the Manage Goals page opens.
loadGoals();