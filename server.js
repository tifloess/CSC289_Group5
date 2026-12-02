
const express = require("express");

const {
    saveTransaction,
    updateTransaction,
    getTransactionsByUser,
    getMonthlyTransactions,
    getMonthlyStartingBalance
} = require("./transactionService");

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
    console.error("Failed to save transaction:", error);

    return res.status(500).json({
        error: error.message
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
            monthlyBudget: Number(
                Number(budgetResult.rows[0].monthly_budget).toFixed(2)
            ),
            monthlyIncome: Number(monthlyIncome.toFixed(2)),
            totalSpent: Number(totalSpent.toFixed(2)),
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

// Retrieve categories for the budget dropdown.
app.get("/api/categories", async (req, res) => {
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

        const result = await pool.query(
            `SELECT category_id, category_name
             FROM categories
             WHERE user_id = $1
             ORDER BY category_name`,
            [Number(userId)]
        );

        return res.status(200).json({
            categories: result.rows
        });
    } catch (error) {
        console.error("Failed to retrieve categories:", error);

        return res.status(500).json({
            error: "Unable to retrieve categories."
        });
    }
});

// Retrieve saved budgets for a selected month.
app.get("/api/budgets", async (req, res) => {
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
                error: "Provide a valid month and year."
            });
        }

        const result = await pool.query(
            `SELECT
                b.budget_id,
                b.category_id,
                c.category_name,
                b.budget_amount,
                b.budget_month,
                b.budget_year
             FROM budgets b
             LEFT JOIN categories c
                ON b.category_id = c.category_id
                AND b.user_id = c.user_id
             WHERE b.user_id = $1
               AND b.budget_month = $2
               AND b.budget_year = $3
             ORDER BY c.category_name`,
            [Number(userId), monthNumber, yearNumber]
        );

        return res.status(200).json({
            budgets: result.rows
        });
    } catch (error) {
        console.error("Failed to retrieve budgets:", error);

        return res.status(500).json({
            error: "Unable to retrieve budgets."
        });
    }
});

// Save a new budget or update an existing category budget.
app.post("/api/budgets", async (req, res) => {
    try {
        const {
            userId,
            categoryId,
            budgetAmount,
            month,
            year
        } = req.body;

        if (
            !Number.isInteger(Number(userId)) ||
            Number(userId) <= 0 ||
            !Number.isInteger(Number(categoryId)) ||
            Number(categoryId) <= 0 ||
            !Number.isFinite(Number(budgetAmount)) ||
            Number(budgetAmount) <= 0 ||
            !Number.isInteger(Number(month)) ||
            Number(month) < 1 ||
            Number(month) > 12 ||
            !Number.isInteger(Number(year)) ||
            Number(year) < 1 ||
            Number(year) > 9999
        ) {
            return res.status(400).json({
                error: "Provide a valid user, category, budget amount, month, and year."
            });
        }

        const numericUserId = Number(userId);
        const numericCategoryId = Number(categoryId);
        const numericAmount = Number(budgetAmount);
        const numericMonth = Number(month);
        const numericYear = Number(year);

        // Make sure the category belongs to this user.
        const categoryResult = await pool.query(
            `SELECT category_id
             FROM categories
             WHERE category_id = $1
               AND user_id = $2`,
            [numericCategoryId, numericUserId]
        );

        if (categoryResult.rows.length === 0) {
            return res.status(404).json({
                error: "Category not found for this user."
            });
        }

        // Check whether this category already has a budget for this month.
        const existingBudget = await pool.query(
            `SELECT budget_id
             FROM budgets
             WHERE user_id = $1
               AND category_id = $2
               AND budget_month = $3
               AND budget_year = $4
             ORDER BY budget_id
             LIMIT 1`,
            [
                numericUserId,
                numericCategoryId,
                numericMonth,
                numericYear
            ]
        );

        let result;

        if (existingBudget.rows.length > 0) {
            // Update the existing budget.
            result = await pool.query(
                `UPDATE budgets
                 SET budget_amount = $1
                 WHERE budget_id = $2
                 RETURNING *`,
                [numericAmount, existingBudget.rows[0].budget_id]
            );
        } else {
            // Insert a new budget.
            result = await pool.query(
                `INSERT INTO budgets (
                    user_id,
                    category_id,
                    budget_amount,
                    budget_month,
                    budget_year
                 )
                 VALUES ($1, $2, $3, $4, $5)
                 RETURNING *`,
                [
                    numericUserId,
                    numericCategoryId,
                    numericAmount,
                    numericMonth,
                    numericYear
                ]
            );
        }

        return res.status(200).json({
            message: "Budget saved successfully.",
            budget: result.rows[0]
        });
    } catch (error) {
        console.error("Failed to save budget:", error);

        return res.status(500).json({
            error: "Unable to save budget."
        });
    }
});



 // Save a new savings goal.
