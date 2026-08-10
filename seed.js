require("dotenv").config();
const bcrypt = require("bcryptjs");
const db = require("./src/db/database");

const users = [
  {
    email: "admin@example.com",
    password: "admin123",
    privileges: "admin,read,write,delete",
  },
];

const seedUsers = () => {
  console.log("\n🌱 Starting database seeding...\n");

  const insert = db.prepare(`
    INSERT OR IGNORE INTO users 
    (email, password, privileges)
    VALUES (?, ?, ?)
  `);

  users.forEach((user) => {
    const hashedPassword = bcrypt.hashSync(user.password, 10);
    const result = insert.run(
      user.email,
      hashedPassword,
      user.privileges
    );

    if (result.changes > 0) {
      console.log(`✅ Created admin: ${user.email}`);
      console.log(`   Password: ${user.password}\n`);
    } else {
      console.log(`⚠️  Admin already exists\n`);
    }
  });

  console.log("🎉 Seeding complete!\n");
};

seedUsers();
process.exit(0);