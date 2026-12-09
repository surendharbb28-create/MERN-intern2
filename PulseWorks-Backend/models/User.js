const mongoose = require("mongoose");
const { hashPassword, verifyPassword } = require("../utils/password");

const ROLES = ["Admin", "Manager", "Employee"];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, alias: "name", required: true, trim: true, minlength: 2, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, match: EMAIL_REGEX },
    password: { type: String, required: true, select: false },
    phone: { type: String, trim: true, maxlength: 30, default: "" },
    avatar: { type: String, default: "", trim: true },
    profileImage: { type: String, default: "", trim: true },
    role: { type: String, enum: ROLES, default: "Employee" },
    accountStatus: { type: String, enum: ["Pending", "Active", "Inactive"], default: "Pending" },
  },
  { timestamps: true, toJSON: { transform(_doc, ret) { delete ret.password; delete ret.__v; return ret; } } }
);

userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  if (!this.password || this.password.length < 6) {
    const err = new mongoose.Error.ValidationError(this);
    err.addError("password", new mongoose.Error.ValidatorError({ path: "password", message: "Password must be at least 6 characters" }));
    throw err;
  }
  this.password = await hashPassword(this.password);
});

userSchema.methods.comparePassword = function (plain) { return verifyPassword(plain, this.password); };
userSchema.index({ role: 1, accountStatus: 1 });

const User = mongoose.model("User", userSchema);
module.exports = User;
module.exports.ROLES = ROLES;
