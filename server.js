
require("dotenv").config();

const express = require("express");
const bcrypt = require("bcrypt");
const session = require("express-session");
const PostgreSqlStore = require("connect-pg-simple")(session);

const {
    saveTransaction,
    updateTransaction,
    deleteTransaction,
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

// Store login sessions in PostgreSQL so they survive server restarts.
app.use(session({
    store: new PostgreSqlStore({
        pool: pool,
        tableName: "user_sessions",
        createTableIfMissing: true
    }),
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 1000 * 60 * 60 * 2
    }
}));

// Require a valid login session before accessing private BudgetBuddy data.
function requireAuth(req, res, next) {
    if (!req.session || !req.session.userId) {
        return res.status(401).json({
            error: "Please log in to continue."
        });
    }

    next();
}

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
    let client;

    // Default categories assigned to every new user.
    const defaultCategories = [
        "Food & Groceries",
        "Housing",
        "Transportation",
        "Utilities",
        "Entertainment",
        "Healthcare",
        "Shopping",
        "Personal Care",
        "Income",
        "Other"
    ];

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

        // Get a database connection for this registration.
        client = await pool.connect();

        // Begin a database transaction.
        await client.query("BEGIN");

        // Create the new user.
        const result = await client.query(
            `INSERT INTO users (username, email, password_hash)
             VALUES ($1, $2, $3)
             RETURNING user_id, username, email`,
            [cleanUsername, cleanEmail, passwordHash]
        );

        const newUser = result.rows[0];

        // Create the 10 default categories for this user.
        await client.query(
            `INSERT INTO categories (user_id, category_name)
             SELECT $1, defaults.category_name
             FROM unnest($2::text[]) AS defaults(category_name)`,
            [newUser.user_id, defaultCategories]
        );

        // Save both the user and categories together.
        await client.query("COMMIT");

        return res.status(201).json({
            message: "Account created successfully.",
            user: newUser
        });

    } catch (error) {
        // Undo database changes if registration fails.
        if (client) {
            try {
                await client.query("ROLLBACK");
            } catch (rollbackError) {
                console.error(
                    "Registration rollback error:",
                    rollbackError.message
                );
            }
        }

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

    } finally {
        // Return the database connection to the connection pool.
        if (client) {
            client.release();
        }
    }
});

// Log in an existing BudgetBuddy user.
app.post("/api/login", async (req, res) => {
    try {
        const { username, password } = req.body;

        if (
            typeof username !== "string" ||
            typeof password !== "string" ||
            !username.trim() ||
            !password
        ) {
            return res.status(400).json({
                error: "Username/email and password are required."
            });
        }

        // Allow users to log in with either their username or email.
        const cleanUsername = username.trim();

        const result = await pool.query(
            `SELECT user_id, username, email, password_hash
             FROM users
             WHERE LOWER(username) = LOWER($1)
                OR LOWER(email) = LOWER($1)
             LIMIT 1`,
            [cleanUsername]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                error: "Invalid username/email or password."
            });
        }

        const user = result.rows[0];

        const passwordMatches = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordMatches) {
            return res.status(401).json({
                error: "Invalid username/email or password."
            });
        }

        // Create a fresh session after successful authentication.
        req.session.regenerate((sessionError) => {
            if (sessionError) {
                console.error("Session creation failed:", sessionError.message);

                return res.status(500).json({
                    error: "Unable to start a login session."
                });
            }

            req.session.userId = user.user_id;
            req.session.username = user.username;

            req.session.save((saveError) => {
                if (saveError) {
                    console.error("Session save failed:", saveError.message);

                    return res.status(500).json({
                        error: "Unable to save login session."
                    });
                }

                return res.status(200).json({
                    message: "Login successful.",
                    user: {
                        user_id: user.user_id,
                        username: user.username,
                        email: user.email
                    }
                });
            });
        });
    } catch (error) {
        console.error("Login error:", error.message);

        return res.status(500).json({
            error: "Unable to log in at this time."
        });
    }
});

// Check whether the current visitor has an active login session.
app.get("/api/session", (req, res) => {
    if (!req.session || !req.session.userId) {
        return res.status(401).json({
            authenticated: false,
            error: "You are not logged in."
        });
    }

    return res.status(200).json({
        authenticated: true,
        user: {
            user_id: req.session.userId,
            username: req.session.username
        }
    });
});

