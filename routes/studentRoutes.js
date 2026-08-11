const express = require("express");
const router = express.Router();

const {
  addStudent,
  getStudents,
  getStudentByRollNo,
} = require("../controllers/studentController");
const { requireAuth, requireRoles } = require("../middleware/auth");

router.post("/add", requireAuth, requireRoles("admin", "staff"), addStudent);
router.get("/", requireAuth, getStudents);
router.get("/:rollNo", requireAuth, getStudentByRollNo);

module.exports = router;
