const pool = require("../db");

const {
    saveTransaction,
    setMonthlyStartingBalance,
    getMonthlyStartingBalance
} = require("../transactionService");

test("saveTransaction stores a transaction", async () => {
    const transaction = await saveTransaction({
        userId: 1,
        categoryId: 1,
        amount: 25.50,
        transactionDate: "2026-10-06",
        transactionType: "Expense",
        source: "Test Source",
        note: "Test transaction"
    });

    expect(transaction.user_id).toBe(1);
    expect(transaction.category_id).toBe(1);
    expect(Number(transaction.amount)).toBe(25.50);
    expect(transaction.transaction_date.toISOString().startsWith("2026-10-06")).toBe(true);
    expect(transaction.transaction_type).toBe("Expense");
    expect(transaction.source).toBe("Test Source");
    expect(transaction.note).toBe("Test transaction");
});

test("monthly starting balance can be set and retrieved", async () => {
    await setMonthlyStartingBalance({
        userId: 1,
        startingBalance: 2000.00,
        balanceMonth: 10,
        balanceYear: 2026
    });

    const balance = await getMonthlyStartingBalance({
        userId: 1,
        balanceMonth: 10,
        balanceYear: 2026
    });

    expect(balance.user_id).toBe(1);
    expect(Number(balance.starting_balance)).toBe(2000.00);
    expect(balance.balance_month).toBe(10);
    expect(balance.balance_year).toBe(2026);
});

afterAll(async () => {
    await pool.query(`
        DELETE FROM transactions
        WHERE user_id = 1
          AND category_id = 1
          AND source = 'Test Source'
          AND note = 'Test transaction';
    `);

    await pool.query(`
        DELETE FROM monthly_starting_balances
        WHERE user_id = 1
          AND balance_month = 10
          AND balance_year = 2026;
    `);

    await pool.end();
});