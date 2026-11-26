
const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },
        password: {
            type: String,
            required: true,
            minlength: 6
        },
        college: {
            type: String,
            default: ""
        },
        branch: {
            type: String,
            default: ""
        },
        cgpa: {
            type: Number,
            default: null
        },
        graduationYear: {
            type: Number,
            default: null
        },
        rollNumber: {
            type: String,
            default: ""
        },
        department: {
            type: String,
            default: "Computer Science and Engineering"
        },
        year: {
            type: String,
            default: ""
        },
        skills: {
            type: [String],
            default: []
        },
        role: {
            type: String,
            enum: ["student", "admin"],
            default: "student"
        }
    },
    { timestamps: true }
);

const Student =
    mongoose.models.Student ||
    mongoose.model("Student", studentSchema);

module.exports = Student;