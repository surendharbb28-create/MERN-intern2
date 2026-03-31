const Activity = require("../models/Activity");
const AppError = require("../utils/AppError");
const { getIO, userRoom } = require("../services/socketServer");
const { unreadCountFor } = require("../services/notificationService");

const pagination = (query) => ({
  page: Math.max(Number.parseInt(query.page, 10) || 1, 1),
  limit: Math.min(Math.max(Number.parseInt(query.limit, 10) || 10, 1), 50),
});

const populateActivity = (query) => query
  .populate("performedBy", "fullName avatar")
  .populate("targetUser", "fullName")
  .populate("targetTeam", "name")
  .populate("targetProject", "name")
  .populate("targetTask", "title");

const presentActivity = (activity, userId) => ({
  _id: String(activity._id),
  type: activity.type,
  message: activity.message,
  performedBy: activity.performedBy,
  targetUser: activity.targetUser,
  targetTeam: activity.targetTeam,
  targetProject: activity.targetProject,
  targetTask: activity.targetTask,
  isRead: activity.readBy.some((id) => String(id) === userId),
  createdAt: activity.createdAt,
  updatedAt: activity.updatedAt,
});

const getActivities = async (req, res) => {
  const { page, limit } = pagination(req.query);
  const filter = { recipients: req.user._id, hiddenFor: { $ne: req.user._id } };
  const [activities, total] = await Promise.all([
    populateActivity(Activity.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)),
    Activity.countDocuments(filter),
  ]);
  res.json({ success: true, data: activities.map((item) => presentActivity(item, req.userId)), total, page, pages: Math.ceil(total / limit) });
};

const getNotifications = async (req, res) => {
  const { page, limit } = pagination(req.query);
  const filter = { recipients: req.user._id, hiddenFor: { $ne: req.user._id } };
  const [notifications, total, unreadCount] = await Promise.all([
    populateActivity(Activity.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)),
    Activity.countDocuments(filter),
    unreadCountFor(req.user._id),
  ]);
  res.json({ success: true, data: notifications.map((item) => presentActivity(item, req.userId)), unreadCount, total, page, pages: Math.ceil(total / limit) });
};

const markRead = async (req, res) => {
  const activity = await Activity.findOneAndUpdate(
    { _id: req.params.id, recipients: req.user._id, hiddenFor: { $ne: req.user._id } },
    { $addToSet: { readBy: req.user._id } },
    { returnDocument: "after" },
  );
  if (!activity) throw new AppError("Notification not found", 404);
  const readIds = new Set(activity.readBy.map(String));
  const isRead = activity.recipients.every((recipient) => readIds.has(String(recipient)));
  if (isRead && !activity.isRead) await Activity.updateOne({ _id: activity._id }, { $set: { isRead: true } });
  const io = getIO();
  if (io) {
    io.to(userRoom(req.userId)).emit("notification:read", { id: String(activity._id) });
    io.to(userRoom(req.userId)).emit("notification:count", { unreadCount: await unreadCountFor(req.user._id) });
  }
  res.json({ success: true, data: { id: String(activity._id), isRead: true } });
};

const markAllRead = async (req, res) => {
  await Activity.updateMany(
    { recipients: req.user._id, hiddenFor: { $ne: req.user._id }, readBy: { $ne: req.user._id } },
    { $addToSet: { readBy: req.user._id } },
  );
  await Activity.updateMany(
    { recipients: { $all: [req.user._id], $size: 1 }, readBy: req.user._id },
    { $set: { isRead: true } },
  );
  const io = getIO();
  if (io) {
    io.to(userRoom(req.userId)).emit("notification:read", { all: true });
    io.to(userRoom(req.userId)).emit("notification:count", { unreadCount: 0 });
  }
  res.json({ success: true, unreadCount: 0 });
};

const deleteNotification = async (req, res) => {
  const activity = await Activity.findOneAndUpdate(
    { _id: req.params.id, recipients: req.user._id },
    { $addToSet: { hiddenFor: req.user._id } },
    { returnDocument: "after" },
  );
  if (!activity) throw new AppError("Notification not found", 404);
  const io = getIO();
  if (io) io.to(userRoom(req.userId)).emit("notification:count", { unreadCount: await unreadCountFor(req.user._id) });
  res.json({ success: true, message: "Notification deleted" });
};

module.exports = { getActivities, getNotifications, markRead, markAllRead, deleteNotification };
