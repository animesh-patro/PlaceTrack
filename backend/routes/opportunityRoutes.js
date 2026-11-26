
const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const adminOnly = require("../middleware/adminMiddleware");

const {
  addOpportunity,
  getOpportunities,
  updateOpportunity,
  deleteOpportunity
} = require("../controllers/opportunityController");

// Admin only: Publish opportunity
router.post("/", protect, adminOnly, addOpportunity);

// Logged-in users: View active opportunities
router.get("/", protect, getOpportunities);

// Admin only: Edit an existing opportunity
router.put("/:id", protect, adminOnly, updateOpportunity);

// Admin only: Delete opportunity
router.delete("/:id", protect, adminOnly, deleteOpportunity);

module.exports = router;
