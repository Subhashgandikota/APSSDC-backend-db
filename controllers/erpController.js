const College = require("../models/College");
const Course = require("../models/Course");
const Subject = require("../models/Subject");
const Attendance = require("../models/Attendance");
const Notification = require("../models/Notification");
const AuditLog = require("../models/AuditLog");
const Student = require("../models/student");

// COLLEGES
exports.getColleges = async (req, res) => {
  try {
    const colleges = await College.find({ isActive: true }).populate("university").sort({ name: 1 });
    res.json(colleges);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.createCollege = async (req, res) => {
  try {
    const college = await College.create(req.body);
    // Log Audit action
    await AuditLog.create({
      user: req.user._id,
      action: "CREATE_COLLEGE",
      details: `Created college: ${college.name} (${college.code})`,
      ipAddress: req.ip || "127.0.0.1",
    });
    res.status(201).json(college);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// COURSES
exports.getCourses = async (req, res) => {
  try {
    const query = { isActive: true };
    if (req.query.department) query.department = req.query.department;
    const courses = await Course.find(query).populate("department").sort({ name: 1 });
    res.json(courses);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.createCourse = async (req, res) => {
  try {
    const course = await Course.create(req.body);
    await AuditLog.create({
      user: req.user._id,
      action: "CREATE_COURSE",
      details: `Created course: ${course.name} (${course.code})`,
      ipAddress: req.ip || "127.0.0.1",
    });
    res.status(201).json(course);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// SUBJECTS
exports.getSubjects = async (req, res) => {
  try {
    const query = { isActive: true };
    if (req.query.course) query.course = req.query.course;
    const subjects = await Subject.find(query).populate("course").sort({ name: 1 });
    res.json(subjects);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.createSubject = async (req, res) => {
  try {
    const subject = await Subject.create(req.body);
    res.status(201).json(subject);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ATTENDANCE
exports.getAttendance = async (req, res) => {
  try {
    const { studentId, rollNo, subjectCode } = req.query;
    let student;
    if (rollNo) {
      student = await Student.findOne({ rollNo });
    } else if (studentId) {
      student = await Student.findById(studentId);
    } else if (req.user.role === "student") {
      student = await Student.findOne({ rollNo: req.user.referenceId });
    }

    if (!student) {
      return res.status(404).json({ error: "Student not found" });
    }

    const filter = { student: student._id };
    if (subjectCode) filter.subjectCode = subjectCode;

    const records = await Attendance.find(filter).sort({ date: -1 });

    const total = records.length;
    const present = records.filter((r) => r.status === "present").length;
    const percentage = total > 0 ? Math.round((present / total) * 100) : 100;

    res.json({
      student: { name: student.name, rollNo: student.rollNo, _id: student._id },
      total,
      present,
      percentage,
      records,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.postAttendance = async (req, res) => {
  try {
    const { rollNo, subjectCode, date, status, semester } = req.body;

    if (!rollNo || !subjectCode || !date || !status || !semester) {
      return res.status(400).json({ error: "Missing required attendance fields" });
    }

    const student = await Student.findOne({ rollNo });
    if (!student) {
      return res.status(404).json({ error: "Student not found" });
    }

    const recordDate = new Date(date);
    recordDate.setHours(0, 0, 0, 0);

    // Upsert attendance
    const attendance = await Attendance.findOneAndUpdate(
      { student: student._id, subjectCode, date: recordDate },
      { status, semester },
      { new: true, upsert: true }
    );

    res.json({ message: "Attendance record updated", attendance });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// AUDIT LOGS
exports.getAuditLogs = async (req, res) => {
  try {
    const logs = await AuditLog.find().populate("user", "name email role").sort({ createdAt: -1 }).limit(100);
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// NOTIFICATIONS
exports.getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ recipient: req.user._id })
      .sort({ createdAt: -1 })
      .limit(20);
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.markNotificationRead = async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user._id },
      { isRead: true },
      { new: true }
    );
    res.json(notification);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.createAnnouncement = async (req, res) => {
  try {
    const { title, message, roleTarget } = req.body;
    let query = {};
    if (roleTarget) query.role = roleTarget;

    const users = await User.find(query);
    const notifications = users.map((u) => ({
      recipient: u._id,
      title,
      message,
      type: "in-app",
    }));

    await Notification.insertMany(notifications);
    res.status(201).json({ message: `Announcement sent to ${users.length} users` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
