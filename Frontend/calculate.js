const button = document.getElementById('add');

let otherIncome = 0;
let otherExpenses = 0;

// examples
let startingBalance = 5000; 
let salary = 2500; 
let rent = 800;

// monthly budget 
let monthlyBudget = 2000;

button.addEventListener('click', () => {
  const input = prompt('Transaction Amount:');
  if (input === null) return; // user clicked Cancel

  const amount = parseFloat(input);
  if (isNaN(amount)) {
    alert('Please enter a valid number.');
    return;
  }

  if (amount > 0) {
    otherIncome += amount;
  } else if (amount < 0) {
    otherExpenses += Math.abs(amount);
  }

  startingBalance = calculateRemainingBalance(startingBalance, calculateMonthlyIncome(salary, otherIncome), calculateMonthlyExpenses(rent, otherExpenses));
  console.log("output:", startingBalance);

  updateDashboard();
});


// Calculate Monthly Income 
function calculateMonthlyIncome(salary, otherIncome) {
    return salary + otherIncome;
}

// Calculate Monthly Expenses
function calculateMonthlyExpenses(rent, otherExpenses) {
    return rent + otherExpenses;
}

// Calculate Remaining Balance
function calculateRemainingBalance(startingBalance, monthlyIncome, monthlyExpenses) {
  return startingBalance + monthlyIncome - monthlyExpenses;
}

function updateDashboard() {
  budgetBox = document.getElementById("monthly-budget")
  budgetBox.innerHTML = "<h3>Monthly Budget</h3><p>" + monthlyBudget + "</p>";

  totalSpentBox = document.getElementById("total-spend")
  totalSpentBox.innerHTML = "<h3>Total Spent</h3><p>" + calculateMonthlyExpenses(rent, otherExpenses) + "</p>";

  remainingBox = document.getElementById("remaining")
  remainingBox.innerHTML = "<h3>Remaining</h3><p>" + (monthlyBudget - calculateMonthlyExpenses(rent, otherExpenses)) + "</p>";
}
