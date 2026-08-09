require("dotenv").config();
const bcrypt = require("bcryptjs");
const db = require("./src/db/database");

// ─────────────────────────────────────────
// Sample users with different privileges
// ─────────────────────────────────────────
const users = [
  {
    email: "admin@example.com",
    password: "admin123",
    privileges: "admin,read,write,delete",
  },
  {
    email: "editor@example.com",
    password: "editor123",
    privileges: "read,write",
  },
  {
    email: "viewer@example.com",
    password: "viewer123",
    privileges: "read",
  },
];

// ─────────────────────────────────────────
// Insert users into database
// ─────────────────────────────────────────
const seedUsers = () => {
  console.log("\n🌱 Starting database seeding...\n");

  const insert = db.prepare(`
    INSERT OR IGNORE INTO users 
    (email, password, privileges)
    VALUES (?, ?, ?)
  `);

  users.forEach((user) => {
    // Hash password with salt rounds = 10
    const hashedPassword = bcrypt.hashSync(user.password, 10);

    const result = insert.run(
      user.email,
      hashedPassword,
      user.privileges
    );

    if (result.changes > 0) {
      console.log(`✅ Created user: ${user.email}`);
      console.log(`   Privileges : ${user.privileges}`);
      console.log(`   Password   : ${user.password} (hashed in DB)\n`);
    } else {
      console.log(`⚠️  User already exists: ${user.email}\n`);
    }
  });

  console.log("🎉 Seeding complete!\n");

  // Show all users
  const allUsers = db
    .prepare("SELECT id, email, privileges, is_active FROM users")
    .all();

  console.log("📋 Users in database:");
  console.table(allUsers);
};

seedUsers();
process.exit(0);