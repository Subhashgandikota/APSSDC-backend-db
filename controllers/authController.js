const LoginLog = require("../models/LoginLog");
const User = require("../models/User");
const { signToken } = require("../middleware/auth");
const sendEmail = require("../utils/sendEmail");

// LOGIN
exports.loginUser = async (req, res) => {
  const { username, password, role } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: "Username and password are required" });
  }

  try {
    const identifier = username.trim();

    // Allow sign-in with either the registered email OR the reference ID
    // (student roll number / staff-admin ID), matched case-insensitively.
    const user = await User.findOne({
      isActive: true,
      $or: [
        { email: identifier.toLowerCase() },
        { referenceId: new RegExp(`^${identifier.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
      ],
    });

    if (!user || !user.verifyPassword(password)) {
      return res.status(401).json({ error: "Invalid username, password, or role" });
    }

    await LoginLog.create({
      username,
      email: user.email,
      role: user.role,
      action: "login",
    });

    res.json({
      message: "Login successful",
      token: signToken(user),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        referenceId: user.referenceId,
      },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// SIGNUP
exports.signupUser = async (req, res) => {
  const { name, username, email, password, role = "student", referenceId } = req.body;
  const userEmail = (email || username || "").toLowerCase();

  if (!name || !userEmail || !password) {
    return res.status(400).json({ error: "Name, email, and password are required" });
  }

  try {
    const exists = await User.findOne({ email: userEmail });
    if (exists) {
      return res.status(409).json({ error: "An account already exists for this email" });
    }

    const user = await User.create({
      name,
      email: userEmail,
      passwordHash: User.hashPassword(password),
      role,
      referenceId,
    });

    await LoginLog.create({
      username: userEmail,
      email: userEmail,
      role,
      action: "signup",
    });

    res.status(201).json({
      message: "Signup successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        referenceId: user.referenceId,
      },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.forgotPassword = async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ error: "Registered email is required" });
  }

  try {
    const user = await User.findOne({ email: email.toLowerCase(), isActive: true });
    if (!user) {
      return res.status(404).json({ error: "No active account found for this email" });
    }

    const resetCode = String(Math.floor(100000 + Math.random() * 900000));
    user.resetCode = resetCode;
    user.resetCodeExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    const emailResult = await sendEmail(
      user.email,
      "Your CLOUD GRADE password reset code",
      `<p>Hi ${user.name || "there"},</p>
       <p>Your verification code is:</p>
       <h2 style="letter-spacing: 4px;">${resetCode}</h2>
       <p>This code expires in 10 minutes. If you didn't request this, you can ignore this email.</p>`
    );

    res.json({
      message: emailResult
        ? "Verification code sent to your registered email"
        : "Verification code generated, but email delivery is not configured — contact an administrator",
      // Only exposed when email sending isn't set up, so testing/dev still works without a mail server
      devResetCode: emailResult ? undefined : resetCode,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.resetPassword = async (req, res) => {
  const { email, code, newPassword } = req.body;

  if (!email || !code || !newPassword) {
    return res.status(400).json({ error: "Email, verification code, and new password are required" });
  }

  try {
    const user = await User.findOne({
      email: email.toLowerCase(),
      resetCode: code,
      resetCodeExpiresAt: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({ error: "Invalid or expired verification code" });
    }

    user.passwordHash = User.hashPassword(newPassword);
    user.resetCode = undefined;
    user.resetCodeExpiresAt = undefined;
    await user.save();

    res.json({ message: "Password reset successful" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// STATS
exports.getLoginStats = async (req, res) => {
  try {
    const totalLogins = await LoginLog.countDocuments({ action: "login" });
    const totalSignups = await LoginLog.countDocuments({ action: "signup" });

    res.json({
      logins: totalLogins,
      signups: totalSignups,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
