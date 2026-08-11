const mongoose = require("mongoose");

const curriculumSchema = new mongoose.Schema(
  {
    program: String,
    regulation: String,
    years: [Number],
    subjects: [
      {
        year: Number,
        semester: Number,
        code: String,
        title: String,
      },
    ],
  },
  { _id: false }
);

const universitySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true },
    code: { type: String, required: true, unique: true, uppercase: true },
    state: String,
    curriculum: [curriculumSchema],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("University", universitySchema);
