const express = require("express");
const { requireAuth, requireRoles } = require("../middleware/auth");
const {
  createDepartment,
  createUniversity,
  getDepartments,
  getUniversities,
} = require("../controllers/academicController");

const router = express.Router();

router.get("/universities", requireAuth, getUniversities);
router.post("/universities", requireAuth, requireRoles("admin"), createUniversity);
router.get("/departments", requireAuth, getDepartments);
router.post("/departments", requireAuth, requireRoles("admin"), createDepartment);

module.exports = router;
