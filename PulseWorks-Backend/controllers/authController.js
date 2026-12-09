const jwt = require("jsonwebtoken");
const crypto = require("node:crypto");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const { getCookieOptions, COOKIE_NAME } = require("../utils/authCookie");

const safeUser = (user) => {
  const data = user.toJSON();
  return { ...data, name: data.fullName };
};

const createToken = (userId) => {
  if (!process.env.JWT_SECRET) throw new AppError("JWT_SECRET is not configured", 500);
  return jwt.sign({ id: String(userId) }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
  });
};

const isValidAdminRegistrationCode = (providedCode) => {
  const configuredCode = process.env.ADMIN_REGISTRATION_CODE;
  if (typeof providedCode !== "string" || !configuredCode) return false;
  const provided = Buffer.from(providedCode);
  const configured = Buffer.from(configuredCode);
  return provided.length === configured.length && crypto.timingSafeEqual(provided, configured);
};

const register = async (req, res) => {
  const { name, fullName, email, password, role = "Employee", adminRegistrationCode } = req.body || {};
  const resolvedName = typeof name === "string" ? name : fullName;

  if (typeof resolvedName !== "string" || typeof email !== "string" || typeof password !== "string") {
    throw new AppError("Name, email and password are required", 400);
  }
  if (!["Employee", "Admin"].includes(role)) throw new AppError("Role must be Employee or Admin", 400);
  if (role === "Admin" && !isValidAdminRegistrationCode(adminRegistrationCode)) {
    throw new AppError("A valid Admin registration code is required to create an Admin account", 403);
  }

  const cleanName = resolvedName.trim();
  const cleanEmail = email.toLowerCase().trim();
  if (!cleanName || !cleanEmail || !password) {
    throw new AppError("Name, email and password are required", 400);
  }

  const existing = await User.findOne({ email: cleanEmail }).select("_id");
  if (existing) throw new AppError("An account with this email already exists", 400);

  const user = await User.create({ fullName: cleanName, email: cleanEmail, password, role, accountStatus: "Active" });
  const token = createToken(user._id);
  res.cookie(COOKIE_NAME, token, getCookieOptions());

  res.status(201).json({
    success: true,
    message: "User registered successfully",
    data: safeUser(user),
  });
};

const login = async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
    throw new AppError("Email and password are required", 400);
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select("+password");
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError("Invalid email or password", 401);
  }

  if (user.accountStatus !== "Active") throw new AppError("Account is inactive", 403);
  const token = createToken(user._id);
  res.cookie(COOKIE_NAME, token, getCookieOptions());
  res.json({
    success: true,
    message: "Login successful",
    data: safeUser(user),
  });
};

const logout = async (_req, res) => {
  res.clearCookie(COOKIE_NAME, { ...getCookieOptions(), maxAge: undefined });
  res.json({ success: true, message: "Logged out successfully" });
};

const me = async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) throw new AppError("User not found", 404);
  res.json({ success: true, data: safeUser(user) });
};

module.exports = { register, login, logout, me, isValidAdminRegistrationCode };
