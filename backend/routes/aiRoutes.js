
const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const { chatWithAssistant } = require("../controllers/aiController");

// Only logged-in students can use the AI assistant
router.post("/chat", protect, chatWithAssistant);

module.exports = router;
