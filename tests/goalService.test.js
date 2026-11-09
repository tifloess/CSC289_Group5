
const pool = require("../db");

const {
    saveGoal,
    getGoalsByUser
} = require("../goalService");

const isCI =
    process.env.CI === "true" ||
    process.env.GITHUB_ACTIONS === "true";

const runDatabaseTest = isCI ? test.skip : test;

let testUserId;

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
            'goal_test_user',
            'goal_test@example.com',
            'test-password'
        )
        RETURNING user_id;
    `);

    testUserId = userResult.rows[0].user_id;
});

runDatabaseTest("saveGoal stores a savings goal", async () => {
    const goal = await saveGoal({
        userId: testUserId,
        goalName: "Emergency Fund Test",
        targetAmount: 5000.00,
        goalCategory: "Emergency Fund",
        targetDate: "2027-12-31"
    });

    expect(goal.user_id).toBe(testUserId);
    expect(goal.goal_name).toBe("Emergency Fund Test");
    expect(Number(goal.target_amount)).toBe(5000.00);
    expect(Number(goal.current_amount)).toBe(0);
    expect(goal.goal_category).toBe("Emergency Fund");
    expect(goal.target_date.toISOString().startsWith("2027-12-31")).toBe(true);
});

runDatabaseTest("getGoalsByUser retrieves the user's savings goals", async () => {
    const goals = await getGoalsByUser(testUserId);

    expect(Array.isArray(goals)).toBe(true);

    expect(
        goals.some(
            goal => goal.goal_name === "Emergency Fund Test"
        )
    ).toBe(true);
});

afterAll(async () => {
    if (isCI) {
        return;
    }

    try {
        await pool.query(`
            DELETE FROM goals
            WHERE user_id = $1;
        `, [testUserId]);

        await pool.query(`
            DELETE FROM users
            WHERE user_id = $1;
        `, [testUserId]);
    } finally {
        await pool.end();
    }
});