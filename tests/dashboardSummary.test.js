
const pool = require("../db");

jest.mock("../db", () => ({
    query: jest.fn()
}));

jest.mock("../transactionService", () => ({
    saveTransaction: jest.fn(),
    updateTransaction: jest.fn(),
    getTransactionsByUser: jest.fn(),
    getMonthlyTransactions: jest.fn(),
    getMonthlyStartingBalance: jest.fn()
}));

const {
    getMonthlyTransactions,
    getMonthlyStartingBalance
} = require("../transactionService");

const app = require("../server");

let server;
let baseUrl;

beforeAll(async () => {
    server = app.listen(0, "127.0.0.1");

    await new Promise((resolve, reject) => {
        server.once("listening", resolve);
        server.once("error", reject);
    });

    const address = server.address();
    baseUrl = `http://127.0.0.1:${address.port}`;
});

afterAll(async () => {
    if (server) {
        await new Promise((resolve, reject) => {
            server.close((error) => {
                if (error) {
                    reject(error);
                } else {
                    resolve();
                }
            });
        });
    }
});

beforeEach(() => {
    jest.clearAllMocks();

    pool.query.mockResolvedValue({
        rows: [{ monthly_budget: "200.00" }]
    });

    getMonthlyTransactions.mockResolvedValue([
        {
            transaction_type: "Income",
            amount: "100.00"
        },
        {
            transaction_type: "Expense",
            amount: "20.00"
        },
        {
            transaction_type: "Expense",
            amount: "8.00"
        }
    ]);

    getMonthlyStartingBalance.mockResolvedValue({
        starting_balance: "50.00"
    });
});

// Test normal dashboard summary calculations.
test("returns the correct dashboard summary calculations", async () => {
    const response = await fetch(
        `${baseUrl}/api/dashboard-summary?userId=6&month=2&year=2025`
    );

    const result = await response.json();

    expect(response.status).toBe(200);

    expect(result).toEqual({
        userId: 6,
        month: 2,
        year: 2025,
        monthlyBudget: 200,
        monthlyIncome: 100,
        totalSpent: 28,
        budgetRemaining: 172,
        budgetUsedPercentage: 14,
        isOverBudget: false,
        startingBalance: 50,
        remaining: 122,
        averageDailySpend: 1
    });
});

// Test spending that exceeds the monthly budget.
test("identifies when spending exceeds the monthly budget", async () => {
    pool.query.mockResolvedValue({
        rows: [{ monthly_budget: "100.00" }]
    });

    getMonthlyTransactions.mockResolvedValue([
        {
            transaction_type: "Expense",
            amount: "125.00"
        }
    ]);

    const response = await fetch(
        `${baseUrl}/api/dashboard-summary?userId=6&month=2&year=2025`
    );

    const result = await response.json();

    expect(response.status).toBe(200);
    expect(result.budgetRemaining).toBe(-25);
    expect(result.budgetUsedPercentage).toBe(125);
    expect(result.isOverBudget).toBe(true);
});

// Test a user who has not entered a monthly budget.
test("handles a user with no monthly budget", async () => {
    pool.query.mockResolvedValue({
        rows: [{ monthly_budget: "0.00" }]
    });

    getMonthlyTransactions.mockResolvedValue([
        {
            transaction_type: "Expense",
            amount: "28.00"
        }
    ]);

    const response = await fetch(
        `${baseUrl}/api/dashboard-summary?userId=6&month=2&year=2025`
    );

    const result = await response.json();

    expect(response.status).toBe(200);
    expect(result.monthlyBudget).toBe(0);
    expect(result.budgetRemaining).toBeNull();
    expect(result.budgetUsedPercentage).toBeNull();
    expect(result.isOverBudget).toBe(false);
});

// Test that the API rejects a missing user ID.
test("rejects a missing userId", async () => {
    const response = await fetch(
        `${baseUrl}/api/dashboard-summary?month=2&year=2025`
    );

    const result = await response.json();

    expect(response.status).toBe(400);
    expect(result.error).toBe("A valid positive userId is required.");
    expect(pool.query).not.toHaveBeenCalled();
});

// Test that the API rejects an invalid month.
test("rejects an invalid month", async () => {
    const response = await fetch(
        `${baseUrl}/api/dashboard-summary?userId=6&month=13&year=2025`
    );

    const result = await response.json();

    expect(response.status).toBe(400);
    expect(result.error).toBe("Provide a valid month (1-12) and year.");
    expect(pool.query).not.toHaveBeenCalled();
});

// Test how the API handles a database failure.
test("returns an error when the database query fails", async () => {
    const consoleError = jest
        .spyOn(console, "error")
        .mockImplementation(() => {});

    pool.query.mockRejectedValue(
        new Error("Simulated database failure")
    );

    try {
        const response = await fetch(
            `${baseUrl}/api/dashboard-summary?userId=6&month=2&year=2025`
        );

        const result = await response.json();

        expect(response.status).toBe(500);
        expect(result.error).toBe("Unable to retrieve dashboard summary.");
    } finally {
        consoleError.mockRestore();
    }
});
