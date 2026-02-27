import * as SQLite from "expo-sqlite";

const db = SQLite.openDatabaseSync("splitmate.db");

// INIT DATABASE
export const initDatabase = () => {
  // ✅ DO NOT DROP TABLES — this preserves user data

  db.execSync(`

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      phone TEXT UNIQUE,
      password TEXT
    );

    CREATE TABLE IF NOT EXISTS friends (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER,
      name TEXT,
      phone TEXT
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER,
      title TEXT,
      amount REAL,
      date TEXT
    );

    CREATE TABLE IF NOT EXISTS splits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      expense_id INTEGER,
      friend_id INTEGER,
      amount REAL
    );

  `);
};

// USER AUTH

export const createUser = (name: string, phone: string, password: string) => {
  return db.runSync(
    `INSERT INTO users (name, phone, password)
     VALUES (?, ?, ?)`,
    [name, phone, password],
  );
};

export const loginUser = (phone: string, password: string) => {
  return db.getFirstSync(
    `SELECT * FROM users
     WHERE phone = ? AND password = ?`,
    [phone, password],
  );
};

// FRIENDS

export const addFriend = (userId: number, name: string, phone: string) => {
  return db.runSync(
    `INSERT INTO friends (userId, name, phone)
     VALUES (?, ?, ?)`,
    [userId, name, phone],
  );
};

export const getFriends = (userId: number) => {
  return db.getAllSync(
    `SELECT * FROM friends
     WHERE userId = ?`,
    [userId],
  );
};

// EXPENSES

export const addExpense = (
  userId: number,
  title: string,
  amount: number,
  date: string,
) => {
  return db.runSync(
    `INSERT INTO expenses (userId, title, amount, date)
     VALUES (?, ?, ?, ?)`,
    [userId, title, amount, date],
  );
};

export const getExpenses = (userId: number) => {
  return db.getAllSync(
    `SELECT * FROM expenses
     WHERE userId = ?
     ORDER BY date ASC`,
    [userId],
  );
};

// SPLITS

export const addSplit = (
  expenseId: number,
  friendId: number,
  amount: number,
) => {
  return db.runSync(
    `INSERT INTO splits (expense_id, friend_id, amount)
     VALUES (?, ?, ?)`,
    [expenseId, friendId, amount],
  );
};

export const getSplitsByExpense = (expenseId: number) => {
  return db.getAllSync(
    `SELECT * FROM splits
     WHERE expense_id = ?`,
    [expenseId],
  );
};

// REQUIRED FOR PIE CHART ANALYTICS

export const getSplitsWithFriends = (userId: number) => {
  return db.getAllSync(
    `
    SELECT 
      splits.id,
      splits.amount,
      friends.name,
      friends.phone
    FROM splits
    JOIN friends 
      ON splits.friend_id = friends.id
    JOIN expenses 
      ON splits.expense_id = expenses.id
    WHERE expenses.userId = ?
    `,
    [userId],
  );
};

// UPDATE FRIEND

export const updateFriend = (id: number, name: string, phone: string) => {
  db.runSync(
    `UPDATE friends
     SET name = ?, phone = ?
     WHERE id = ?`,
    [name, phone, id],
  );
};

// DELETE FRIEND

export const deleteFriend = (id: number) => {
  db.runSync(
    `DELETE FROM friends
     WHERE id = ?`,
    [id],
  );
};

// FULL ANALYTICS

export const getFullAnalytics = (userId: number) => {
  return db.getAllSync(
    `
    SELECT
      expenses.id,
      expenses.title,
      expenses.amount,
      expenses.date,
      friends.name,
      splits.amount as splitAmount
    FROM expenses
    LEFT JOIN splits 
      ON expenses.id = splits.expense_id
    LEFT JOIN friends 
      ON splits.friend_id = friends.id
    WHERE expenses.userId = ?
    ORDER BY expenses.date ASC
    `,
    [userId],
  );
};

// FRIEND SPLIT TOTALS (PIE CHART)

export const getFriendSplitAnalytics = (userId: number) => {
  return db.getAllSync(
    `
    SELECT 
      friends.id as friendId,
      friends.name,
      SUM(splits.amount) as total
    FROM splits
    JOIN friends 
      ON splits.friend_id = friends.id
    JOIN expenses 
      ON splits.expense_id = expenses.id
    WHERE expenses.userId = ?
    GROUP BY friends.id
    `,
    [userId],
  );
};

export default db;
