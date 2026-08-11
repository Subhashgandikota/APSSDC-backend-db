const express = require("express");
const { requireAuth, requireRoles } = require("../middleware/auth");
const {
  getColleges,
  createCollege,
  getCourses,
  createCourse,
  getSubjects,
  createSubject,
  getAttendance,
  postAttendance,
  getAuditLogs,
  getNotifications,
  markNotificationRead,
  createAnnouncement,
} = require("../controllers/erpController");

const router = express.Router();

// Colleges
router.get("/colleges", requireAuth, getColleges);
router.post("/colleges", requireAuth, requireRoles("admin"), createCollege);

// Courses
router.get("/courses", requireAuth, getCourses);
router.post("/courses", requireAuth, requireRoles("admin", "staff"), createCourse);

// Subjects
router.get("/subjects", requireAuth, getSubjects);
router.post("/subjects", requireAuth, requireRoles("admin", "staff"), createSubject);

// Attendance
router.get("/attendance", requireAuth, getAttendance);
router.post("/attendance", requireAuth, requireRoles("admin", "staff"), postAttendance);

// Audit logs
router.get("/audit-logs", requireAuth, requireRoles("admin"), getAuditLogs);

// Notifications
router.get("/notifications", requireAuth, getNotifications);
router.put("/notifications/:id/read", requireAuth, markNotificationRead);
router.post("/announcements", requireAuth, requireRoles("admin"), createAnnouncement);

module.exports = router;
