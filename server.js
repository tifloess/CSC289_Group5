
const express = require("express");
const bcrypt = require("bcrypt");

const {
    saveTransaction,
    updateTransaction,
    getTransactionsByUser,
    getMonthlyTransactions,
    getMonthlyStartingBalance
} = require("./transactionService");
const {
    saveGoal,
    getGoalsByUser
} = require("./goalService");

const pool = require("./db");

const app = express();
const PORT = process.env.PORT || 3000;

// Parse incoming JSON request bodies.
app.use(express.json());

// Serve the BudgetBuddy frontend files.
app.use(express.static("Frontend"));

// Check whether the API and database are available.
app.get("/api/health", async (req, res) => {
    try {
        await pool.query("SELECT 1");

        res.status(200).json({
            status: "ok",
            message: "BudgetBuddy API and database are connected."
        });
    } catch (error) {
        console.error("Health check failed:", error.message);

        res.status(500).json({
            error: "Database connection failed."
        });
    }
});
// Register a new BudgetBuddy user.
app.post("/api/register", async (req, res) => {
    try {
        const { username, email, password } = req.body;

        // Make sure all required fields are provided.
        if (
            typeof username !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            !username.trim() ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                error: "Username, email, and password are required."
            });
        }

        const cleanUsername = username.trim();
        const cleanEmail = email.trim().toLowerCase();

        // Validate the email address.
        if (!cleanEmail.includes("@")) {
            return res.status(400).json({
                error: "Please provide a valid email address."
            });
        }

        // Require passwords to contain at least 8 characters.
        if (password.length < 8) {
            return res.status(400).json({
                error: "Password must be at least 8 characters long."
            });
        }

        // Hash the password before storing it.
        const passwordHash = await bcrypt.hash(password, 12);

        // Save the new user in PostgreSQL.
        const result = await pool.query(
            `INSERT INTO users (username, email, password_hash)
             VALUES ($1, $2, $3)
             RETURNING user_id, username, email`,
            [cleanUsername, cleanEmail, passwordHash]
        );

        return res.status(201).json({
            message: "Account created successfully.",
            user: result.rows[0]
        });

    } catch (error) {
        // Handle duplicate usernames and email addresses.
        if (error.code === "23505") {
            if (error.constraint === "uq_users_email") {
                return res.status(409).json({
                    error: "An account with this email already exists."
                });
            }

            if (error.constraint === "uq_users_username") {
                return res.status(409).json({
                    error: "This username is already taken."
                });
            }

            return res.status(409).json({
                error: "This account information is already in use."
            });
        }

        console.error("Registration error:", error.message);

        return res.status(500).json({
            error: "Unable to create account at this time."
        });
    }
});

// Save a new transaction.
app.post("/api/transactions", async (req, res) => {
    try {
        const {
            userId,
            categoryId,
            description,
            amount,
            transactionDate,
            transactionType,
            source,
            note
        } = req.body;

        if (
            userId == null ||
            categoryId == null ||
            !description ||
            amount == null ||
            !transactionDate ||
            !transactionType
        ) {
            return res.status(400).json({
                error: "userId, categoryId, description, amount, transactionDate, and transactionType are required."
            });
        }

        if (
            !Number.isInteger(Number(userId)) ||
            Number(userId) <= 0 ||
            !Number.isInteger(Number(categoryId)) ||
            Number(categoryId) <= 0
        ) {
            return res.status(400).json({
                error: "userId and categoryId must be positive integers."
            });
        }

        if (
            typeof amount !== "number" ||
            !Number.isFinite(amount) ||
            amount <= 0
        ) {
            return res.status(400).json({
                error: "amount must be a positive number."
            });
        }

        if (!["Income", "Expense"].includes(transactionType)) {
            return res.status(400).json({
                error: "transactionType must be Income or Expense."
            });
        }

        const transaction = await saveTransaction({
            userId: Number(userId),
            categoryId: Number(categoryId),
            description: description.trim(),
            amount,
            transactionDate,
            transactionType,
            source,
            note
        });

        return res.status(201).json({
            message: "Transaction saved successfully.",
            transaction
        });
    } catch (error) {
        console.error("Failed to save transaction:", error.message);

        return res.status(500).json({
            error: "Unable to save transaction."
        });
    }
});

