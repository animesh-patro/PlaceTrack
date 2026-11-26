
const mongoose = require("mongoose");

const resumeAnalysisSchema = new mongoose.Schema(
    {
        studentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Student",
            required: true,
            index: true
        },

        fileName: {
            type: String,
            required: true
        },

        overallScore: {
            type: Number,
            default: 0
        },

        atsScore: {
            type: Number,
            default: 0
        },

        jobMatchScore: {
            type: Number,
            default: null
        },

        analysis: {
            type: mongoose.Schema.Types.Mixed,
            required: true
        },

        jobDescription: {
            type: String,
            default: ""
        }
    },
    {
        timestamps: true
    }
);

resumeAnalysisSchema.index({ studentId: 1, createdAt: -1 });

module.exports =
    mongoose.models.ResumeAnalysis ||
    mongoose.model("ResumeAnalysis", resumeAnalysisSchema);
