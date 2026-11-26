
const adminOnly = (req, res, next) => {
  if (!req.student || req.student.role !== "admin") {
    return res.status(403).json({
      message: "Access denied. Admin privileges required."
    });
  }

  next();
};

module.exports = adminOnly;
