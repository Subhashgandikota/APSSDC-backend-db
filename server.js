const express = require("express");
const cors = require("cors");
require("dotenv").config();

const connectDB = require("./config/db");
const studentRoutes = require("./routes/studentRoutes");
const academicRoutes = require("./routes/academicRoutes");
const materialRoutes = require("./routes/materialRoutes");
const reportRoutes = require("./routes/reportRoutes");
const erpRoutes = require("./routes/erpRoutes");

const app = express();

const authRoutes = require("./routes/authRoutes");

// Connect Database
connectDB();

// Middleware
app.use(cors({ origin: process.env.FRONTEND_URL || "http://localhost:3000" }));
app.use(express.json());

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/academic", academicRoutes);
app.use("/api/materials", materialRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/erp", erpRoutes);

// Home route
app.get("/", (req, res) => {
  res.send("Student Result Management API Running...");
});

// Central error handler (multer errors, JSON parse errors, etc.)
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status || err.statusCode || 400;
  res.status(status).json({ error: err.message || "Something went wrong" });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
