const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Team = require("../models/Team");
const Project = require("../models/Project");
const { getAllowedOrigins } = require("../config/corsConfig");
const { getCookieToken } = require("../utils/authCookie");

let io;

const userRoom = (id) => `user:${id}`;
const roleRoom = (role) => `role:${role}`;
const teamRoom = (id) => `team:${id}`;
const disconnectUser = (id) => {
  if (io) io.in(userRoom(String(id))).disconnectSockets(true);
};

const configureSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: { origin: getAllowedOrigins(), credentials: true, methods: ["GET", "POST"] },
  });

  io.use(async (socket, next) => {
    try {
      const token = getCookieToken(socket.handshake.headers.cookie);
      if (!token || !process.env.JWT_SECRET) return next(new Error("Unauthorized"));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (!decoded.id) return next(new Error("Unauthorized"));
      const user = await User.findById(decoded.id).select("_id role accountStatus");
      if (!user || user.accountStatus !== "Active") return next(new Error("Unauthorized"));
      socket.data.user = { id: String(user._id), role: user.role };
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", async (socket) => {
    const { id, role } = socket.data.user;
    socket.join([userRoom(id), roleRoom(role)]);
    try {
      const [teams, managedProjects] = await Promise.all([
        Team.find(role === "Admin" ? {} : { $or: [{ members: id }, { teamLeader: id }] }).select("_id"),
        role === "Manager" ? Project.find({ projectManager: id }).select("assignedTeams") : [],
      ]);
      const teamIds = new Set(teams.map((team) => String(team._id)));
      for (const project of managedProjects) {
        for (const teamId of project.assignedTeams) teamIds.add(String(teamId));
      }
      for (const teamId of teamIds) socket.join(teamRoom(teamId));
    } catch (error) {
      console.error("Could not load authorized Socket.IO rooms:", error.message);
      socket.disconnect(true);
    }
  });

  return io;
};

const refreshTeamRoom = async (teamId) => {
  if (!io) return;
  const team = await Team.findById(teamId).select("members teamLeader");
  if (!team) {
    const sockets = await io.in(teamRoom(String(teamId))).fetchSockets();
    for (const socket of sockets) socket.leave(teamRoom(String(teamId)));
    return;
  }
  const projectManagers = await Project.find({ assignedTeams: teamId }).distinct("projectManager");
  const authorized = new Set([
    ...team.members.map(String),
    ...(team.teamLeader ? [String(team.teamLeader)] : []),
    ...projectManagers.map(String),
  ]);
  const room = teamRoom(String(teamId));
  const sockets = await io.in(room).fetchSockets();
  for (const socket of sockets) {
    if (socket.data.user.role !== "Admin" && !authorized.has(socket.data.user.id)) socket.leave(room);
  }
  for (const userId of authorized) io.in(userRoom(userId)).socketsJoin(room);
  io.in(roleRoom("Admin")).socketsJoin(room);
};

module.exports = { configureSocket, getIO: () => io, userRoom, roleRoom, teamRoom, disconnectUser, refreshTeamRoom };
