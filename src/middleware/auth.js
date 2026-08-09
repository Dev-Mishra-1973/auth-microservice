const jwt = require("jsonwebtoken");

// ─────────────────────────────────────────
// Verify JWT Token Middleware
// ─────────────────────────────────────────
const verifyToken = (req, res, next) => {
  // Get token from header
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];
  // Format: "Bearer <token>"

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Access denied. No token provided.",
    });
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(403).json({
      success: false,
      message: "Invalid or expired token.",
    });
  }
};

// ─────────────────────────────────────────
// Check specific privilege Middleware
// ─────────────────────────────────────────
const requirePrivilege = (privilege) => {
  return (req, res, next) => {
    const userPrivileges = req.user.privileges || [];

    if (!userPrivileges.includes(privilege)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Requires '${privilege}' privilege.`,
      });
    }
    next();
  };
};

module.exports = {
  verifyToken,
  requirePrivilege,
};