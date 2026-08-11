const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    rollNo: { type: String, required: true, unique: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: String,
    university: { type: mongoose.Schema.Types.ObjectId, ref: "University" },
    department: { type: mongoose.Schema.Types.ObjectId, ref: "Department" },
    program: String,
    year: { type: Number, min: 1, max: 4, default: 1 },
    admissionYear: Number,
    quota: String,
    status: { type: String, enum: ["active", "inactive", "graduated"], default: "active" },
    subject: String,
    marks: Number,
    grade: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model("Student", studentSchema);
