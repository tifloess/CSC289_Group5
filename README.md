# BudgetBuddy

BudgetBuddy is a budget-tracking application designed to help users manage their finances. The application supports tracking income and expenses, viewing monthly spending, managing budgets, and creating savings goals.

## Local Environment Setup

### Required Tools

Before getting started, make sure you have installed:

- [Node.js](https://nodejs.org/)
- [PostgreSQL](https://www.postgresql.org/)
- [pgAdmin 4](https://www.pgadmin.org/)
- [Visual Studio Code](https://code.visualstudio.com/)
- [Git](https://git-scm.com/)

### 1. Clone the Project

Open a terminal and navigate to the folder where you want to store the project.

Run:

```bash
git clone https://github.com/tifloess/CSC289_Group5.git
```

Open the cloned `CSC289_Group5` folder in Visual Studio Code.

### 2. Install Node.js Packages

Open a terminal in the project root directory and run:

```bash
npm install
```

This installs the project dependencies listed in `package.json`.

### 3. Create the PostgreSQL Database

Open pgAdmin 4 and connect to your PostgreSQL server.

1. Right-click **Databases**.
2. Select **Create → Database**.
3. Enter the database name:

   `BudgetBuddy`

4. Save the database.

### 4. Create the Database Tables

The project includes a SQL schema file that creates the database tables.

In pgAdmin 4:

1. Select the `BudgetBuddy` database.
2. Open **Tools → Query Tool**.
3. Open the project's `database/schema.sql` file.
4. Copy its contents into the Query Tool.
5. Execute the script.

The schema creates the following six tables:

- `users` – Stores application user information.
- `categories` – Stores transaction categories associated with users.
- `transactions` – Stores income and expense transactions.
- `budgets` – Stores monthly category budgets.
- `monthly_starting_balances` – Stores each user's starting balance for a given month.
- `goals` – Stores user savings goals.

### 5. Configure Environment Variables

In the project root directory, create a file named `.env`.

Add the following configuration:

```env
DB_USER=postgres
DB_PASSWORD=your_postgresql_password
DB_HOST=localhost
DB_NAME=BudgetBuddy
DB_PORT=5432
```

Replace `your_postgresql_password` with the password for your PostgreSQL database user.

**Important:** The `DB_USER` value should match your PostgreSQL username. The password should be the password for that PostgreSQL account, not your pgAdmin application password.

Do not commit the `.env` file to GitHub. It contains private database credentials and is excluded through `.gitignore`.

### 6. Start the Application

From the project root directory, run:

```bash
npm start
```

This starts the BudgetBuddy Express server.

### 7. Verify the Application

Open the following address in your browser:

[http://localhost:3000/api/health](http://localhost:3000/api/health)

A successful connection should return a response indicating that the API and database are connected.

Next, open the dashboard:

[http://localhost:3000/dashboard.html](http://localhost:3000/dashboard.html)

### 8. Run Project Tests

To execute the project's automated tests, run:

```bash
npm test
```

Some database-dependent integration tests are skipped automatically in GitHub Actions and require a local PostgreSQL database to run.

## Application Workflow

<img width="1012" height="705" alt="BudgetBuddy Application Workflow" src="https://github.com/user-attachments/assets/4459fb43-7c88-406e-ae3d-311f6d264b44" />