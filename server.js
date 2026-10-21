
const express = require("express");

const {
    saveTransaction,
    updateTransaction,
    getTransactionsByUser,
    getMonthlyTransactions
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

        if (!userId || !Number.isInteger(Number(userId)) || Number(userId) <= 0) {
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

// Handle invalid JSON sent by a client.
app.use((error, req, res, next) => {
    if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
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
