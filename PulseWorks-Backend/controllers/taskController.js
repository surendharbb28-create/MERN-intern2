const Task = require("../models/Task");
const Project = require("../models/Project");
const Team = require("../models/Team");
const User = require("../models/User");
const { PRIORITIES, STATUSES } = require("../models/Task");
const AppError = require("../utils/AppError");
const cloudinary = require("../config/cloudinaryConfig");
const streamifier = require("streamifier");
const { sendUserNotification } = require("../services/notificationService");

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const recalculateProgress = async (projectId) => {
  if (!projectId) return;
  const [total, completed] = await Promise.all([Task.countDocuments({ project: projectId }), Task.countDocuments({ project: projectId, status: "Completed" })]);
  await Project.findByIdAndUpdate(projectId, { progress: total ? Math.round((completed / total) * 100) : 0 });
};

const notifyTaskAudience = async (task, activity, includeTeam = true, extraRecipients = []) => {
  const recipients = new Set([task.assignedEmployee && String(task.assignedEmployee)]);
  const admins = await User.find({ role: "Admin", accountStatus: "Active" }).select("_id");
  for (const admin of admins) recipients.add(String(admin._id));
  if (task.project) {
    const project = await Project.findById(task.project._id || task.project).select("projectManager");
    if (project?.projectManager) recipients.add(String(project.projectManager));
  }
  for (const recipient of extraRecipients) {
    if (recipient) recipients.add(String(recipient));
  }
  if (includeTeam && task.team) {
    const team = await Team.findById(task.team).select("members teamLeader");
    if (team) {
      for (const member of team.members) recipients.add(String(member));
      if (team.teamLeader) recipients.add(String(team.teamLeader));
    }
  }
  return sendUserNotification([...recipients].filter(Boolean), {
    ...activity,
    includePerformer: true,
    targetTask: task._id,
    targetTeam: task.team,
    targetProject: task.project,
  });
};

const canViewTask = (task, user) => {
  if (user.role === "Admin") return true;
  if (user.role === "Employee") return String(task.assignedEmployee || "") === String(user._id);
  if (user.role === "Manager") return task.project && String(task.project.projectManager || task.project) === String(user._id);
  return false;
};

const canManageTask = (task, user) => {
  if (user.role === "Admin") return true;
  if (user.role === "Manager") return task.project && String(task.project.projectManager || task.project) === String(user._id);
  return false;
};

const getTasks = async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const filter = {};
  if (req.user.role === "Employee") filter.assignedEmployee = req.user._id;
  if (req.user.role === "Manager") {
    const projects = await Project.find({ projectManager: req.user._id }).select("_id");
    const managedProjectIds = projects.map((p) => String(p._id));
    const requestedProject = req.query.project ? String(req.query.project) : null;
    filter.project = {
      $in: requestedProject
        ? managedProjectIds.includes(requestedProject) ? [requestedProject] : []
        : managedProjectIds,
    };
  }
  if (STATUSES.includes(req.query.status)) filter.status = req.query.status;
  if (PRIORITIES.includes(req.query.priority)) filter.priority = req.query.priority;
  if (req.query.assignedEmployee && req.user.role !== "Employee") {
    filter.assignedEmployee = req.query.assignedEmployee;
  }
  if (req.query.project && req.user.role === "Admin") filter.project = req.query.project;
  if (req.query.overdue === "true") filter.$and = [{ status: { $ne: "Completed" } }, { dueDate: { $lt: new Date() } }];
  if (typeof req.query.search === "string" && req.query.search.trim()) {
    const rx = new RegExp(escapeRegex(req.query.search.trim().slice(0, 100)), "i");
    filter.$or = [{ title: rx }, { description: rx }];
  }
  const [tasks, total] = await Promise.all([
    Task.find(filter).populate("project", "name projectManager").populate("team", "name").populate("assignedEmployee", "fullName email").populate("createdBy", "fullName email").sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Task.countDocuments(filter),
  ]);
  res.json({ success: true, count: tasks.length, total, page, pages: Math.ceil(total / limit), data: tasks });
};

const uploadTaskImage = async (file) => {
  if (!file) return null;
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({ folder: "pulseworks/tasks", transformation: [{ width: 1200, height: 1200, crop: "limit", quality: "auto" }] }, (error, result) => error ? reject(error) : resolve(result));
    streamifier.createReadStream(file.buffer).pipe(stream);
  });
};

