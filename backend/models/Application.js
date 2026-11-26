
const mongoose = require("mongoose");

const applicationSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true
    },

    opportunity: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Opportunity",
      default: null
    },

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
      default: "Full-time"
    },

    location: {
      type: String,
      default: ""
    },

    appliedDate: {
      type: Date,
      default: Date.now
    },

    deadline: {
      type: Date,
      default: null
    },

    url: {
      type: String,
      default: ""
    },

    status: {
      type: String,
      enum: [
        "Saved",
        "Applied",
        "Assessment",
        "Technical Interview",
        "HR Interview",
        "Selected",
        "Rejected"
      ],
      default: "Applied"
    },

    stipend: {
      type: String,
      default: ""
    },

    notes: {
      type: String,
      default: ""
    }
  },
  {
    timestamps: true
  }
);

const Application =
  mongoose.models.Application ||
  mongoose.model("Application", applicationSchema);

module.exports = Application;
