const pool = require("./db");

// Save a new transaction to PostgreSQL.
// The category must belong to the same user.
async function saveTransaction({
    userId,
    categoryId,
    description,
    amount,
    transactionDate,
    transactionType,
    source,
    note
}) {
    const query = `
        INSERT INTO transactions (
            user_id,
            category_id,
            description,
            amount,
            transaction_date,
            transaction_type,
            source,
            note
        )
        SELECT $1, $2, $3, $4, $5, $6, $7, $8
        WHERE EXISTS (
            SELECT 1
            FROM categories
            WHERE category_id = $2
              AND user_id = $1
        )
        RETURNING *;
    `;

    const values = [
        userId,
        categoryId,
        description,
        amount,
        transactionDate,
        transactionType,
        source || null,
        note || null
    ];

    const result = await pool.query(query, values);

    return result.rows[0] || null;
}

// Retrieve all transactions belonging to a user.
async function getTransactionsByUser(userId) {
    const query = `
        SELECT
            t.*,
            COALESCE(c.category_name, 'Uncategorized') AS category_name
        FROM transactions t
        LEFT JOIN categories c
            ON t.category_id = c.category_id
            AND t.user_id = c.user_id
        WHERE t.user_id = $1
        ORDER BY t.transaction_date DESC, t.transaction_id DESC;
    `;

    const result = await pool.query(query, [userId]);

    return result.rows;
}

// Retrieve a user's transactions for a specific month.
async function getMonthlyTransactions({
    userId,
    balanceMonth,
    balanceYear
}) {
    const query = `
        SELECT
            t.*,
            COALESCE(c.category_name, 'Uncategorized') AS category_name
        FROM transactions t
        LEFT JOIN categories c
            ON t.category_id = c.category_id
            AND t.user_id = c.user_id
        WHERE t.user_id = $1
          AND t.transaction_date >= make_date($3, $2, 1)
          AND t.transaction_date < (
              make_date($3, $2, 1) + INTERVAL '1 month'
          )
        ORDER BY t.transaction_date DESC, t.transaction_id DESC;
    `;

    const values = [
        userId,
        balanceMonth,
        balanceYear
    ];

    const result = await pool.query(query, values);

    return result.rows;
}

 // Update an existing transaction belonging to a specific user.
async function updateTransaction({
    transactionId,
    userId,
    categoryId,
    description,
    amount,
    transactionDate,
    transactionType,
    source,
    note
}) {
    const query = `
        UPDATE transactions
        SET category_id = $1,
            description = $2,
            amount = $3,
            transaction_date = $4,
            transaction_type = $5,
            source = $6,
            note = $7
        WHERE transaction_id = $8
          AND user_id = $9
          AND EXISTS (
              SELECT 1
              FROM categories
              WHERE category_id = $1
                AND user_id = $9
          )
        RETURNING *;
    `;

    const values = [
        categoryId,
        description,
        amount,
        transactionDate,
        transactionType,
        source || null,
        note || null,
        transactionId,
        userId
    ];

    const result = await pool.query(query, values);

    return result.rows[0] || null;
}

// Delete an existing transaction belonging to a specific user.
async function deleteTransaction({ transactionId, userId }) {
    const query = `
        DELETE FROM transactions
        WHERE transaction_id = $1
          AND user_id = $2
        RETURNING transaction_id;
    `;

    const result = await pool.query(query, [transactionId, userId]);

    return result.rows[0] || null;
}

// Set or update a user's starting balance for a month.
async function setMonthlyStartingBalance({
    userId,
    startingBalance,
    balanceMonth,
    balanceYear
}) {
    const query = `
        INSERT INTO monthly_starting_balances (
            user_id,
            starting_balance,
            balance_month,
            balance_year
        )
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (user_id, balance_month, balance_year)
        DO UPDATE SET starting_balance = EXCLUDED.starting_balance
        RETURNING *;
    `;

    const values = [
        userId,
        startingBalance,
        balanceMonth,
        balanceYear
    ];

    const result = await pool.query(query, values);

    return result.rows[0];
}

// Retrieve a user's starting balance for a month.
async function getMonthlyStartingBalance({
    userId,
    balanceMonth,
    balanceYear
}) {
    const query = `
        SELECT *
        FROM monthly_starting_balances
        WHERE user_id = $1
          AND balance_month = $2
          AND balance_year = $3;
    `;

    const values = [
        userId,
        balanceMonth,
        balanceYear
    ];

    const result = await pool.query(query, values);

    return result.rows[0] || null;
}

module.exports = {
    saveTransaction,
    updateTransaction,
    deleteTransaction,
    getTransactionsByUser,
    getMonthlyTransactions,
    setMonthlyStartingBalance,
    getMonthlyStartingBalance
};
