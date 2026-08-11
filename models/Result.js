const mongoose = require("mongoose");

const resultSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    subjectCode: { type: String, required: true },
    subjectName: { type: String, required: true },
    credits: { type: Number, default: 3 },
    semester: { type: Number, min: 1, max: 8, default: 1 },
    academicYear: { type: String, trim: true },
    examType: {
      type: String,
      enum: ["regular", "supplementary", "revaluation"],
      default: "regular",
    },
    maxInternal: { type: Number, default: 40 },
    maxExternal: { type: Number, default: 60 },
    internal: { type: Number, default: 0 },
    external: { type: Number, default: 0 },
    graceMarks: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
    grade: String,
    gradePoint: { type: Number, default: 0 },
    passStatus: { type: String, enum: ["pass", "fail"], default: "fail" },
    status: {
      type: String,
      enum: ["draft", "pending_approval", "published"],
      default: "draft",
    },
    remarks: String,
    enteredBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    publishedAt: Date,
  },
  { timestamps: true }
);

resultSchema.index({ student: 1, subjectCode: 1, examType: 1 });
resultSchema.index({ semester: 1, academicYear: 1, status: 1 });

module.exports = mongoose.model("Result", resultSchema);
