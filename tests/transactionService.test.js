
const pool = require("../db");

const {
    saveTransaction,
    updateTransaction,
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
let otherTestUserId;
let otherTestCategoryId;
let testTransactionId;

beforeAll(async () => {
    if (isCI) {
        return;
    }

    // Create the first test user.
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

    // Create the first user's category.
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

    // Create a second test user.
    const otherUserResult = await pool.query(`
        INSERT INTO users (
            username,
            email,
            password_hash
        )
        VALUES (
            'transaction_other_test_user',
            'transaction_other_test@example.com',
            'test-password'
        )
        RETURNING user_id;
    `);

    otherTestUserId = otherUserResult.rows[0].user_id;

    // Create the second user's category.
    const otherCategoryResult = await pool.query(`
        INSERT INTO categories (
            user_id,
            category_name
        )
        VALUES (
            $1,
            'Other User Test Category'
        )
        RETURNING category_id;
    `, [otherTestUserId]);

    otherTestCategoryId = otherCategoryResult.rows[0].category_id;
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

    testTransactionId = transaction.transaction_id;
});

runDatabaseTest("saveTransaction rejects another user's category", async () => {
    const transaction = await saveTransaction({
        userId: testUserId,
        categoryId: otherTestCategoryId,
        description: "Transaction ownership test",
        amount: 15.00,
        transactionDate: "2026-10-07",
        transactionType: "Expense",
        source: "Test Source",
        note: "Should be rejected"
    });

    expect(transaction).toBeNull();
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

runDatabaseTest("updateTransaction rejects another user's category", async () => {
    const transaction = await updateTransaction({
        transactionId: testTransactionId,
        userId: testUserId,
        categoryId: otherTestCategoryId,
        description: "Should not update",
        amount: 30.00,
        transactionDate: "2026-10-08",
        transactionType: "Expense",
        source: "Test Source",
        note: "Should be rejected"
    });

    expect(transaction).toBeNull();
});

runDatabaseTest("updateTransaction successfully updates the user's transaction", async () => {
    const transaction = await updateTransaction({
        transactionId: testTransactionId,
        userId: testUserId,
        categoryId: testCategoryId,
        description: "Updated test grocery purchase",
        amount: 30.00,
        transactionDate: "2026-10-09",
        transactionType: "Expense",
        source: "Updated Test Source",
        note: "Updated test transaction"
    });

    expect(transaction).not.toBeNull();
    expect(transaction.transaction_id).toBe(testTransactionId);
    expect(transaction.user_id).toBe(testUserId);
    expect(transaction.category_id).toBe(testCategoryId);
    expect(transaction.description).toBe("Updated test grocery purchase");
    expect(Number(transaction.amount)).toBe(30.00);
    expect(transaction.transaction_type).toBe("Expense");
    expect(transaction.source).toBe("Updated Test Source");
    expect(transaction.note).toBe("Updated test transaction");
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
        // Remove transactions belonging to both test users.
        await pool.query(`
            DELETE FROM transactions
            WHERE user_id IN ($1, $2);
        `, [testUserId, otherTestUserId]);

        // Remove monthly starting balances.
        await pool.query(`
            DELETE FROM monthly_starting_balances
            WHERE user_id IN ($1, $2);
        `, [testUserId, otherTestUserId]);

        // Remove both test categories.
        await pool.query(`
            DELETE FROM categories
            WHERE category_id IN ($1, $2);
        `, [testCategoryId, otherTestCategoryId]);

        // Remove both test users.
        await pool.query(`
            DELETE FROM users
            WHERE user_id IN ($1, $2);
        `, [testUserId, otherTestUserId]);

    } finally {
        await pool.end();
    }
});