// Log out and destroy the current login session.
app.post("/api/logout", (req, res) => {
    if (!req.session) {
        return res.status(200).json({
            message: "You are already logged out."
        });
    }

    req.session.destroy((error) => {
        if (error) {
            console.error("Logout error:", error.message);

            return res.status(500).json({
                error: "Unable to log out."
            });
        }

        res.clearCookie("connect.sid", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax"
        });

        return res.status(200).json({
            message: "Logout successful."
        });
    });
});

// Retrieve categories belonging to the logged-in user.
app.get("/api/categories", requireAuth, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT category_id, category_name
             FROM categories
             WHERE user_id = $1
             ORDER BY category_name`,
            [req.session.userId]
        );

        return res.status(200).json({
            categories: result.rows
        });

    } catch (error) {
        console.error("Error loading categories:", error.message);

        return res.status(500).json({
            error: "Unable to load categories."
        });
    }
});

// Retrieve monthly budgets for the logged-in user.
app.get("/api/budgets", requireAuth, async (req, res) => {
    try {
        const { month, year } = req.query;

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

        const result = await pool.query(
            `SELECT
                b.budget_id,
                b.category_id,
                c.category_name,
                b.budget_amount,
                b.budget_month,
                b.budget_year
             FROM budgets b
             INNER JOIN categories c
                ON b.category_id = c.category_id
             WHERE b.user_id = $1
               AND b.budget_month = $2
               AND b.budget_year = $3
             ORDER BY c.category_name`,
            [req.session.userId, monthNumber, yearNumber]
        );

        return res.status(200).json({
            budgets: result.rows,
            month: monthNumber,
            year: yearNumber
        });

    } catch (error) {
        console.error("Failed to retrieve budgets:", error.message);

        return res.status(500).json({
            error: "Unable to retrieve monthly budgets."
        });
    }
});

// Save a new monthly budget or update an existing category budget.
app.post("/api/budgets", requireAuth, async (req, res) => {
    try {
        const {
            categoryId,
            budgetAmount,
            month,
            year
        } = req.body;

        const now = new Date();

        const monthNumber = month === undefined
            ? now.getMonth() + 1
            : Number(month);

        const yearNumber = year === undefined
            ? now.getFullYear()
            : Number(year);

        // Validate the category ID.
        if (
            !Number.isInteger(Number(categoryId)) ||
            Number(categoryId) <= 0
        ) {
            return res.status(400).json({
                error: "A valid categoryId is required."
            });
        }

        // Validate the budget amount.
        if (
            typeof budgetAmount !== "number" ||
            !Number.isFinite(budgetAmount) ||
            budgetAmount <= 0
        ) {
            return res.status(400).json({
                error: "budgetAmount must be a positive number."
            });
        }

        // Validate the selected month and year.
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

        // Confirm that the selected category belongs to this user.
        const categoryResult = await pool.query(
            `SELECT category_id
             FROM categories
             WHERE category_id = $1
               AND user_id = $2`,
            [Number(categoryId), req.session.userId]
        );

        if (categoryResult.rows.length === 0) {
            return res.status(400).json({
                error: "The selected category does not belong to this user."
            });
        }

        // Save the budget or update it if one already exists
        // for this category, month, and year.
        const result = await pool.query(
            `INSERT INTO budgets (
                user_id,
                category_id,
                budget_amount,
                budget_month,
                budget_year
            )
            VALUES ($1, $2, $3, $4, $5)
            ON CONFLICT (
                user_id,
                category_id,
                budget_month,
                budget_year
            )
            DO UPDATE SET
                budget_amount = EXCLUDED.budget_amount
            RETURNING *`,
            [
                req.session.userId,
                Number(categoryId),
                budgetAmount,
                monthNumber,
                yearNumber
            ]
        );

        return res.status(200).json({
            message: "Monthly budget saved successfully.",
            budget: result.rows[0]
        });

    } catch (error) {
        console.error("Failed to save monthly budget:", error.message);

        return res.status(500).json({
            error: "Unable to save monthly budget."
        });
    }
});

// Save a new transaction.
app.post("/api/transactions", requireAuth, async (req, res) => {
    try {
        const {
            categoryId,
            description,
            amount,
            transactionDate,
            transactionType,
            source,
            note
        } = req.body;

        if (
            categoryId == null ||
            !description ||
            amount == null ||
            !transactionDate ||
            !transactionType
        ) {
            return res.status(400).json({
                error: "categoryId, description, amount, transactionDate, and transactionType are required."
            });
        }

        if (
            !Number.isInteger(Number(categoryId)) ||
            Number(categoryId) <= 0
        ) {
            return res.status(400).json({
                error: "categoryId must be a positive integer."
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
            userId: req.session.userId,
            categoryId: Number(categoryId),
            description: description.trim(),
            amount,
            transactionDate,
            transactionType,
            source,
            note
        });

        // Reject the transaction if its category belongs to another user.
        if (!transaction) {
            return res.status(400).json({
                error: "The selected category does not belong to this user."
            });
        }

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
app.put("/api/transactions/:transactionId", requireAuth, async (req, res) => {
    try {
        const transactionId = Number(req.params.transactionId);

        const {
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
            categoryId == null ||
            !description ||
            amount == null ||
            !transactionDate ||
            !transactionType
        ) {
            return res.status(400).json({
                error: "Valid transactionId, categoryId, description, amount, transactionDate, and transactionType are required."
            });
        }

        if (
            !Number.isInteger(Number(categoryId)) ||
            Number(categoryId) <= 0
        ) {
            return res.status(400).json({
                error: "categoryId must be a positive integer."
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
            userId: req.session.userId,
            categoryId: Number(categoryId),
            description: description.trim(),
            amount,
            transactionDate,
            transactionType,
            source,
            note
        });

        // Reject the update if the transaction or category does not
        // belong to the logged-in user.
        if (!transaction) {
            return res.status(404).json({
                error: "Transaction not found for this user, or the selected category does not belong to this user."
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

// Delete an existing transaction belonging to the logged-in user.
app.delete("/api/transactions/:transactionId", requireAuth, async (req, res) => {
    try {
        const transactionId = Number(req.params.transactionId);

        // Make sure the transaction ID is valid.
        if (!Number.isInteger(transactionId) || transactionId <= 0) {
            return res.status(400).json({
                error: "A valid transaction ID is required."
            });
        }

        // Delete only if the transaction belongs to the logged-in user.
        const transaction = await deleteTransaction({
            transactionId,
            userId: req.session.userId
        });

        // Return 404 if the transaction was not found for this user.
        if (!transaction) {
            return res.status(404).json({
                error: "Transaction not found for this user."
            });
        }

        return res.status(200).json({
            message: "Transaction deleted successfully.",
            transaction
        });

    } catch (error) {
        console.error("Failed to delete transaction:", error.message);

        return res.status(500).json({
            error: "Unable to delete transaction."
        });
    }
});

// Retrieve transactions for a user, optionally filtered by month and year.
app.get("/api/transactions", requireAuth, async (req, res) => {
    try {
        const { month, year } = req.query;
        const userId = req.session.userId;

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
                    error: "Provide a valid month and year."
                });
            }

            transactions = await getMonthlyTransactions({
                userId,
                balanceMonth: monthNumber,
                balanceYear: yearNumber
            });
        } else {
            transactions = await getTransactionsByUser(userId);
        }

        // Retrieve this user's category names.
        const categoryResult = await pool.query(
            `SELECT category_id, category_name
             FROM categories
             WHERE user_id = $1`,
            [userId]
        );

        // Create a lookup between category IDs and category names.
        const categoryNames = new Map(
            categoryResult.rows.map(category => [
                Number(category.category_id),
                category.category_name
            ])
        );

        // Add category_name to each transaction.
        const transactionsWithCategories = transactions.map(
            transaction => ({
                ...transaction,
                category_name:
                    categoryNames.get(Number(transaction.category_id)) ||
                    "Uncategorized"
            })
        );

        return res.status(200).json({
            transactions: transactionsWithCategories
        });

    } catch (error) {
        console.error("Failed to retrieve transactions:", error.message);

        return res.status(500).json({
            error: "Unable to retrieve transactions."
        });
    }
});

// Retrieve calculated monthly values for the dashboard.
app.get("/api/dashboard-summary", requireAuth, async (req, res) => {
    try {
        const { month, year } = req.query;
        const userId = req.session.userId;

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

        const numericUserId = userId;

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

        // Calculate the percentage of the budget used.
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
app.post("/api/goals", requireAuth, async (req, res) => {
    try {
        const {
            goalName,
            targetAmount,
            goalCategory,
            targetDate
        } = req.body;

        if (
            !goalName ||
            targetAmount == null
        ) {
            return res.status(400).json({
                error: "goalName and targetAmount are required."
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
            userId: req.session.userId,
            goalName: goalName.trim(),
            targetAmount,
            goalCategory,
            targetDate
        });

        return res.status(201).json({
            message: "Goal saved successfully.",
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
app.get("/api/goals", requireAuth, async (req, res) => {
    try {
        const userId = req.session.userId;
        const goals = await getGoalsByUser(userId);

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
