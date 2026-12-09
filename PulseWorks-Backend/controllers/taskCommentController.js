const Task = require("../models/Task");
const Team = require("../models/Team");
const Project = require("../models/Project");
const TaskComment = require("../models/TaskComment");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const { sendUserNotification } = require("../services/notificationService");

const canAccessTask = async (task, user) => {
  if (user.role === "Admin") return true;
  if (user.role === "Employee") {
    if (String(task.assignedEmployee || "") === String(user._id)) return true;
    return Boolean(task.team && await Team.exists({ _id: task.team, members: user._id }));
  }
  if (user.role === "Manager") {
    const project = await Project.findById(task.project).select("projectManager");
    return Boolean(project && String(project.projectManager) === String(user._id));
  }
  return false;
};

const getComments = async (req, res) => {
  const task = await Task.findById(req.params.id).select("_id team project assignedEmployee");
  if (!task) throw new AppError("Task not found", 404);
  if (!(await canAccessTask(task, req.user))) throw new AppError("You do not have permission to view this task discussion", 403);
  const comments = await TaskComment.find({ task: task._id }).populate("performedBy", "fullName avatar").sort({ createdAt: 1 });
  res.json({ success: true, data: comments });
};

const createComment = async (req, res) => {
  if (typeof req.body.message !== "string" || !req.body.message.trim()) throw new AppError("Comment message is required", 400);
  if (req.body.message.trim().length > 2000) throw new AppError("Comment must be 2000 characters or fewer", 400);
  const task = await Task.findById(req.params.id);
  if (!task) throw new AppError("Task not found", 404);
  if (!(await canAccessTask(task, req.user))) throw new AppError("You do not have permission to comment on this task", 403);
  const comment = await TaskComment.create({ task: task._id, performedBy: req.user._id, message: req.body.message.trim() });
  await comment.populate("performedBy", "fullName avatar");
  const team = task.team ? await Team.findById(task.team).select("members teamLeader") : null;
  const admins = await User.find({ role: "Admin", accountStatus: "Active" }).select("_id");
  await sendUserNotification([
    task.assignedEmployee,
    ...(team?.members || []),
    team?.teamLeader,
    ...admins.map((admin) => admin._id),
    ...(await Project.findById(task.project).select("projectManager").then((project) => project ? [project.projectManager] : [])),
  ], {
    type: "task.comment_added",
    message: `${req.user.fullName} commented on ${task.title}`,
    performedBy: req.userId,
    includePerformer: true,
    targetTask: task._id,
    targetTeam: task.team,
    targetProject: task.project,
  });
  res.status(201).json({ success: true, data: comment });
};

module.exports = { getComments, createComment };
