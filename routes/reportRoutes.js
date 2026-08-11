const express = require("express");
const { requireAuth, requireRoles } = require("../middleware/auth");
const upload = require("../middleware/upload");
const {
  createResult,
  getResults,
  updateResult,
  deleteResult,
  bulkUploadResults,
  publishResults,
  unpublishResults,
  submitForApproval,
  getStudentSummary,
  downloadResultPDF,
} = require("../controllers/reportController");

const router = express.Router();

router.get("/", requireAuth, getResults);
router.post("/", requireAuth, requireRoles("admin", "staff"), createResult);
router.put("/:id", requireAuth, requireRoles("admin", "staff"), updateResult);
router.delete("/:id", requireAuth, requireRoles("admin"), deleteResult);

router.post(
  "/bulk-upload",
  requireAuth,
  requireRoles("admin", "staff"),
  upload.single("file"),
  bulkUploadResults
);

router.post("/submit-for-approval", requireAuth, requireRoles("admin", "staff"), submitForApproval);
router.post("/publish", requireAuth, requireRoles("admin"), publishResults);
router.post("/unpublish", requireAuth, requireRoles("admin"), unpublishResults);

router.get("/summary/:rollNo", requireAuth, getStudentSummary);
router.get("/:rollNo/pdf", requireAuth, downloadResultPDF);

module.exports = router;
