require("dotenv").config();
const express = require("express");
const app = express();

// ─────────────────────────────────────────
// Middleware
// ─────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ─────────────────────────────────────────
// Request Logger
// ─────────────────────────────────────────
app.use((req, res, next) => {
  console.log(
    `[${new Date().toISOString()}] ${req.method} ${req.path}`
  );
  next();
});

// ─────────────────────────────────────────
// Routes
// ─────────────────────────────────────────
const authRoutes = require("./src/routes/auth");
app.use("/auth", authRoutes);

// ─────────────────────────────────────────
// Health Check
// ─────────────────────────────────────────
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
  });
});

// ─────────────────────────────────────────
// Root
// ─────────────────────────────────────────
app.get("/", (req, res) => {
  res.status(200).json({
    message: "🚀 Auth API is running",
    endpoints: {
      health: "GET /health",
      login: "POST /auth/login",
      me: "GET /auth/me",
      admin: "GET /auth/admin",
      editor: "GET /auth/editor",
      viewer: "GET /auth/viewer",
    },
  });
});

// ─────────────────────────────────────────
// 404 Handler
// ─────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// ─────────────────────────────────────────
// Global Error Handler
// ─────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error("Error:", err.stack);
  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
});

// ─────────────────────────────────────────
// Start Server
// ─────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("\n🚀 Server started successfully");
  console.log(`📡 Running on: http://localhost:${PORT}`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV}`);
  console.log("\n📋 Available endpoints:");
  console.log(`   GET  http://localhost:${PORT}/`);
  console.log(`   GET  http://localhost:${PORT}/health`);
  console.log(`   POST http://localhost:${PORT}/auth/login`);
  console.log(`   GET  http://localhost:${PORT}/auth/me`);
  console.log(`   GET  http://localhost:${PORT}/auth/admin`);
  console.log(`   GET  http://localhost:${PORT}/auth/editor`);
  console.log(`   GET  http://localhost:${PORT}/auth/viewer\n`);
});