
const express = require("express");
const multer = require("multer");

const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
    analyzeResume
} = require("../controllers/resumeController");

const ResumeAnalysis = require("../models/ResumeAnalysis");

// Store uploaded PDF temporarily in memory
const storage = multer.memoryStorage();

const upload = multer({
    storage,
    limits: {
        fileSize: 5 * 1024 * 1024
    },
    fileFilter: (req, file, cb) => {
        if (
            file.mimetype === "application/pdf" &&
            file.originalname.toLowerCase().endsWith(".pdf")
        ) {
            cb(null, true);
        } else {
            cb(new Error("Only PDF files are allowed."));
        }
    }
});

// 1. Analyze resume
router.post(
    "/analyze",
    protect,
    upload.single("resume"),
    analyzeResume
);

// 2. Get logged-in student's resume history
router.get("/history", protect, async (req, res) => {
    try {
        const reports = await ResumeAnalysis.find({
            studentId: req.student.id
        })
            .select("-analysis")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: reports.length,
            reports
        });

    } catch (error) {
        console.error("Resume History Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to load resume history."
        });
    }
});

// 3. Get one specific report
router.get("/history/:id", protect, async (req, res) => {
    try {
        const report = await ResumeAnalysis.findOne({
            _id: req.params.id,
            studentId: req.student.id
        });

        if (!report) {
            return res.status(404).json({
                success: false,
                message: "Resume report not found."
            });
        }

        return res.status(200).json({
            success: true,
            report
        });

    } catch (error) {
        console.error("Resume Report Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to load resume report."
        });
    }
});

// 4. Delete one report
router.delete("/history/:id", protect, async (req, res) => {
    try {
        const report = await ResumeAnalysis.findOneAndDelete({
            _id: req.params.id,
            studentId: req.student.id
        });

        if (!report) {
            return res.status(404).json({
                success: false,
                message: "Resume report not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Resume report deleted successfully."
        });

    } catch (error) {
        console.error("Delete Resume Report Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to delete resume report."
        });
    }
});

// 5. Handle upload errors
router.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        return res.status(400).json({
            success: false,
            message: err.code === "LIMIT_FILE_SIZE"
                ? "Resume must be smaller than 5 MB."
                : err.message
        });
    }

    if (err) {
        return res.status(400).json({
            success: false,
            message: err.message
        });
    }

    next();
});

module.exports = router;

