**BudgetBuddy**

BudgetBuddy is a budget tracking application tool which helps create a monthly budget. Track Income and expenses. 

**Local Environment Setup Detailed**

**Required Tools:**

Node.js

PostgreSQL

VSCode and Git

**Clone the project in Git and open locally** 

**Install the Node packages to the project root**

Open the VS Code terminal and run: 

npm install 

**Create the database in PostgreSQL** 

Create budget_tracker in PGAdmin 

Open Tools -> Query tool and run the following to create the tables and test rows: 

CREATE TABLE users (

    user_id SERIAL PRIMARY KEY,
    
    email TEXT UNIQUE NOT NULL
    
);

CREATE TABLE categories (

    category_id SERIAL PRIMARY KEY,
    
    name TEXT NOT NULL
    
);

CREATE TABLE transactions (

    transaction_id SERIAL PRIMARY KEY,
    
    user_id INTEGER NOT NULL REFERENCES users(user_id),
    
    category_id INTEGER NOT NULL REFERENCES categories(category_id),
    
    description TEXT NOT NULL,
    
    amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
    
    transaction_date DATE NOT NULL,
    
    transaction_type TEXT NOT NULL CHECK (transaction_type IN ('Income', 'Expense')),
    
    source TEXT,
    
    note TEXT
    
);

CREATE TABLE monthly_starting_balances (

    user_id INTEGER NOT NULL REFERENCES users(user_id),
    
    starting_balance NUMERIC(12,2) NOT NULL,
    
    balance_month INTEGER NOT NULL CHECK (balance_month BETWEEN 1 AND 12),
    
    balance_year INTEGER NOT NULL,
    
    UNIQUE (user_id, balance_month, balance_year)
    
);

CREATE TABLE budgets (

    budget_id     SERIAL PRIMARY KEY,

    user_id       INTEGER NOT NULL REFERENCES users(user_id),

    category_id   INTEGER REFERENCES categories(category_id),

    budget_month  INTEGER NOT NULL CHECK (budget_month BETWEEN 1 AND 12),

    budget_year   INTEGER NOT NULL,

    budget_amount NUMERIC(12,2) NOT NULL CHECK (budget_amount >= 0)
    
);

INSERT INTO users (user_id, email) VALUES (6, 'test@example.com');

INSERT INTO categories (category_id, name) VALUES (6, 'General');

SELECT setval(pg_get_serial_sequence('users', 'user_id'), 6);

SELECT setval(pg_get_serial_sequence('categories', 'category_id'), 6); 

**In the project root create .env, replace DB_PASSWORD with your PG Admin password**

DB_USER=postgres

DB_PASSWORD=your_postgres_password

DB_HOST=localhost

DB_NAME=budget_tracker

DB_PORT=5432 

**Start the server** 

node server.js 

**Verify it's running**

Open http://localhost:3000/api/health. It should show "status": "ok".

Then open http://localhost:3000/dashboard.html.

**Applicaton Workflow** 

<img width="1012" height="705" alt="image" src="https://github.com/user-attachments/assets/4459fb43-7c88-406e-ae3d-311f6d264b44" />
