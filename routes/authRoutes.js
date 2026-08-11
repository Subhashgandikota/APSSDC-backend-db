const express = require("express");
const router = express.Router();

const {
  loginUser,
  signupUser,
  forgotPassword,
  resetPassword,
  getLoginStats,
} = require("../controllers/authController");

router.post("/login", loginUser);
router.post("/signup", signupUser);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.get("/stats", getLoginStats);

module.exports = router;
