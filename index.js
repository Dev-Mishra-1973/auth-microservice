require("dotenv").config();
const express = require("express");
const path = require("path");
const app = express();

// ─────────────────────────────────────────
// Middleware
// ─────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ─────────────────────────────────────────
// Serve Static Frontend Files
// ─────────────────────────────────────────
app.use(express.static(path.join(__dirname, "public")));

// ─────────────────────────────────────────
// Request Logger Middleware
// ─────────────────────────────────────────
app.use((req, res, next) => {
  console.log(
    `[${new Date().toISOString()}] ${req.method} ${req.path}`
  );
  next();
});

// ─────────────────────────────────────────
// API Routes
// ─────────────────────────────────────────
const authRoutes = require("./src/routes/auth");
app.use("/auth", authRoutes);

// ─────────────────────────────────────────
// Health Check Endpoint
// ─────────────────────────────────────────
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "development",
  });
});

// ─────────────────────────────────────────
// API Info Endpoint
// ─────────────────────────────────────────
app.get("/api", (req, res) => {
  res.status(200).json({
    message: "🚀 Auth Microservice API",
    version: "1.0.0",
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
  console.log(`📡 Running on port: ${PORT}`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || "development"}`);
  console.log(`🎨 Frontend: http://localhost:${PORT}`);
  console.log(`📋 API Info: http://localhost:${PORT}/api`);
  console.log(`❤️  Health:  http://localhost:${PORT}/health\n`);

  console.log("📌 Available API endpoints:");
  console.log(`   POST /auth/login`);
  console.log(`   GET  /auth/me`);
  console.log(`   GET  /auth/admin`);
  console.log(`   GET  /auth/editor`);
  console.log(`   GET  /auth/viewer\n`);
});