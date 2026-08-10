const Database = require("better-sqlite3");
const path = require("path");

const db = new Database(
  path.join(__dirname, "../../app.db"),
  {
    verbose: process.env.NODE_ENV === "development" 
      ? console.log 
      : null,
  }
);

db.pragma("journal_mode = WAL");

// ─────────────────────────────────────────
// Users Table
// ─────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    email       TEXT UNIQUE NOT NULL,
    password    TEXT NOT NULL,
    privileges  TEXT NOT NULL DEFAULT 'read',
    is_active   INTEGER NOT NULL DEFAULT 1,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// ─────────────────────────────────────────
// Privilege Requests Table
// ─────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS privilege_requests (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id           INTEGER NOT NULL,
    user_email        TEXT NOT NULL,
    requested_privilege TEXT NOT NULL,
    reason            TEXT,
    status            TEXT NOT NULL DEFAULT 'pending',
    reviewed_by       TEXT,
    created_at        DATETIME DEFAULT CURRENT_TIMESTAMP,
    reviewed_at       DATETIME,
    FOREIGN KEY (user_id) REFERENCES users(id)
  )
`);

console.log("✅ Database connected");
console.log("✅ Tables ready");

module.exports = db;