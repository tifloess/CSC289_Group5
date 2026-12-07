
const pool = require("./db");

// Save a new savings goal to PostgreSQL.
async function saveGoal({
    userId,
    goalName,
    targetAmount,
    goalCategory,
    targetDate
}) {
    const query = `
        INSERT INTO goals (
            user_id,
            goal_name,
            target_amount,
            goal_category,
            target_date
        )
        VALUES ($1, $2, $3, $4, $5)
        RETURNING *;
    `;

    const values = [
        userId,
        goalName,
        targetAmount,
        goalCategory || null,
        targetDate || null
    ];

    const result = await pool.query(query, values);

    return result.rows[0];
}

// Retrieve all savings goals belonging to a user.
async function getGoalsByUser(userId) {
    const query = `
        SELECT *
        FROM goals
        WHERE user_id = $1
        ORDER BY created_at DESC, goal_id DESC;
    `;

    const result = await pool.query(query, [userId]);

    return result.rows;
}

module.exports = {
    saveGoal,
    getGoalsByUser
};