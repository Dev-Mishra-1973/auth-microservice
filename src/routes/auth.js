const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../db/database");
const {
  verifyToken,
  requirePrivilege,
} = require("../middleware/auth");

// ─────────────────────────────────────────
// POST /auth/login
// Public Route
// Body: { email, password }
// ─────────────────────────────────────────
router.post("/login", (req, res) => {
  const { email, password } = req.body;

  // ── Validate Input ──
  if (!email || !password) {
    return res.status(400).json({
      success: false,
      isValid: false,
      message: "Email and password are required",
    });
  }

  // ── Email Format Check ──
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      success: false,
      isValid: false,
      message: "Invalid email format",
    });
  }

  try {
    // ── Find User by Email ──
    const user = db
      .prepare("SELECT * FROM users WHERE email = ?")
      .get(email);

    // ── User Not Found ──
    if (!user) {
      return res.status(401).json({
        success: false,
        isValid: false,
        message: "Invalid email or password",
      });
    }

    // ── Account Disabled ──
    if (!user.is_active) {
      return res.status(403).json({
        success: false,
        isValid: false,
        message: "Account is disabled. Contact admin.",
      });
    }

    // ── Verify Password ──
    const isPasswordValid = bcrypt.compareSync(
      password,
      user.password
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        isValid: false,
        message: "Invalid email or password",
      });
    }

    // ── Parse Privileges ──
    const privilegesList = user.privileges
      .split(",")
      .map((p) => p.trim());

    // ── Generate JWT Token ──
    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        privileges: privilegesList,
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    // ── Success Response ──
    return res.status(200).json({
      success: true,
      isValid: true,
      message: "Login successful",
      token: token,
      user: {
        id: user.id,
        email: user.email,
        privileges: privilegesList,
        createdAt: user.created_at,
      },
    });

  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// ─────────────────────────────────────────
// GET /auth/me
// Protected Route - Any logged in user
// ─────────────────────────────────────────
router.get("/me", verifyToken, (req, res) => {
  try {
    const user = db
      .prepare(
        "SELECT id, email, privileges, created_at FROM users WHERE id = ?"
      )
      .get(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const privilegesList = user.privileges
      .split(",")
      .map((p) => p.trim());

    return res.status(200).json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        privileges: privilegesList,
        createdAt: user.created_at,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// ─────────────────────────────────────────
// GET /auth/admin
// Protected - Admin only
// ─────────────────────────────────────────
router.get(
  "/admin",
  verifyToken,
  requirePrivilege("admin"),
  (req, res) => {
    return res.status(200).json({
      success: true,
      message: "Welcome Admin 👑",
      data: {
        dashboard: "admin panel",
        access: "full",
      },
    });
  }
);

// ─────────────────────────────────────────
// GET /auth/editor
// Protected - Write privilege
// ─────────────────────────────────────────
router.get(
  "/editor",
  verifyToken,
  requirePrivilege("write"),
  (req, res) => {
    return res.status(200).json({
      success: true,
      message: "Welcome Editor ✏️",
      data: {
        dashboard: "editor panel",
        access: "read, write",
      },
    });
  }
);

// ─────────────────────────────────────────
// GET /auth/viewer
// Protected - Read privilege
// ─────────────────────────────────────────
router.get(
  "/viewer",
  verifyToken,
  requirePrivilege("read"),
  (req, res) => {
    return res.status(200).json({
      success: true,
      message: "Welcome Viewer 👁️",
      data: {
        dashboard: "viewer panel",
        access: "read only",
      },
    });
  }
);

module.exports = router;