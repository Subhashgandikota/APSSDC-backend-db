const Student = require("../models/student");
const User = require("../models/User");
const calculateGrade = require("../utils/calculateGrade");

// Add Student
exports.addStudent = async (req, res) => {
  try {
    const {
      name,
      rollNo,
      email,
      phone,
      university,
      department,
      program,
      year,
      admissionYear,
      quota,
      subject,
      marks,
    } = req.body;

    if (!name || !rollNo || !email) {
      return res.status(400).json({ error: "Name, roll number, and email are required" });
    }

    const grade =
      marks === undefined || marks === "" ? undefined : calculateGrade(0, Number(marks)).grade;

    const student = await Student.create({
      name,
      rollNo,
      email,
      phone,
      university,
      department,
      program,
      year,
      admissionYear,
      quota,
      subject,
      marks,
      grade,
    });

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (!existingUser) {
      await User.create({
        name,
        email,
        passwordHash: User.hashPassword(rollNo),
        role: "student",
        referenceId: rollNo,
      });
    }

    res.status(201).json(student);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get All Students
exports.getStudents = async (req, res) => {
  try {
    const query = {};
    if (req.user.role === "student") {
      query.rollNo = req.user.referenceId;
    }
    if (req.query.year) query.year = Number(req.query.year);
    if (req.query.department) query.department = req.query.department;
    if (req.query.university) query.university = req.query.university;

    const students = await Student.find(query).populate("university department").sort({ createdAt: -1 });
    res.json(students);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get Student by Roll No
exports.getStudentByRollNo = async (req, res) => {
  try {
    const student = await Student.findOne({ rollNo: req.params.rollNo }).populate("university department");

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    if (req.user.role === "student" && req.user.referenceId !== student.rollNo) {
      return res.status(403).json({ error: "Students can only access their own data" });
    }

    res.json(student);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getLoginStats = async (req, res) => {
  const LoginLog = require("../models/LoginLog");

  const totalLogins = await LoginLog.countDocuments({ action: "login" });
  const totalSignups = await LoginLog.countDocuments({ action: "signup" });

  res.json({
    logins: totalLogins,
    signups: totalSignups,
  });
};