const getTask = async (req, res) => {
  const task = await Task.findById(req.params.id).populate("project", "name projectManager").populate("team", "name members").populate("assignedEmployee", "fullName email").populate("createdBy", "fullName email");
  if (!task) throw new AppError("Task not found", 404);
  if (!canViewTask(task, req.user)) throw new AppError("You do not have permission to view this task", 403);
  res.json({ success: true, data: task });
};

const validateAssignment = async (projectId, teamId, employeeId) => {
  const project = await Project.findById(projectId).populate("assignedTeams", "_id");
  if (!project) throw new AppError("Project not found", 404);
  const team = await Team.findById(teamId);
  if (!team) throw new AppError("Team not found", 404);
  if (!project.assignedTeams.some((id) => String(id._id || id) === String(teamId))) throw new AppError("Team is not assigned to this project", 400);
  const employee = await User.findOne({ _id: employeeId, role: "Employee", accountStatus: "Active" });
  if (!employee) throw new AppError("Assigned employee must be an active Employee", 400);
  if (!team.members.some((id) => String(id) === String(employeeId))) throw new AppError("Assigned employee must belong to the selected team", 400);
  return employee;
};

const createTask = async (req, res) => {
  if (!["Admin", "Manager"].includes(req.user.role)) {
    throw new AppError("Only Admins and Managers can create tasks", 403);
  }
  const { title, description, project, team, assignedEmployee, priority, dueDate, status } = req.body;
  if (!title || !description || !project || !team || !assignedEmployee || !dueDate) {
    throw new AppError("Title, description, project, team, registered employee assignee and due date are required", 400);
  }
  const employee = await validateAssignment(project, team, assignedEmployee);
  const projectRecord = await Project.findById(project);
  if (!projectRecord) throw new AppError("Project not found", 404);
  if (req.user.role === "Manager" && String(projectRecord.projectManager) !== req.userId) throw new AppError("You can only create tasks in your assigned projects", 403);
  const task = await Task.create({ title, description, project, team, assignedEmployee: employee._id, assignedTo: employee.fullName, createdBy: req.user._id, priority: PRIORITIES.includes(priority) ? priority : "Medium", dueDate, status: STATUSES.includes(status) ? status : "Pending" });
  if (req.file) {
    const result = await uploadTaskImage(req.file);
    task.imageUrl = result.secure_url;
    task.imagePublicId = result.public_id;
    await task.save();
  }
  await recalculateProgress(project);
  await notifyTaskAudience(task, {
    type: "task.created",
    message: `${req.user.fullName} created and assigned task ${task.title} to ${employee.fullName}`,
    performedBy: req.userId,
  }, false);
  res.status(201).json({ success: true, data: await task.populate(["project", "team", "assignedEmployee", "createdBy"]) });
};

