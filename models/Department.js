const mongoose = require("mongoose");

const departmentSchema = new mongoose.Schema(
  {
    university: { type: mongoose.Schema.Types.ObjectId, ref: "University", required: true },
    name: { type: String, required: true },
    code: { type: String, required: true, uppercase: true },
    programs: [String],
    yearsAvailable: { type: [Number], default: [1, 2, 3, 4] },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

departmentSchema.index({ university: 1, code: 1 }, { unique: true });

module.exports = mongoose.model("Department", departmentSchema);
