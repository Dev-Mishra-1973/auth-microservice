const Database = require("better-sqlite3");
const path = require("path");

// ─────────────────────────────────────────
// Connect to SQLite database
// ─────────────────────────────────────────
const db = new Database(
  path.join(__dirname, "../../app.db"),
  {
    verbose: console.log,
  }
);

// ─────────────────────────────────────────
// Enable WAL mode for better performance
// ─────────────────────────────────────────
db.pragma("journal_mode = WAL");

// ─────────────────────────────────────────
// Create users table if not exists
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

console.log("✅ Database connected");
console.log("✅ Tables ready");

module.exports = db;