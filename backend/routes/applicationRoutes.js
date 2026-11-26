
const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const adminOnly = require("../middleware/adminMiddleware");

const {
  addApplication,
  getApplications,
  updateApplication,
  deleteApplication,
  getAllApplicationsAdmin,
  updateApplicationStatus
} = require("../controllers/applicationController");

// Student routes
router.post("/", protect, addApplication);
router.get("/", protect, getApplications);
router.put("/:id", protect, updateApplication);
router.delete("/:id", protect, deleteApplication);

// Admin routes
router.get("/admin/all", protect, adminOnly, getAllApplicationsAdmin);
router.put("/admin/:id/status", protect, adminOnly, updateApplicationStatus);

module.exports = router;
