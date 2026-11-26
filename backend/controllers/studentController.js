
const Student = require("../models/Student");

// Get logged-in student's profile
const getStudentProfile = async (req, res) => {
    try {
        const student = await Student.findById(req.student.id)
            .select("-password");

        if (!student) {
            return res.status(404).json({
                message: "Student not found"
            });
        }

        res.status(200).json({
            message: "Profile retrieved successfully",
            student
        });

    } catch (error) {
        console.error("Profile Error:", error.message);

        res.status(500).json({
            message: "Unable to retrieve profile"
        });
    }
};

module.exports = { getStudentProfile };