const updateTask = async (req, res) => {
  const task = await Task.findById(req.params.id).populate("project", "projectManager");
  if (!task) throw new AppError("Task not found", 404);
  if (!canManageTask(task, req.user)) throw new AppError("You do not have permission to modify this task", 403);
  if (req.user.role === "Employee") throw new AppError("Employees may only update task status", 403);

  const allowed = ["title", "description", "project", "team", "assignedEmployee", "assignedTo", "priority", "dueDate", "status"];
  const data = {};
  for (const field of allowed) if (req.body[field] !== undefined) data[field] = req.body[field];
  if (Object.keys(data).length === 0) throw new AppError("No valid fields to update", 400);
  if (data.priority && !PRIORITIES.includes(data.priority)) throw new AppError("Invalid priority", 400);
  if (data.status && !STATUSES.includes(data.status)) throw new AppError("Invalid status", 400);
  const projectId = data.project || task.project._id || task.project;
  const teamId = data.team || task.team;
  const employeeId = data.assignedEmployee || task.assignedEmployee;
  if (!employeeId) throw new AppError("Task must be assigned to a registered employee", 400);
  const previous = {
    assignedEmployee: String(task.assignedEmployee || ""),
    status: task.status,
    priority: task.priority,
    dueDate: new Date(task.dueDate).getTime(),
    title: task.title,
    description: task.description,
    imageUrl: task.imageUrl,
    project: String(task.project?._id || task.project || ""),
    team: String(task.team?._id || task.team || ""),
    assignedTo: task.assignedTo,
  };
  if (employeeId) {
    const employee = await validateAssignment(projectId, teamId, employeeId);
    data.assignedTo = employee.fullName;
  }
  task.set(data);
  if (req.file) {
    const result = await uploadTaskImage(req.file);
    if (task.imagePublicId) await cloudinary.uploader.destroy(task.imagePublicId).catch(() => {});
    task.imageUrl = result.secure_url;
    task.imagePublicId = result.public_id;
  }
  await task.save();
  await recalculateProgress(projectId);
  const assignmentChanged = String(task.assignedEmployee || "") !== previous.assignedEmployee;
  const statusChanged = task.status !== previous.status;
  const priorityChanged = task.priority !== previous.priority;
  const dueDateChanged = new Date(task.dueDate).getTime() !== previous.dueDate;
  const detailsChanged = task.title !== previous.title
    || task.description !== previous.description
    || task.imageUrl !== previous.imageUrl
    || String(task.project?._id || task.project || "") !== previous.project
    || String(task.team?._id || task.team || "") !== previous.team
    || task.assignedTo !== previous.assignedTo;
  if (assignmentChanged || statusChanged || priorityChanged || dueDateChanged || detailsChanged) {
    const type = assignmentChanged ? "task.assigned" : statusChanged ? "task.status_changed" : priorityChanged ? "task.priority_changed" : dueDateChanged ? "task.due_date_changed" : "task.updated";
    const message = assignmentChanged
      ? `${req.user.fullName} assigned task ${task.title} to ${task.assignedTo}`
      : statusChanged
        ? `${req.user.fullName} changed ${task.title} status to ${task.status}`
        : priorityChanged
          ? `${req.user.fullName} changed ${task.title} priority to ${task.priority}`
            : dueDateChanged
              ? `${req.user.fullName} changed the due date for ${task.title}`
              : `${req.user.fullName} updated task ${task.title}`;
    await notifyTaskAudience(task, { type, message, performedBy: req.userId }, true, assignmentChanged ? [previous.assignedEmployee] : []);
  }
  res.json({ success: true, data: await task.populate(["project", "team", "assignedEmployee", "createdBy"]) });
};

const updateTaskStatus = async (req, res) => {
  if (!STATUSES.includes(req.body.status)) throw new AppError("Invalid task status", 400);
  const task = await Task.findById(req.params.id);
  if (!task) throw new AppError("Task not found", 404);
  if (req.user.role === "Employee" && String(task.assignedEmployee) !== req.userId) throw new AppError("You can only update your assigned tasks", 403);
  if (req.user.role !== "Employee" && req.user.role !== "Admin" && req.user.role !== "Manager") throw new AppError("You do not have permission to update task status", 403);
  if (req.user.role === "Manager") {
    const project = await Project.findById(task.project);
    if (!project || String(project.projectManager) !== req.userId) throw new AppError("You cannot update this task", 403);
  }
  const previousStatus = task.status;
  task.status = req.body.status;
  await task.save();
  await recalculateProgress(task.project);
  if (previousStatus !== task.status) {
    await notifyTaskAudience(task, {
      type: "task.status_changed",
      message: `${req.user.fullName} changed ${task.title} status to ${task.status}`,
      performedBy: req.userId,
    });
  }
  res.json({ success: true, data: await task.populate(["project", "team", "assignedEmployee", "createdBy"]) });
};

const deleteTask = async (req, res) => {
  const task = await Task.findById(req.params.id).populate("project", "projectManager");
  if (!task) throw new AppError("Task not found", 404);
  if (!canManageTask(task, req.user)) throw new AppError("You do not have permission to delete this task", 403);
  if (req.user.role === "Employee") throw new AppError("Employees cannot delete tasks", 403);
  const projectId = task.project._id || task.project;
  await notifyTaskAudience(task, {
    type: "task.deleted",
    message: `${req.user.fullName} deleted task ${task.title}`,
    performedBy: req.userId,
  });
  await task.deleteOne();
  if (task.imagePublicId) await cloudinary.uploader.destroy(task.imagePublicId).catch(() => {});
  await recalculateProgress(projectId);
  res.json({ success: true, message: "Task deleted", data: task });
};

module.exports = { getTasks, getTask, createTask, updateTask, updateTaskStatus, deleteTask };
