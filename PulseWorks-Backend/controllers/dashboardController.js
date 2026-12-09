const User = require("../models/User");
const Team = require("../models/Team");
const Project = require("../models/Project");
const Task = require("../models/Task");

const overdueFilter = () => ({ status: { $ne: "Completed" }, dueDate: { $lt: new Date() } });

const adminDashboard = async (req, res) => {
  const [totalUsers, activeUsers, inactiveUsers, pendingUsers, totalTeams, totalProjects, activeProjects, completedProjects, totalTasks, overdueTasks, statusRows, recentTasks] = await Promise.all([
    User.countDocuments(), User.countDocuments({ accountStatus: "Active" }), User.countDocuments({ accountStatus: "Inactive" }), User.countDocuments({ accountStatus: "Pending" }),
    Team.countDocuments(), Project.countDocuments(), Project.countDocuments({ status: "Active" }), Project.countDocuments({ status: "Completed" }),
    Task.countDocuments(), Task.countDocuments(overdueFilter()), Task.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Task.find().populate("assignedEmployee", "fullName").populate("project", "name").sort({ updatedAt: -1 }).limit(8),
  ]);
  res.json({ success: true, data: { totalUsers, activeUsers, inactiveUsers, pendingUsers, totalTeams, totalProjects, activeProjects, completedProjects, totalTasks, overdueTasks, taskStatus: statusRows, recentActivities: recentTasks } });
};

const managerDashboard = async (req, res) => {
  const projects = await Project.find({ projectManager: req.user._id });
  const projectIds = projects.map((p) => p._id);
  const ledTeams = await Team.find({ teamLeader: req.user._id }).select("_id name members");
  const teamIds = await Team.find({ _id: { $in: projects.flatMap((p) => p.assignedTeams) } }).select("_id name members");
  const teams = [...new Map([...ledTeams, ...teamIds].map((t) => [String(t._id), t])).values()];
  const [totalTasks, pendingTasks, inProgressTasks, completedTasks, overdueTasks] = await Promise.all([
    Task.countDocuments({ project: { $in: projectIds } }),
    Task.countDocuments({ project: { $in: projectIds }, status: "Pending" }),
    Task.countDocuments({ project: { $in: projectIds }, status: "In Progress" }),
    Task.countDocuments({ project: { $in: projectIds }, status: "Completed" }),
    Task.countDocuments({ project: { $in: projectIds }, ...overdueFilter() }),
  ]);
  res.json({ success: true, data: { projects, assignedTeams: teams, totalTasks, pendingTasks, inProgressTasks, completedTasks, overdueTasks } });
};

const employeeDashboard = async (req, res) => {
  const teams = await Team.find({ members: req.user._id }).select("_id name");
  const teamIds = teams.map((t) => t._id);
  const projects = await Project.find({ assignedTeams: { $in: teamIds } }).populate("assignedTeams", "name");
  const projectIds = projects.map((p) => p._id);
  const taskFilter = { assignedEmployee: req.user._id };
  const [myTasks, pendingTasks, inProgressTasks, reviewTasks, completedTasks, overdueTasks, upcoming] = await Promise.all([
    Task.countDocuments(taskFilter), Task.countDocuments({ ...taskFilter, status: "Pending" }), Task.countDocuments({ ...taskFilter, status: "In Progress" }),
    Task.countDocuments({ ...taskFilter, status: "In Review" }), Task.countDocuments({ ...taskFilter, status: "Completed" }),
    Task.countDocuments({ ...taskFilter, ...overdueFilter() }),
    Task.find({ assignedEmployee: req.user._id, status: { $ne: "Completed" }, dueDate: { $gte: new Date() } }).sort({ dueDate: 1 }).limit(8),
  ]);
  res.json({ success: true, data: { myTasks, pendingTasks, inProgressTasks, reviewTasks, completedTasks, overdueTasks, projects, upcomingDeadlines: upcoming } });
};

module.exports = { adminDashboard, managerDashboard, employeeDashboard };
