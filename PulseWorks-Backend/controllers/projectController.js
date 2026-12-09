const Project = require("../models/Project");
const Team = require("../models/Team");
const User = require("../models/User");
const Task = require("../models/Task");
const AppError = require("../utils/AppError");
const { sendUserNotification } = require("../services/notificationService");
const { refreshTeamRoom } = require("../services/socketServer");

const escapeRegex = (v) => v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const assertProjectAccess = (project, user) => {
  if (user.role === "Admin") return;
  if (user.role === "Manager" && String(project.projectManager?._id || project.projectManager) === userId(user)) return;
  if (user.role === "Employee") return;
  throw new AppError("You do not have permission to access this project", 403);
};
const userId = (user) => String(user._id);

const notifyProjectAudience = async (project, activity) => {
  const teams = await Team.find({ _id: { $in: project.assignedTeams } }).select("members teamLeader");
  const recipients = new Set([String(project.projectManager)]);
  const admins = await User.find({ role: "Admin", accountStatus: "Active" }).select("_id");
  for (const admin of admins) recipients.add(String(admin._id));
  for (const team of teams) {
    for (const member of team.members) recipients.add(String(member));
    if (team.teamLeader) recipients.add(String(team.teamLeader));
  }
  return sendUserNotification([...recipients], { ...activity, includePerformer: true, targetProject: project._id });
};

const getProjects = async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const filter = {};
  if (req.user.role === "Manager") filter.projectManager = req.user._id;
  if (req.user.role === "Employee") {
    const teams = await Team.find({ members: req.user._id }).select("_id");
    filter.assignedTeams = { $in: teams.map((t) => t._id) };
  }
  if (["Planning", "Active", "On Hold", "Completed"].includes(req.query.status)) filter.status = req.query.status;
  if (typeof req.query.search === "string" && req.query.search.trim()) {
    const rx = new RegExp(escapeRegex(req.query.search.trim().slice(0, 100)), "i");
    filter.$or = [{ name: rx }, { description: rx }];
  }
  const [projects, total] = await Promise.all([
    Project.find(filter).populate("projectManager", "fullName email role accountStatus").populate("assignedTeams", "name teamLeader members").sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Project.countDocuments(filter),
  ]);
  res.json({ success: true, count: projects.length, total, page, pages: Math.ceil(total / limit), data: projects });
};

const getProject = async (req, res) => {
  const project = await Project.findById(req.params.id).populate("projectManager", "fullName email role accountStatus").populate({ path: "assignedTeams", populate: { path: "members teamLeader", select: "fullName email role accountStatus" } });
  if (!project) throw new AppError("Project not found", 404);
  if (req.user.role === "Manager" && String(project.projectManager?._id || project.projectManager) !== req.userId) throw new AppError("You do not have permission to access this project", 403);
  if (req.user.role === "Employee") {
    const authorized = project.assignedTeams.some((team) => team.members.some((member) => String(member._id || member) === req.userId));
    if (!authorized) throw new AppError("You do not have permission to access this project", 403);
  }
  res.json({ success: true, data: project });
};

const recalculateProgress = async (projectId) => {
  const [total, completed] = await Promise.all([Task.countDocuments({ project: projectId }), Task.countDocuments({ project: projectId, status: "Completed" })]);
  await Project.findByIdAndUpdate(projectId, { progress: total ? Math.round((completed / total) * 100) : 0 });
};

const createProject = async (req, res) => {
  const { name, description, startDate, endDate, projectManager, assignedTeams, status } = req.body;
  if (!name || !startDate || !endDate || !projectManager) throw new AppError("Name, start date, end date and project manager are required", 400);
  if (new Date(endDate) < new Date(startDate)) throw new AppError("End date must be on or after start date", 400);
  const manager = await User.findOne({ _id: projectManager, role: "Manager", accountStatus: "Active" });
  if (!manager) throw new AppError("Project manager must be an active Manager", 400);
  const teams = Array.isArray(assignedTeams) ? [...new Set(assignedTeams.map(String))] : [];
  if (teams.length) {
    const valid = await Team.countDocuments({ _id: { $in: teams } });
    if (valid !== teams.length) throw new AppError("One or more assigned teams are invalid", 400);
  }
  if (status && !["Planning", "Active", "On Hold", "Completed"].includes(status)) throw new AppError("Invalid project status", 400);
  const project = await Project.create({ name, description, startDate, endDate, projectManager, assignedTeams: teams, status: status || "Planning", progress: 0 });
  await Promise.all(teams.map(refreshTeamRoom));
  await notifyProjectAudience(project, {
    type: "project.created",
    message: `${req.user.fullName} created project ${project.name}`,
    performedBy: req.userId,
  });
  res.status(201).json({ success: true, data: await project.populate(["projectManager", "assignedTeams"]) });
};

const updateProject = async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) throw new AppError("Project not found", 404);
  if (req.user.role === "Manager" && String(project.projectManager) !== req.userId) throw new AppError("You do not have permission to modify this project", 403);
  const allowed = ["name", "description", "startDate", "endDate", "projectManager", "assignedTeams", "status"];
  const data = {};
  for (const field of allowed) if (req.body[field] !== undefined) data[field] = req.body[field];
  if (Object.keys(data).length === 0) throw new AppError("No valid fields to update", 400);
  const startDate = data.startDate || project.startDate;
  const endDate = data.endDate || project.endDate;
  const previousStatus = project.status;
  const previousTeams = project.assignedTeams.map(String);
  if (new Date(endDate) < new Date(startDate)) throw new AppError("End date must be on or after start date", 400);
  if (data.projectManager) {
    const manager = await User.findOne({ _id: data.projectManager, role: "Manager", accountStatus: "Active" });
    if (!manager) throw new AppError("Project manager must be an active Manager", 400);
  }
  if (data.assignedTeams) {
    if (!Array.isArray(data.assignedTeams)) throw new AppError("Assigned teams must be an array", 400);
    data.assignedTeams = [...new Set(data.assignedTeams.map(String))];
    const valid = await Team.countDocuments({ _id: { $in: data.assignedTeams } });
    if (valid !== data.assignedTeams.length) throw new AppError("One or more assigned teams are invalid", 400);
  }
  if (data.status && !["Planning", "Active", "On Hold", "Completed"].includes(data.status)) throw new AppError("Invalid project status", 400);
  project.set(data);
  await project.save();
  await Promise.all([...new Set([...previousTeams, ...project.assignedTeams.map(String)])].map(refreshTeamRoom));
  const statusChanged = data.status !== undefined && data.status !== previousStatus;
  if (Object.keys(data).length) {
    await notifyProjectAudience(project, {
      type: statusChanged ? "project.status_changed" : "project.updated",
      message: statusChanged
        ? `${req.user.fullName} changed ${project.name} status to ${project.status}`
        : `${req.user.fullName} updated project ${project.name}`,
      performedBy: req.userId,
    });
  }
  res.json({ success: true, data: await project.populate(["projectManager", "assignedTeams"]) });
};

const deleteProject = async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) throw new AppError("Project not found", 404);
  if (req.user.role === "Manager" && String(project.projectManager) !== req.userId) throw new AppError("You do not have permission to delete this project", 403);
  await notifyProjectAudience(project, {
    type: "project.deleted",
    message: `${req.user.fullName} deleted project ${project.name}`,
    performedBy: req.userId,
  });
  await Task.deleteMany({ project: project._id });
  await project.deleteOne();
  res.json({ success: true, message: "Project and its tasks deleted safely", data: project });
};

module.exports = { getProjects, getProject, createProject, updateProject, deleteProject, recalculateProgress };
