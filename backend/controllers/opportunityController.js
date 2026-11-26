
const Opportunity = require("../models/Opportunity");

// Admin: Add a new opportunity
const addOpportunity = async (req, res) => {
  try {
    const {
      company,
      role,
      type,
      location,
      ctc,
      minCgpa,
      branches,
      skills,
      deadline,
      driveDate,
      description,
      url
    } = req.body;

    if (!company || !role) {
      return res.status(400).json({
        message: "Company and role are required."
      });
    }

    const opportunity = await Opportunity.create({
      company,
      role,
      type,
      location,
      ctc,
      minCgpa,
      branches,
      skills,
      deadline: deadline || null,
      driveDate: driveDate || null,
      description,
      url,
      createdBy: req.student.id
    });

    res.status(201).json({
      message: "Opportunity published successfully.",
      opportunity
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};


// Admin: View own opportunities
// Students: View only active opportunities
const getOpportunities = async (req, res) => {
  try {
    const filter = req.student.role === "admin"
      ? { createdBy: req.student.id }
      : { status: "Active" };

    const opportunities = await Opportunity.find(filter)
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: "Opportunities retrieved successfully.",
      opportunities
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};


// Admin: Update an existing opportunity
const updateOpportunity = async (req, res) => {
  try {
    const allowedFields = [
      "company",
      "role",
      "type",
      "location",
      "ctc",
      "minCgpa",
      "branches",
      "skills",
      "deadline",
      "driveDate",
      "description",
      "url",
      "status"
    ];

    const updates = {};

    allowedFields.forEach(field => {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        updates[field] =
          (field === "deadline" || field === "driveDate")
            ? (req.body[field] || null)
            : req.body[field];
      }
    });

    if (
      ("company" in updates && !updates.company) ||
      ("role" in updates && !updates.role)
    ) {
      return res.status(400).json({
        message: "Company and role cannot be empty."
      });
    }

    const opportunity = await Opportunity.findOneAndUpdate(
      {
        _id: req.params.id,
        createdBy: req.student.id
      },
      { $set: updates },
      {
        new: true,
        runValidators: true
      }
    );

    if (!opportunity) {
      return res.status(404).json({
        message: "Opportunity not found."
      });
    }

    res.status(200).json({
      message: "Opportunity updated successfully.",
      opportunity
    });

  } catch (error) {
    res.status(400).json({
      message: error.message
    });
  }
};


// Admin: Delete an opportunity
const deleteOpportunity = async (req, res) => {
  try {
    const opportunity = await Opportunity.findOneAndDelete({
      _id: req.params.id,
      createdBy: req.student.id
    });

    if (!opportunity) {
      return res.status(404).json({
        message: "Opportunity not found."
      });
    }

    res.status(200).json({
      message: "Opportunity deleted successfully."
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};


// Export all functions
module.exports = {
  addOpportunity,
  getOpportunities,
  updateOpportunity,
  deleteOpportunity
};
