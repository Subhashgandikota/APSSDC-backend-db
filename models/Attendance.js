const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    subjectCode: { type: String, required: true },
    date: { type: Date, required: true },
    status: { type: String, enum: ["present", "absent"], required: true },
    semester: { type: Number, required: true },
  },
  { timestamps: true }
);

attendanceSchema.index({ student: 1, subjectCode: 1, date: 1 }, { unique: true });

module.exports = mongoose.model("Attendance", attendanceSchema);