// Update an existing transaction.
app.put("/api/transactions/:transactionId", async (req, res) => {
    try {
        const transactionId = Number(req.params.transactionId);

        const {
            userId,
            categoryId,
            description,
            amount,
            transactionDate,
            transactionType,
            source,
            note
        } = req.body;

        if (
            !Number.isInteger(transactionId) ||
            transactionId <= 0 ||
            userId == null ||
            categoryId == null ||
            !description ||
            amount == null ||
            !transactionDate ||
            !transactionType
        ) {
            return res.status(400).json({
                error: "Valid transactionId, userId, categoryId, description, amount, transactionDate, and transactionType are required."
            });
        }

        if (
            !Number.isInteger(Number(userId)) ||
            Number(userId) <= 0 ||
            !Number.isInteger(Number(categoryId)) ||
            Number(categoryId) <= 0
        ) {
            return res.status(400).json({
                error: "userId and categoryId must be positive integers."
            });
        }

        if (
            typeof amount !== "number" ||
            !Number.isFinite(amount) ||
            amount <= 0
        ) {
            return res.status(400).json({
                error: "amount must be a positive number."
            });
        }

        if (!["Income", "Expense"].includes(transactionType)) {
            return res.status(400).json({
                error: "transactionType must be Income or Expense."
            });
        }

        const transaction = await updateTransaction({
            transactionId,
            userId: Number(userId),
            categoryId: Number(categoryId),
            description: description.trim(),
            amount,
            transactionDate,
            transactionType,
            source,
            note
        });

        if (!transaction) {
            return res.status(404).json({
                error: "Transaction not found for this user."
            });
        }

        return res.status(200).json({
            message: "Transaction updated successfully.",
            transaction
        });
    } catch (error) {
        console.error("Failed to update transaction:", error.message);

        return res.status(500).json({
            error: "Unable to update transaction."
        });
    }
});

// Retrieve transactions for a user, optionally filtered by month and year.
app.get("/api/transactions", async (req, res) => {
    try {
        const { userId, month, year } = req.query;

        if (
            !userId ||
            !Number.isInteger(Number(userId)) ||
            Number(userId) <= 0
        ) {
            return res.status(400).json({
                error: "A valid positive userId is required."
            });
        }

        const hasMonth = month !== undefined;
        const hasYear = year !== undefined;

        if (hasMonth !== hasYear) {
            return res.status(400).json({
                error: "Provide both month and year, or neither."
            });
        }

        let transactions;

        if (hasMonth && hasYear) {
            const monthNumber = Number(month);
            const yearNumber = Number(year);

            if (
                !Number.isInteger(monthNumber) ||
                monthNumber < 1 ||
                monthNumber > 12 ||
                !Number.isInteger(yearNumber) ||
                yearNumber < 1 ||
                yearNumber > 9999
            ) {
                return res.status(400).json({
                    error: "Provide a valid month (1-12) and year."
                });
            }

            transactions = await getMonthlyTransactions({
                userId: Number(userId),
                balanceMonth: monthNumber,
                balanceYear: yearNumber
            });
        } else {
            transactions = await getTransactionsByUser(Number(userId));
        }

        return res.status(200).json({
            transactions
        });
    } catch (error) {
        console.error("Failed to retrieve transactions:", error.message);

        return res.status(500).json({
            error: "Unable to retrieve transactions."
        });
    }
});

