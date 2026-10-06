const pool = require("./db");

async function saveTransaction({
    userId,
    categoryId,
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
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING *;
    `;

    const values = [
        userId,
        categoryId,
        source,
        amount,
        transactionDate,
        transactionType,
        source,
        note
    ];

    const result = await pool.query(query, values);

    return result.rows[0];
}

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
    setMonthlyStartingBalance,
    getMonthlyStartingBalance
};