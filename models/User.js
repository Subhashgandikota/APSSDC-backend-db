const crypto = require("crypto");
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: [
        "super_admin",
        "university_admin",
        "college_admin",
        "department_admin",
        "faculty",
        "student",
        "parent",
        "admin",
        "staff",
      ],
      required: true,
    },
    referenceId: { type: String, trim: true },
    isActive: { type: Boolean, default: true },
    resetCode: String,
    resetCodeExpiresAt: Date,
  },
  { timestamps: true }
);

userSchema.statics.hashPassword = function hashPassword(password) {
  return crypto.createHash("sha256").update(password).digest("hex");
};

userSchema.methods.verifyPassword = function verifyPassword(password) {
  return this.passwordHash === this.constructor.hashPassword(password);
};

module.exports = mongoose.model("User", userSchema);
