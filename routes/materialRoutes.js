const express = require("express");
const { requireAuth, requireRoles } = require("../middleware/auth");
const { createMaterial, getMaterials } = require("../controllers/materialController");

const router = express.Router();

router.get("/", requireAuth, getMaterials);
router.post("/", requireAuth, requireRoles("admin", "staff"), createMaterial);

module.exports = router;
