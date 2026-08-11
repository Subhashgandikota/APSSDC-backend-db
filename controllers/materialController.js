const Material = require("../models/Material");

exports.getMaterials = async (req, res) => {
  const query = {};
  if (req.query.year) query.year = Number(req.query.year);
  if (req.query.department) query.department = req.query.department;
  if (req.query.university) query.university = req.query.university;

  const materials = await Material.find(query).populate("university department uploadedBy", "name code email role").sort({ createdAt: -1 });
  res.json(materials);
};

exports.createMaterial = async (req, res) => {
  try {
    const material = await Material.create({
      ...req.body,
      uploadedBy: req.user._id,
    });
    res.status(201).json(material);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
