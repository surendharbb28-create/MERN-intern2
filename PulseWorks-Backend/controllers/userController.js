const User = require("../models/User");
const Team = require("../models/Team");
const Project = require("../models/Project");
const Task = require("../models/Task");
const AppError = require("../utils/AppError");
const cloudinary = require("../config/cloudinaryConfig");
const streamifier = require("streamifier");
const { sendAdminNotification } = require("../services/notificationService");
const { disconnectUser } = require("../services/socketServer");

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getUsers = async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const filter = {};
  if (["Admin", "Manager", "Employee"].includes(req.query.role)) filter.role = req.query.role;
  if (["Pending", "Active", "Inactive"].includes(req.query.status)) filter.accountStatus = req.query.status;
  if (typeof req.query.search === "string" && req.query.search.trim()) {
    const rx = new RegExp(escapeRegex(req.query.search.trim().slice(0, 100)), "i");
    filter.$or = [{ fullName: rx }, { email: rx }];
  }
  const [users, total] = await Promise.all([User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit), User.countDocuments(filter)]);
  res.json({ success: true, count: users.length, total, page, pages: Math.ceil(total / limit), data: users });
};

const getUser = async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError("User not found", 404);
  res.json({ success: true, data: user });
};

const createUser = async (req, res) => {
  const { fullName, email, password, phone, avatar, profileImage, role, accountStatus } = req.body;
  if (!fullName || !email || !password) throw new AppError("Full name, email and password are required", 400);
  if (role && !["Admin", "Manager", "Employee"].includes(role)) throw new AppError("Invalid role", 400);
  const user = await User.create({ fullName, email, password, phone, avatar, profileImage, role: role || "Employee", accountStatus: accountStatus || "Active" });
  await sendAdminNotification({
    type: "user.created",
    message: `${req.user.fullName} created ${user.fullName}`,
    performedBy: req.userId,
    targetUser: user._id,
    includePerformer: true,
  }, [user._id]);
  res.status(201).json({ success: true, data: user });
};

const updateUser = async (req, res) => {
  const user = await User.findById(req.params.id).select("+password");
  if (!user) throw new AppError("User not found", 404);
  if (String(user._id) === req.userId && req.body.role && req.body.role !== user.role) throw new AppError("An administrator cannot change their own role", 403);
  if (String(user._id) === req.userId && req.body.accountStatus === "Inactive") throw new AppError("You cannot deactivate the currently logged-in administrator", 403);
  const allowed = ["fullName", "email", "password", "phone", "avatar", "profileImage", "role", "accountStatus"];
  const data = {};
  for (const field of allowed) if (req.body[field] !== undefined) data[field] = req.body[field];
  if (Object.keys(data).length === 0) throw new AppError("No valid fields to update", 400);
  if (data.role && !["Admin", "Manager", "Employee"].includes(data.role)) throw new AppError("Invalid role", 400);
  if (data.accountStatus && !["Active", "Inactive"].includes(data.accountStatus)) throw new AppError("Invalid account status", 400);
  const statusChanged = data.accountStatus && data.accountStatus !== user.accountStatus;
  const roleChanged = data.role && data.role !== user.role;
  const previousStatus = user.accountStatus;
  user.set(data);
  await user.save();
  if (statusChanged || roleChanged) disconnectUser(user._id);
  await sendAdminNotification({
    type: statusChanged && data.accountStatus === "Active" && previousStatus === "Pending"
      ? "user.approved"
      : statusChanged && data.accountStatus === "Inactive" && previousStatus === "Pending"
        ? "user.denied"
        : statusChanged ? `user.${data.accountStatus.toLowerCase()}` : "user.updated",
    message: statusChanged
      ? data.accountStatus === "Active" && previousStatus === "Pending"
        ? `${req.user.fullName} approved ${user.fullName}'s workspace access`
        : data.accountStatus === "Inactive" && previousStatus === "Pending"
          ? `${req.user.fullName} denied ${user.fullName}'s workspace access`
          : `${req.user.fullName} ${data.accountStatus.toLowerCase()} ${user.fullName}'s account`
      : `${req.user.fullName} updated ${user.fullName}'s details`,
    performedBy: req.userId,
    targetUser: user._id,
    includePerformer: true,
  }, [user._id]);
  res.json({ success: true, data: user });
};

