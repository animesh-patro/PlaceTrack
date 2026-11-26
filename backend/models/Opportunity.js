
const mongoose = require("mongoose");

const opportunitySchema = new mongoose.Schema(
  {
    company: {
      type: String,
      required: true,
      trim: true
    },
    role: {
      type: String,
      required: true,
      trim: true
    },
    type: {
      type: String,
      enum: ["Internship", "Full-time"],
      default: "Internship"
    },
    location: {
      type: String,
      default: ""
    },
    ctc: {
      type: String,
      default: ""
    },
    minCgpa: {
      type: Number,
      default: 0
    },
    branches: {
      type: [String],
      default: []
    },
    skills: {
      type: [String],
      default: []
    },
    deadline: {
      type: Date,
      default: null
    },
    driveDate: {
      type: Date,
      default: null
    },
    description: {
      type: String,
      default: ""
    },
    url: {
      type: String,
      default: ""
    },
    status: {
      type: String,
      enum: ["Active", "Closed"],
      default: "Active"
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true
    }
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.Opportunity ||
  mongoose.model("Opportunity", opportunitySchema);
