
const Application = require("../models/Application");

// ADD APPLICATION - STUDENT
const addApplication = async (req, res) => {
  try {
    const {
      company,
      role,
      type,
      location,
      appliedDate,
      deadline,
      url,
      stipend,
      notes,
      opportunity
    } = req.body;

    if (!company || !role || !appliedDate) {
      return res.status(400).json({
        message: "Company, role and applied date are required"
      });
    }

    const application = await Application.create({
      student: req.student.id,
      opportunity: opportunity || null,
      company,
      role,
      type,
      location,
      appliedDate,
      deadline: deadline || null,
      url,
      stipend,
      notes,
      status: "Applied"
    });

    res.status(201).json({
      message: "Application added successfully",
      application
    });

  } catch (error) {
    console.error("Add Application Error:", error.message);
    res.status(500).json({
      message: "Unable to add application"
    });
  }
};


// GET APPLICATIONS - STUDENT
const getApplications = async (req, res) => {
  try {
    const applications = await Application.find({
      student: req.student.id
    }).sort({ createdAt: -1 });

    res.status(200).json({
      message: "Applications retrieved successfully",
      applications
    });

  } catch (error) {
    console.error("Get Applications Error:", error.message);
    res.status(500).json({
      message: "Unable to retrieve applications"
    });
  }
};


// UPDATE APPLICATION DETAILS - STUDENT
const updateApplication = async (req, res) => {
  try {
    const allowedFields = [
      "company",
      "role",
      "type",
      "location",
      "appliedDate",
      "deadline",
      "url",
      "stipend",
      "notes"
    ];

    const updates = {};

    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const application = await Application.findOneAndUpdate(
      {
        _id: req.params.id,
        student: req.student.id
      },
      { $set: updates },
      {
        new: true,
        runValidators: true
      }
    );

    if (!application) {
      return res.status(404).json({
        message: "Application not found"
      });
    }

    res.status(200).json({
      message: "Application updated successfully",
      application
    });

  } catch (error) {
    console.error("Update Application Error:", error.message);
    res.status(500).json({
      message: "Unable to update application"
    });
  }
};


// DELETE APPLICATION - STUDENT
const deleteApplication = async (req, res) => {
  try {
    const application = await Application.findOneAndDelete({
      _id: req.params.id,
      student: req.student.id
    });

    if (!application) {
      return res.status(404).json({
        message: "Application not found"
      });
    }

    res.status(200).json({
      message: "Application deleted successfully"
    });

  } catch (error) {
    console.error("Delete Application Error:", error.message);
    res.status(500).json({
      message: "Unable to delete application"
    });
  }
};


// GET ALL APPLICATIONS - ADMIN
const getAllApplicationsAdmin = async (req, res) => {
  try {
    const applications = await Application.find()
      .populate("student", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: "All applications retrieved successfully",
      applications
    });

  } catch (error) {
    console.error("Admin Applications Error:", error.message);
    res.status(500).json({
      message: "Unable to retrieve applications"
    });
  }
};


// UPDATE APPLICATION STATUS - ADMIN
const updateApplicationStatus = async (req, res) => {
  try {
    const allowedStatuses = [
      "Saved",
      "Applied",
      "Assessment",
      "Technical Interview",
      "HR Interview",
      "Selected",
      "Rejected"
    ];

    const { status } = req.body;

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid application status"
      });
    }

    const application = await Application.findByIdAndUpdate(
      req.params.id,
      { $set: { status } },
      {
        new: true,
        runValidators: true
      }
    );

    if (!application) {
      return res.status(404).json({
        message: "Application not found"
      });
    }

    res.status(200).json({
      message: "Application status updated successfully",
      application
    });

  } catch (error) {
    console.error("Admin Status Update Error:", error.message);
    res.status(500).json({
      message: "Unable to update application status"
    });
  }
};


module.exports = {
  addApplication,
  getApplications,
  updateApplication,
  deleteApplication,
  getAllApplicationsAdmin,
  updateApplicationStatus
};
