const crypto = require("crypto");
const User = require("../models/User");

const signToken = (user) => {
  const payload = {
    id: user._id.toString(),
    role: user.role,
    email: user.email,
    ref: user.referenceId || "",
    exp: Date.now() + 1000 * 60 * 60 * 12,
  };

  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const secret = process.env.JWT_SECRET || "change-this-secret";
  const signature = crypto.createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${signature}`;
};

const verifyToken = (token) => {
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;

  const secret = process.env.JWT_SECRET || "change-this-secret";
  const expected = crypto.createHmac("sha256", secret).update(body).digest("base64url");
  if (signature !== expected) return null;

  const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  if (payload.exp < Date.now()) return null;
  return payload;
};

const requireAuth = async (req, res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const payload = token ? verifyToken(token) : null;

  if (!payload) {
    return res.status(401).json({ error: "Authentication required" });
  }

  const user = await User.findById(payload.id).select("-passwordHash -resetCode -resetCodeExpiresAt");
  if (!user || !user.isActive) {
    return res.status(401).json({ error: "Invalid or inactive account" });
  }

  req.user = user;
  next();
};

const requireRoles = (...roles) => (req, res, next) => {
  if (!req.user) {
    return res.status(403).json({ error: "You do not have permission for this action" });
  }

  const effectiveRoles = [...roles];
  if (roles.includes("admin")) {
    effectiveRoles.push("super_admin");
  }
  if (roles.includes("staff")) {
    effectiveRoles.push(
      "faculty",
      "department_admin",
      "college_admin",
      "university_admin",
      "super_admin",
      "admin"
    );
  }

  if (!effectiveRoles.includes(req.user.role)) {
    return res.status(403).json({ error: "You do not have permission for this action" });
  }
  next();
};

module.exports = {
  requireAuth,
  requireRoles,
  signToken,
};
