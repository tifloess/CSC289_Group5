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
        startingBalance: 50,
        remaining: 122,
        averageDailySpend: 1
    });
});

test("rejects a missing userId", async () => {
    const response = await fetch(
        `${baseUrl}/api/dashboard-summary?month=2&year=2025`
    );

    const result = await response.json();

    expect(response.status).toBe(400);
    expect(result.error).toBe("A valid positive userId is required.");
    expect(pool.query).not.toHaveBeenCalled();
});

test("rejects an invalid month", async () => {
    const response = await fetch(
        `${baseUrl}/api/dashboard-summary?userId=6&month=13&year=2025`
    );

    const result = await response.json();

    expect(response.status).toBe(400);
    expect(result.error).toBe("Provide a valid month (1-12) and year.");
    expect(pool.query).not.toHaveBeenCalled();
});

test("returns an error when the database query fails", async () => {
    const consoleError = jest
        .spyOn(console, "error")
        .mockImplementation(() => {});

    pool.query.mockRejectedValue(new Error("Simulated database failure"));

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