app.post("/api/goals", async (req, res) => {
    try {
        const { userId, goalName, targetAmount, targetDate } = req.body;

        if (
            !Number.isInteger(Number(userId)) ||
            Number(userId) <= 0 ||
            typeof goalName !== "string" ||
            !goalName.trim() ||
            goalName.trim().length > 100 ||
            !Number.isFinite(Number(targetAmount)) ||
            Number(targetAmount) <= 0
        ) {
            return res.status(400).json({
                error: "Provide a valid user, goal name, and target amount."
            });
        }

        const result = await pool.query(
            `INSERT INTO goals (
                user_id,
                goal_name,
                target_amount,
                target_date
            )
            VALUES ($1, $2, $3, $4)
            RETURNING *`,
            [
                Number(userId),
                goalName.trim(),
                Number(targetAmount),
                targetDate || null
            ]
        );

        return res.status(201).json({
            message: "Savings goal saved successfully.",
            goal: result.rows[0]
        });

    } catch (error) {
        console.error("Failed to save savings goal:", error);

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

        const result = await pool.query(
            `SELECT
                goal_id,
                user_id,
                goal_name,
                target_amount,
                current_amount,
                target_date,
                created_at
             FROM goals
             WHERE user_id = $1
             ORDER BY created_at DESC`,
            [Number(userId)]
        );

        return res.status(200).json({
            goals: result.rows
        });

    } catch (error) {
        console.error("Failed to retrieve savings goals:", error);

        return res.status(500).json({
            error: "Unable to retrieve savings goals."
        });
    }
});


// Retrieve spending warnings for a user's monthly category budgets.
app.get("/api/spending-warnings", async (req, res) => {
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
                error: "Provide a valid month and year."
            });
        }

        const result = await pool.query(
            `SELECT
                b.budget_id,
                b.category_id,
                c.category_name,
                b.budget_amount,
                COALESCE(SUM(t.amount), 0) AS total_spent
             FROM budgets b
             LEFT JOIN categories c
                ON b.category_id = c.category_id
                AND b.user_id = c.user_id
             LEFT JOIN transactions t
                ON t.category_id = b.category_id
                AND t.user_id = b.user_id
                AND t.transaction_type = 'Expense'
                AND t.transaction_date >= make_date($3, $2, 1)
                AND t.transaction_date < (
                    make_date($3, $2, 1) + INTERVAL '1 month'
                )
             WHERE b.user_id = $1
                AND b.budget_month = $2
                AND b.budget_year = $3
             GROUP BY
                b.budget_id,
                b.category_id,
                c.category_name,
                b.budget_amount
             ORDER BY c.category_name`,
            [Number(userId), monthNumber, yearNumber]
        );

        const warnings = result.rows.map((row) => {
            const budgetAmount = Number(row.budget_amount);
            const totalSpent = Number(row.total_spent);
            const percentage = budgetAmount > 0
                ? (totalSpent / budgetAmount) * 100
                : 0;

            let status = "On track";

            if (percentage >= 100) {
                status = "Over budget";
            } else if (percentage >= 80) {
                status = "Approaching limit";
            }

            return {
                budgetId: row.budget_id,
                categoryId: row.category_id,
                categoryName: row.category_name || "Uncategorized",
                budgetAmount,
                totalSpent,
                percentage: Number(percentage.toFixed(2)),
                remaining: Number((budgetAmount - totalSpent).toFixed(2)),
                status
            };
        });

        return res.status(200).json({ warnings });

    } catch (error) {
        console.error("Failed to retrieve spending warnings:", error);

        return res.status(500).json({
            error: "Unable to retrieve spending warnings."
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