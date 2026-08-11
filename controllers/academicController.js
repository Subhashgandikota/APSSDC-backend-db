const Department = require("../models/Department");
const University = require("../models/University");

exports.getUniversities = async (_req, res) => {
  const universities = await University.find({ isActive: true }).sort({ name: 1 });
  res.json(universities);
};

exports.createUniversity = async (req, res) => {
  try {
    const university = await University.create(req.body);
    res.status(201).json(university);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getDepartments = async (req, res) => {
  const query = { isActive: true };
  if (req.query.university) query.university = req.query.university;
  const departments = await Department.find(query).populate("university").sort({ name: 1 });
  res.json(departments);
};

exports.createDepartment = async (req, res) => {
  try {
    const department = await Department.create(req.body);
    res.status(201).json(department);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