const setUserStatus = async (req, res) => {
  if (!["Active", "Inactive"].includes(req.body.accountStatus)) throw new AppError("Account status must be Active or Inactive", 400);
  if (req.body.expectedStatus !== undefined && req.body.expectedStatus !== "Pending") {
    throw new AppError("Invalid expected account status", 400);
  }
  if (String(req.params.id) === req.userId && req.body.accountStatus === "Inactive") throw new AppError("You cannot deactivate the currently logged-in administrator", 403);
  const previous = await User.findById(req.params.id);
  if (!previous) throw new AppError("User not found", 404);
  if (req.body.expectedStatus && previous.accountStatus !== req.body.expectedStatus) {
    throw new AppError("This approval request has already been reviewed", 409);
  }
  const changed = previous.accountStatus !== req.body.accountStatus;
  const query = { _id: req.params.id };
  if (req.body.expectedStatus) query.accountStatus = req.body.expectedStatus;
  const user = await User.findOneAndUpdate(query, { accountStatus: req.body.accountStatus }, { returnDocument: "after", runValidators: true });
  if (!user) {
    if (req.body.expectedStatus) throw new AppError("This approval request has already been reviewed", 409);
    throw new AppError("User not found", 404);
  }
  if (changed) {
    disconnectUser(user._id);
    await sendAdminNotification({
      type: user.accountStatus === "Active" && previous.accountStatus === "Pending"
        ? "user.approved"
        : user.accountStatus === "Inactive" && previous.accountStatus === "Pending"
          ? "user.denied"
          : `user.${user.accountStatus.toLowerCase()}`,
      message: user.accountStatus === "Active" && previous.accountStatus === "Pending"
        ? `${req.user.fullName} approved ${user.fullName}'s workspace access`
        : user.accountStatus === "Inactive" && previous.accountStatus === "Pending"
          ? `${req.user.fullName} denied ${user.fullName}'s workspace access`
          : `${req.user.fullName} ${user.accountStatus.toLowerCase()} ${user.fullName}'s account`,
      performedBy: req.userId,
      targetUser: user._id,
      includePerformer: true,
    }, [user._id]);
  }
  res.json({ success: true, data: user });
};

const deleteUser = async (req, res) => {
  if (String(req.params.id) === req.userId) throw new AppError("You cannot delete the currently logged-in administrator", 403);
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) throw new AppError("User not found", 404);
  await Promise.all([
    Team.updateMany({ teamLeader: user._id }, { $unset: { teamLeader: "" } }),
    Team.updateMany({}, { $pull: { members: user._id } }),
    Project.updateMany({ projectManager: user._id }, { $unset: { projectManager: "" } }),
    Task.updateMany({ assignedEmployee: user._id }, { $unset: { assignedEmployee: "", assignedTo: "" } }),
  ]);
  disconnectUser(user._id);
  await sendAdminNotification({
    type: "user.deleted",
    message: `${req.user.fullName} deleted ${user.fullName}'s account`,
    performedBy: req.userId,
    targetUser: user._id,
    includePerformer: true,
  });
  res.json({ success: true, message: "User deleted safely", data: user });
};

const uploadAvatar = async (req, res) => {
  if (!req.file) throw new AppError("No image file provided", 400);
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError("User not found", 404);
  const result = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({ folder: "pulseworks/avatars", transformation: [{ width: 400, height: 400, crop: "fill", gravity: "face" }] }, (error, value) => error ? reject(error) : resolve(value));
    streamifier.createReadStream(req.file.buffer).pipe(stream);
  });
  user.avatar = result.secure_url;
  user.profileImage = result.secure_url;
  await user.save();
  res.json({ success: true, data: user });
};

module.exports = { getUsers, getUser, createUser, updateUser, setUserStatus, deleteUser, uploadAvatar };
