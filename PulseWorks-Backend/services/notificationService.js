const Activity = require("../models/Activity");
const User = require("../models/User");
const Team = require("../models/Team");
const { getIO, userRoom } = require("./socketServer");

const uniqueRecipientIds = (recipientIds, performedBy, includePerformer = false) => {
  const performerId = String(performedBy?._id || performedBy || "");
  return [...new Set((recipientIds || []).filter(Boolean).map(String))]
    .filter((id) => includePerformer || id !== performerId);
};

const serializeActivity = (activity, userId) => {
  const data = activity.toObject ? activity.toObject() : activity;
  return {
    _id: String(data._id),
    type: data.type,
    message: data.message,
    performedBy: data.performedBy && typeof data.performedBy === "object"
      ? { _id: String(data.performedBy._id), fullName: data.performedBy.fullName, avatar: data.performedBy.avatar }
      : data.performedBy,
    targetUser: data.targetUser,
    targetTeam: data.targetTeam,
    targetProject: data.targetProject,
    targetTask: data.targetTask,
    isRead: (data.readBy || []).some((id) => String(id._id || id) === String(userId)),
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
};

const unreadCountFor = (userId) => Activity.countDocuments({
  recipients: userId,
  hiddenFor: { $ne: userId },
  readBy: { $ne: userId },
});

const broadcastActivity = async (activity) => {
  const io = getIO();
  if (!io) return;
  const recipients = activity.recipients.map((id) => String(id._id || id));
  for (const recipientId of recipients) {
    try {
      const payload = serializeActivity(activity, recipientId);
      io.to(userRoom(recipientId)).emit("notification:new", payload);
      io.to(userRoom(recipientId)).emit("activity:new", payload);
      io.to(userRoom(recipientId)).emit("workspace:updated", {
        type: activity.type,
        targetTeam: activity.targetTeam ? String(activity.targetTeam._id || activity.targetTeam) : null,
        targetProject: activity.targetProject ? String(activity.targetProject._id || activity.targetProject) : null,
        targetTask: activity.targetTask ? String(activity.targetTask._id || activity.targetTask) : null,
      });
      const unreadCount = await unreadCountFor(recipientId);
      io.to(userRoom(recipientId)).emit("notification:count", { unreadCount });
    } catch (error) {
      console.error(`Could not emit notification to user ${recipientId}:`, error.message);
    }
  }
};

const createActivity = async ({ type, message, performedBy, recipients, includePerformer, ...targets }) => {
  const recipientIds = uniqueRecipientIds(recipients, performedBy, includePerformer);
  if (!recipientIds.length) return null;
  const activity = await Activity.create({
    type,
    message,
    performedBy: performedBy?._id || performedBy,
    recipients: recipientIds,
    ...targets,
  });
  await activity.populate("performedBy", "fullName avatar");
  await broadcastActivity(activity);
  return activity;
};

const sendUserNotification = (recipientIds, activity) =>
  createActivity({ ...activity, recipients: recipientIds });

const sendTeamNotification = async (teamId, activity, extraRecipients = []) => {
  const [team, admins] = await Promise.all([
    Team.findById(teamId).select("members teamLeader"),
    User.find({ role: "Admin", accountStatus: "Active" }).select("_id"),
  ]);
  if (!team) return null;
  return createActivity({
    ...activity,
    includePerformer: true,
    targetTeam: activity.targetTeam || team._id,
    recipients: [...team.members, team.teamLeader, ...admins.map((admin) => admin._id), ...extraRecipients],
  });
};

const sendAdminNotification = async (activity, extraRecipients = []) => {
  const admins = await User.find({ role: "Admin", accountStatus: "Active" }).select("_id");
  return createActivity({
    ...activity,
    recipients: [...admins.map((admin) => admin._id), ...extraRecipients],
  });
};

module.exports = {
  createActivity,
  sendUserNotification,
  sendTeamNotification,
  sendAdminNotification,
  broadcastActivity,
  unreadCountFor,
};