// Retrieve calculated monthly values for the dashboard.
app.get("/api/dashboard-summary", async (req, res) => {
    try {
        const { userId, month, year } = req.query;

        if (
            !userId ||
            !Number.isInteger(Number(userId)) ||
            Number(userId) <= 0
        ) {
            return res.status(400).json({
                error: "A valid positive userId is required."
            });
        }

        const now = new Date();

        const monthNumber = month === undefined
            ? now.getMonth() + 1
            : Number(month);

        const yearNumber = year === undefined
            ? now.getFullYear()
            : Number(year);

        if (
            !Number.isInteger(monthNumber) ||
            monthNumber < 1 ||
            monthNumber > 12 ||
            !Number.isInteger(yearNumber) ||
            yearNumber < 1 ||
            yearNumber > 9999
        ) {
            return res.status(400).json({
                error: "Provide a valid month (1-12) and year."
            });
        }

        const numericUserId = Number(userId);

        // Add together this user's category budgets for the month.
        const budgetResult = await pool.query(
            `SELECT COALESCE(SUM(budget_amount), 0) AS monthly_budget
             FROM budgets
             WHERE user_id = $1
               AND budget_month = $2
               AND budget_year = $3`,
            [numericUserId, monthNumber, yearNumber]
        );

        // Retrieve the user's transactions for the selected month.
        const transactions = await getMonthlyTransactions({
            userId: numericUserId,
            balanceMonth: monthNumber,
            balanceYear: yearNumber
        });

        // Calculate total income.
        const monthlyIncome = transactions
            .filter(
                transaction => transaction.transaction_type === "Income"
            )
            .reduce(
                (total, transaction) => total + Number(transaction.amount),
                0
            );

        // Calculate total expenses.
        const totalSpent = transactions
            .filter(
                transaction => transaction.transaction_type === "Expense"
            )
            .reduce(
                (total, transaction) => total + Number(transaction.amount),
                0
            );

        // Calculate the remaining monthly budget.
        const monthlyBudget = Number(
            Number(budgetResult.rows[0].monthly_budget).toFixed(2)
        );

        const budgetRemaining = monthlyBudget > 0
            ? Number((monthlyBudget - totalSpent).toFixed(2))
            : null;

        // Calculate the percentage of the budget that has been used.
        const budgetUsedPercentage = monthlyBudget > 0
            ? Number(((totalSpent / monthlyBudget) * 100).toFixed(2))
            : null;

        // Check whether spending has exceeded an established budget.
        const isOverBudget =
            monthlyBudget > 0 && totalSpent > monthlyBudget;

        // Retrieve the starting balance, defaulting to zero if none exists.
        const startingBalanceRecord = await getMonthlyStartingBalance({
            userId: numericUserId,
            balanceMonth: monthNumber,
            balanceYear: yearNumber
        });

        const startingBalance = startingBalanceRecord
            ? Number(startingBalanceRecord.starting_balance)
            : 0;

        const remaining = startingBalance + monthlyIncome - totalSpent;

        // Calculate average daily spending for the selected month.
        const daysInMonth = new Date(
            yearNumber,
            monthNumber,
            0
        ).getDate();

        const isCurrentMonth =
            monthNumber === now.getMonth() + 1 &&
            yearNumber === now.getFullYear();

        const daysToCalculate = isCurrentMonth
            ? now.getDate()
            : daysInMonth;

        const averageDailySpend =
            totalSpent / Math.max(daysToCalculate, 1);

        return res.status(200).json({
            userId: numericUserId,
            month: monthNumber,
            year: yearNumber,
            monthlyBudget,
            monthlyIncome: Number(monthlyIncome.toFixed(2)),
            totalSpent: Number(totalSpent.toFixed(2)),
            budgetRemaining,
            budgetUsedPercentage,
            isOverBudget,
            startingBalance: Number(startingBalance.toFixed(2)),
            remaining: Number(remaining.toFixed(2)),
            averageDailySpend: Number(averageDailySpend.toFixed(2))
        });
    } catch (error) {
        console.error(
            "Failed to retrieve dashboard summary:",
            error.message
        );

        return res.status(500).json({
            error: "Unable to retrieve dashboard summary."
        });
    }
});

// Save a new savings goal.
app.post("/api/goals", async (req, res) => {
    try {
        const {
            userId,
            goalName,
            targetAmount,
            goalCategory,
            targetDate
        } = req.body;

        if (
            userId == null ||
            !goalName ||
            targetAmount == null
        ) {
            return res.status(400).json({
                error: "userId, goalName, and targetAmount are required."
            });
        }

        if (
            !Number.isInteger(Number(userId)) ||
            Number(userId) <= 0
        ) {
            return res.status(400).json({
                error: "userId must be a positive integer."
            });
        }

        if (
            typeof targetAmount !== "number" ||
            !Number.isFinite(targetAmount) ||
            targetAmount <= 0
        ) {
            return res.status(400).json({
                error: "targetAmount must be a positive number."
            });
        }

        const goal = await saveGoal({
            userId: Number(userId),
            goalName: goalName.trim(),
            targetAmount,
            goalCategory,
            targetDate
        });

        return res.status(201).json({
            message: "Savings goal saved successfully.",
            goal
        });
    } catch (error) {
        console.error("Failed to save savings goal:", error.message);

        return res.status(500).json({
            error: "Unable to save savings goal."
        });
    }
});

// Retrieve savings goals for a user.
app.get("/api/goals", async (req, res) => {
    try {
        const { userId } = req.query;

        if (
            !userId ||
            !Number.isInteger(Number(userId)) ||
            Number(userId) <= 0
        ) {
            return res.status(400).json({
                error: "A valid positive userId is required."
            });
        }

        const goals = await getGoalsByUser(Number(userId));

        return res.status(200).json({
            goals
        });
    } catch (error) {
        console.error("Failed to retrieve savings goals:", error.message);

        return res.status(500).json({
            error: "Unable to retrieve savings goals."
        });
    }
});
// Handle invalid JSON sent by a client.
app.use((error, req, res, next) => {
    if (
        error instanceof SyntaxError &&
        error.status === 400 &&
        "body" in error
    ) {
        return res.status(400).json({
            error: "Request body must contain valid JSON."
        });
    }

    return next(error);
});

// Start the API server when this file is run directly.
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`BudgetBuddy API running at http://localhost:${PORT}`);
    });
}

module.exports = app;