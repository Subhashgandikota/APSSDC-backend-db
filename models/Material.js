const mongoose = require("mongoose");

const materialSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    type: { type: String, enum: ["pdf", "video", "notes", "zip", "link"], default: "pdf" },
    unit: String,
    courseCode: String,
    university: { type: mongoose.Schema.Types.ObjectId, ref: "University" },
    department: { type: mongoose.Schema.Types.ObjectId, ref: "Department" },
    year: { type: Number, min: 1, max: 4 },
    url: { type: String, required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Material", materialSchema);
