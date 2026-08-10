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
// POST /auth/signup
// Public - Creates user with default 'read' privilege
// ─────────────────────────────────────────
router.post("/signup", (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: "Email and password are required",
    });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      success: false,
      message: "Invalid email format",
    });
  }

  if (password.length < 6) {
    return res.status(400).json({
      success: false,
      message: "Password must be at least 6 characters",
    });
  }

  try {
    // Check if user exists
    const existingUser = db
      .prepare("SELECT id FROM users WHERE email = ?")
      .get(email);

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "User already exists with this email",
      });
    }

    // Hash password
    const hashedPassword = bcrypt.hashSync(password, 10);

    // Create user with default 'read' privilege
    const result = db
      .prepare(
        `INSERT INTO users (email, password, privileges) 
         VALUES (?, ?, ?)`
      )
      .run(email, hashedPassword, "read");

    return res.status(201).json({
      success: true,
      message: "Account created successfully. You have 'read' privilege by default.",
      user: {
        id: result.lastInsertRowid,
        email: email,
        privileges: ["read"],
      },
    });
  } catch (error) {
    console.error("Signup error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// ─────────────────────────────────────────
// POST /auth/login
// ─────────────────────────────────────────
router.post("/login", (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      isValid: false,
      message: "Email and password are required",
    });
  }

  try {
    const user = db
      .prepare("SELECT * FROM users WHERE email = ?")
      .get(email);

    if (!user) {
      return res.status(401).json({
        success: false,
        isValid: false,
        message: "Invalid email or password",
      });
    }

    if (!user.is_active) {
      return res.status(403).json({
        success: false,
        isValid: false,
        message: "Account is disabled. Contact admin.",
      });
    }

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

    const privilegesList = user.privileges
      .split(",")
      .map((p) => p.trim());

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        privileges: privilegesList,
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "24h" }
    );

    return res.status(200).json({
      success: true,
      isValid: true,
      message: "Login successful",
      token: token,
      user: {
        id: user.id,
        email: user.email,
        privileges: privilegesList,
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

    return res.status(200).json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        privileges: user.privileges.split(",").map((p) => p.trim()),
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
// POST /auth/request-privilege
// User requests additional privilege
// ─────────────────────────────────────────
router.post("/request-privilege", verifyToken, (req, res) => {
  const { privilege, reason } = req.body;

  if (!privilege) {
    return res.status(400).json({
      success: false,
      message: "Privilege is required",
    });
  }

  const validPrivileges = ["read", "write", "delete", "admin"];
  if (!validPrivileges.includes(privilege)) {
    return res.status(400).json({
      success: false,
      message: "Invalid privilege. Choose from: read, write, delete, admin",
    });
  }

  try {
    // Check if user already has this privilege
    if (req.user.privileges.includes(privilege)) {
      return res.status(400).json({
        success: false,
        message: `You already have '${privilege}' privilege`,
      });
    }

    // Check for pending request
    const existing = db
      .prepare(
        `SELECT id FROM privilege_requests 
         WHERE user_id = ? AND requested_privilege = ? AND status = 'pending'`
      )
      .get(req.user.id, privilege);

    if (existing) {
      return res.status(400).json({
        success: false,
        message: `You already have a pending request for '${privilege}' privilege`,
      });
    }

    // Create request
    const result = db
      .prepare(
        `INSERT INTO privilege_requests 
         (user_id, user_email, requested_privilege, reason) 
         VALUES (?, ?, ?, ?)`
      )
      .run(req.user.id, req.user.email, privilege, reason || "");

    return res.status(201).json({
      success: true,
      message: `Request for '${privilege}' privilege submitted. Waiting for admin approval.`,
      request: {
        id: result.lastInsertRowid,
        privilege: privilege,
        status: "pending",
      },
    });
  } catch (error) {
    console.error("Request error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// ─────────────────────────────────────────
// GET /auth/my-requests
// User views their own requests
// ─────────────────────────────────────────
router.get("/my-requests", verifyToken, (req, res) => {
  try {
    const requests = db
      .prepare(
        `SELECT id, requested_privilege, reason, status, 
                created_at, reviewed_at, reviewed_by
         FROM privilege_requests 
         WHERE user_id = ? 
         ORDER BY created_at DESC`
      )
      .all(req.user.id);

    return res.status(200).json({
      success: true,
      requests: requests,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// ─────────────────────────────────────────
// GET /auth/all-requests
// Admin views all pending requests
// ─────────────────────────────────────────
router.get(
  "/all-requests",
  verifyToken,
  requirePrivilege("admin"),
  (req, res) => {
    try {
      const requests = db
        .prepare(
          `SELECT * FROM privilege_requests 
           ORDER BY 
             CASE status 
               WHEN 'pending' THEN 1 
               WHEN 'approved' THEN 2 
               WHEN 'rejected' THEN 3 
             END,
             created_at DESC`
        )
        .all();

      return res.status(200).json({
        success: true,
        requests: requests,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  }
);

// ─────────────────────────────────────────
// POST /auth/review-request/:id
// Admin approves or rejects request
// ─────────────────────────────────────────
router.post(
  "/review-request/:id",
  verifyToken,
  requirePrivilege("admin"),
  (req, res) => {
    const { id } = req.params;
    const { action } = req.body; // 'approve' or 'reject'

    if (!["approve", "reject"].includes(action)) {
      return res.status(400).json({
        success: false,
        message: "Action must be 'approve' or 'reject'",
      });
    }

    try {
      const request = db
        .prepare("SELECT * FROM privilege_requests WHERE id = ?")
        .get(id);

      if (!request) {
        return res.status(404).json({
          success: false,
          message: "Request not found",
        });
      }

      if (request.status !== "pending") {
        return res.status(400).json({
          success: false,
          message: `Request already ${request.status}`,
        });
      }

      const newStatus = action === "approve" ? "approved" : "rejected";

      // Update request status
      db.prepare(
        `UPDATE privilege_requests 
         SET status = ?, reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP 
         WHERE id = ?`
      ).run(newStatus, req.user.email, id);

      // If approved, add privilege to user
      if (action === "approve") {
        const user = db
          .prepare("SELECT privileges FROM users WHERE id = ?")
          .get(request.user_id);

        const currentPrivileges = user.privileges
          .split(",")
          .map((p) => p.trim());

        if (!currentPrivileges.includes(request.requested_privilege)) {
          currentPrivileges.push(request.requested_privilege);
          const newPrivileges = currentPrivileges.join(",");

          db.prepare(
            "UPDATE users SET privileges = ? WHERE id = ?"
          ).run(newPrivileges, request.user_id);
        }
      }

      return res.status(200).json({
        success: true,
        message: `Request ${newStatus} successfully`,
      });
    } catch (error) {
      console.error("Review error:", error);
      return res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  }
);

// ─────────────────────────────────────────
// Protected Test Routes
// ─────────────────────────────────────────
router.get("/admin", verifyToken, requirePrivilege("admin"), (req, res) => {
  return res.status(200).json({
    success: true,
    message: "Welcome Admin 👑",
    data: { dashboard: "admin panel", access: "full" },
  });
});

router.get("/editor", verifyToken, requirePrivilege("write"), (req, res) => {
  return res.status(200).json({
    success: true,
    message: "Welcome Editor ✏️",
    data: { dashboard: "editor panel", access: "read, write" },
  });
});

router.get("/viewer", verifyToken, requirePrivilege("read"), (req, res) => {
  return res.status(200).json({
    success: true,
    message: "Welcome Viewer 👁️",
    data: { dashboard: "viewer panel", access: "read only" },
  });
});

module.exports = router;