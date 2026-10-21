
const pool = require("../db");

const {
    saveTransaction,
    getTransactionsByUser,
    getMonthlyTransactions,
    setMonthlyStartingBalance,
    getMonthlyStartingBalance
} = require("../transactionService");

const isCI =
    process.env.CI === "true" ||
    process.env.GITHUB_ACTIONS === "true";

const runDatabaseTest = isCI ? test.skip : test;

let testUserId;
let testCategoryId;

beforeAll(async () => {
    if (isCI) {
        return;
    }

    const userResult = await pool.query(`
        INSERT INTO users (
            username,
            email,
            password_hash
        )
        VALUES (
            'transaction_test_user',
            'transaction_test@example.com',
            'test-password'
        )
        RETURNING user_id;
    `);

    testUserId = userResult.rows[0].user_id;

    const categoryResult = await pool.query(`
        INSERT INTO categories (
            user_id,
            category_name
        )
        VALUES (
            $1,
            'Transaction Test Category'
        )
        RETURNING category_id;
    `, [testUserId]);

    testCategoryId = categoryResult.rows[0].category_id;
});

runDatabaseTest("saveTransaction stores a transaction", async () => {
    const transaction = await saveTransaction({
        userId: testUserId,
        categoryId: testCategoryId,
        description: "Test grocery purchase",
        amount: 25.50,
        transactionDate: "2026-10-06",
        transactionType: "Expense",
        source: "Test Source",
        note: "Test transaction"
    });

    expect(transaction.user_id).toBe(testUserId);
    expect(transaction.category_id).toBe(testCategoryId);
    expect(transaction.description).toBe("Test grocery purchase");
    expect(Number(transaction.amount)).toBe(25.50);
    expect(transaction.transaction_date.toISOString().startsWith("2026-10-06")).toBe(true);
    expect(transaction.transaction_type).toBe("Expense");
    expect(transaction.source).toBe("Test Source");
    expect(transaction.note).toBe("Test transaction");
});

runDatabaseTest("getTransactionsByUser retrieves the user's transactions", async () => {
    const transactions = await getTransactionsByUser(testUserId);

    expect(Array.isArray(transactions)).toBe(true);
    expect(
        transactions.some(
            transaction =>
                transaction.description === "Test grocery purchase" &&
                transaction.source === "Test Source"
        )
    ).toBe(true);
});

runDatabaseTest("getMonthlyTransactions retrieves transactions for the requested month", async () => {
    const transactions = await getMonthlyTransactions({
        userId: testUserId,
        balanceMonth: 10,
        balanceYear: 2026
    });

    expect(
        transactions.some(
            transaction =>
                transaction.description === "Test grocery purchase"
        )
    ).toBe(true);
});

runDatabaseTest("monthly starting balance can be set and retrieved", async () => {
    await setMonthlyStartingBalance({
        userId: testUserId,
        startingBalance: 2000.00,
        balanceMonth: 10,
        balanceYear: 2026
    });

    const balance = await getMonthlyStartingBalance({
        userId: testUserId,
        balanceMonth: 10,
        balanceYear: 2026
    });

    expect(balance.user_id).toBe(testUserId);
    expect(Number(balance.starting_balance)).toBe(2000.00);
    expect(balance.balance_month).toBe(10);
    expect(balance.balance_year).toBe(2026);
});

afterAll(async () => {
    if (isCI) {
        return;
    }

    try {
        await pool.query(`
            DELETE FROM transactions
            WHERE user_id = $1
              AND category_id = $2
              AND description = 'Test grocery purchase'
              AND source = 'Test Source'
              AND note = 'Test transaction';
        `, [testUserId, testCategoryId]);

        await pool.query(`
            DELETE FROM monthly_starting_balances
            WHERE user_id = $1
              AND balance_month = 10
              AND balance_year = 2026;
        `, [testUserId]);

        await pool.query(`
            DELETE FROM categories
            WHERE category_id = $1;
        `, [testCategoryId]);

        await pool.query(`
            DELETE FROM users
            WHERE user_id = $1;
        `, [testUserId]);
    } finally {
        await pool.end();
    }
});
