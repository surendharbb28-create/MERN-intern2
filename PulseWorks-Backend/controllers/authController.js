const jwt = require("jsonwebtoken");
const User = require("../models/User");
const AdminBootstrap = require("../models/AdminBootstrap");
const { sendAdminNotification } = require("../services/notificationService");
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

const claimInitialAdmin = async () => {
  if (await User.exists({ role: "Admin" })) {
    throw new AppError("An Admin already exists. Ask an existing Admin to create your account.", 403);
  }

  const claim = new AdminBootstrap({ _id: "first-admin-registration" });
  try {
    await claim.save();
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError("Initial Admin registration has already been claimed.", 403);
    }
    throw error;
  }
};

const register = async (req, res) => {
  const { name, fullName, email, password, role = "Employee" } = req.body || {};
  const resolvedName = typeof name === "string" ? name : fullName;

  if (typeof resolvedName !== "string" || typeof email !== "string" || typeof password !== "string") {
    throw new AppError("Name, email and password are required", 400);
  }
  if (!["Employee", "Admin"].includes(role)) {
    throw new AppError("Role must be Employee or Admin", 400);
  }

  const cleanName = resolvedName.trim();
  const cleanEmail = email.toLowerCase().trim();
  if (!cleanName || !cleanEmail || !password) {
    throw new AppError("Name, email and password are required", 400);
  }

  const existing = await User.findOne({ email: cleanEmail }).select("+password");
  let user;
  if (role === "Admin") {
    if (existing) {
      if (existing.role === "Admin") {
        throw new AppError("This account is already an Admin. Please log in.", 409);
      }
      if (existing.accountStatus === "Inactive" || !(await existing.comparePassword(password))) {
        throw new AppError("Check your existing account password and status before Admin setup.", 401);
      }

      await claimInitialAdmin();
      existing.role = "Admin";
      existing.accountStatus = "Active";
      try {
        user = await existing.save();
      } catch (error) {
        await AdminBootstrap.deleteOne({ _id: "first-admin-registration" });
        throw error;
      }
    } else {
      await claimInitialAdmin();
      try {
        user = await User.create({
          fullName: cleanName,
          email: cleanEmail,
          password,
          role: "Admin",
          accountStatus: "Active",
        });
      } catch (error) {
        await AdminBootstrap.deleteOne({ _id: "first-admin-registration" });
        throw error;
      }
    }
  } else {
    if (existing) throw new AppError("An account with this email already exists", 400);
    user = await User.create({
      fullName: cleanName,
      email: cleanEmail,
      password,
      role: "Employee",
      accountStatus: "Pending",
    });
    await sendAdminNotification({
      type: "user.pending_approval",
      message: `${user.fullName} requested access to the workspace`,
      performedBy: user._id,
      targetUser: user._id,
      includePerformer: true,
    }, [user._id]);
    return res.status(202).json({
      success: true,
      pendingApproval: true,
      message: "Your account is awaiting Admin approval. You can log in after it is approved.",
      data: safeUser(user),
    });
  }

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

  if (user.accountStatus === "Pending") {
    throw new AppError("Your account is awaiting Admin approval.", 403);
  }
  if (user.accountStatus !== "Active") throw new AppError("This account is inactive or its access was denied. Contact a workspace Admin.", 403);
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

module.exports = { register, login, logout, me };
