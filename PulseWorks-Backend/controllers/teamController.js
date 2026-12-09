const Team = require("../models/Team");
const User = require("../models/User");
const Project = require("../models/Project");
const Task = require("../models/Task");
const AppError = require("../utils/AppError");
const { sendTeamNotification } = require("../services/notificationService");
const { refreshTeamRoom } = require("../services/socketServer");

const escapeRegex = (v) => v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getTeams = async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const filter = {};
  if (req.user.role === "Manager") {
    const led = await Team.find({ teamLeader: req.user._id }).select("_id");
    const projects = await Project.find({ projectManager: req.user._id }).select("assignedTeams");
    const teamIds = [...new Set([...led.map((t) => String(t._id)), ...projects.flatMap((p) => p.assignedTeams.map(String))])];
    filter._id = { $in: teamIds };
  } else if (req.user.role === "Employee") {
    filter.members = req.user._id;
  }
  if (typeof req.query.search === "string" && req.query.search.trim()) {
    const rx = new RegExp(escapeRegex(req.query.search.trim().slice(0, 100)), "i");
    filter.$or = [{ name: rx }, { description: rx }];
  }
  const [teams, total] = await Promise.all([
    Team.find(filter).populate("teamLeader", "fullName email role accountStatus").populate("members", "fullName email role accountStatus").sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Team.countDocuments(filter),
  ]);
  res.json({ success: true, count: teams.length, total, page, pages: Math.ceil(total / limit), data: teams });
};

const getTeam = async (req, res) => {
  const team = await Team.findById(req.params.id).populate("teamLeader", "fullName email role accountStatus").populate("members", "fullName email role accountStatus");
  if (!team) throw new AppError("Team not found", 404);
  if (req.user.role === "Employee" && !team.members.some((u) => String(u._id) === req.userId)) throw new AppError("You do not have access to this team", 403);
  res.json({ success: true, data: team });
};

const createTeam = async (req, res) => {
  const { name, description, teamLeader, members } = req.body;
  if (!name) throw new AppError("Team name is required", 400);
  if (teamLeader) {
    const leader = await User.findOne({ _id: teamLeader, accountStatus: "Active", role: { $in: ["Manager", "Employee"] } });
    if (!leader) throw new AppError("Team leader must be an active eligible account", 400);
  }
  const uniqueMembers = [...new Set((Array.isArray(members) ? members : []).map(String))];
  if (uniqueMembers.length) {
    const valid = await User.countDocuments({ _id: { $in: uniqueMembers }, accountStatus: "Active", role: "Employee" });
    if (valid !== uniqueMembers.length) throw new AppError("All team members must be active employees", 400);
  }
  const team = await Team.create({ name, description, teamLeader: teamLeader || null, members: uniqueMembers });
  await refreshTeamRoom(team._id);
  await sendTeamNotification(team._id, {
    type: "team.created",
    message: `${req.user.fullName} created team ${team.name}`,
    performedBy: req.userId,
    targetTeam: team._id,
  });
  res.status(201).json({ success: true, data: await team.populate(["teamLeader", "members"]) });
};

const updateTeam = async (req, res) => {
  const team = await Team.findById(req.params.id);
  if (!team) throw new AppError("Team not found", 404);
  if (req.body.teamLeader !== undefined) {
    if (req.body.teamLeader) {
      const leader = await User.findOne({ _id: req.body.teamLeader, accountStatus: "Active", role: { $in: ["Manager", "Employee"] } });
      if (!leader) throw new AppError("Team leader must be an active eligible account", 400);
    }
    team.teamLeader = req.body.teamLeader || null;
  }
  for (const field of ["name", "description"]) if (req.body[field] !== undefined) team[field] = req.body[field];
  if (req.body.members !== undefined) {
    if (!Array.isArray(req.body.members)) throw new AppError("Members must be an array", 400);
    const unique = [...new Set(req.body.members.map(String))];
    const valid = await User.countDocuments({ _id: { $in: unique }, accountStatus: "Active", role: "Employee" });
    if (valid !== unique.length) throw new AppError("All team members must be active employees", 400);
    const previousMembers = team.members.map(String);
    const added = unique.filter((id) => !previousMembers.includes(id));
    const removed = previousMembers.filter((id) => !unique.includes(id));
    team.members = unique;
    team.$locals.membershipChanges = { added, removed };
  }
  const previousName = team.name;
  await team.save();
  await refreshTeamRoom(team._id);
  const changes = team.$locals.membershipChanges || { added: [], removed: [] };
  await sendTeamNotification(team._id, {
    type: "team.updated",
    message: `${req.user.fullName} updated ${team.name === previousName ? "team details" : `the team name to ${team.name}`}`,
    performedBy: req.userId,
    targetTeam: team._id,
  }, [...changes.added, ...changes.removed]);
  res.json({ success: true, data: await team.populate(["teamLeader", "members"]) });
};

const deleteTeam = async (req, res) => {
  const team = await Team.findById(req.params.id);
  if (!team) throw new AppError("Team not found", 404);
  await sendTeamNotification(team._id, {
    type: "team.deleted",
    message: `${req.user.fullName} deleted team ${team.name}`,
    performedBy: req.userId,
    targetTeam: team._id,
  });
  await team.deleteOne();
  await refreshTeamRoom(team._id);
  await Promise.all([Project.updateMany({}, { $pull: { assignedTeams: team._id } }), Task.updateMany({ team: team._id }, { $unset: { team: "" } })]);
  res.json({ success: true, message: "Team deleted safely", data: team });
};

const addMember = async (req, res) => {
  const team = await Team.findById(req.params.id);
  if (!team) throw new AppError("Team not found", 404);
  const user = await User.findOne({ _id: req.body.userId, accountStatus: "Active", role: "Employee" });
  if (!user) throw new AppError("Member must be an active employee", 400);
  if (team.members.some((id) => String(id) === String(user._id))) throw new AppError("User is already a team member", 409);
  team.members.push(user._id);
  await team.save();
  await refreshTeamRoom(team._id);
  await sendTeamNotification(team._id, {
    type: "team.member_added",
    message: `${req.user.fullName} added ${user.fullName} to ${team.name}`,
    performedBy: req.userId,
    targetUser: user._id,
    targetTeam: team._id,
  }, [user._id]);
  res.json({ success: true, data: await team.populate(["teamLeader", "members"]) });
};

const removeMember = async (req, res) => {
  const team = await Team.findById(req.params.id);
  if (!team) throw new AppError("Team not found", 404);
  if (!team.members.some((id) => String(id) === req.params.userId)) throw new AppError("Team member not found", 404);
  team.members = team.members.filter((id) => String(id) !== req.params.userId);
  await team.save();
  await refreshTeamRoom(team._id);
  const removedUser = await User.findById(req.params.userId).select("fullName");
  await sendTeamNotification(team._id, {
    type: "team.member_removed",
    message: `${req.user.fullName} removed ${removedUser?.fullName || "a member"} from ${team.name}`,
    performedBy: req.userId,
    targetUser: req.params.userId,
    targetTeam: team._id,
  }, [req.params.userId]);
  res.json({ success: true, data: await team.populate(["teamLeader", "members"]) });
};

module.exports = { getTeams, getTeam, createTeam, updateTeam, deleteTeam, addMember, removeMember };
