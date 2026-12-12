require("dotenv").config();

const crypto = require("node:crypto");
const mongoose = require("mongoose");
const User = require("../models/User");
const Team = require("../models/Team");
const Project = require("../models/Project");

const MARKER = "Created by the PulseWorks task-option seed command.";
const SAMPLE_EMPLOYEE_COUNT = 9;

const createPassword = () => crypto.randomBytes(32).toString("base64url");

const getOrCreateSampleUser = async ({ email, fullName, role }) => {
  let user = await User.findOne({ email });
  if (user) {
    if (user.role !== role || user.accountStatus !== "Active") {
      throw new Error(`Sample account ${email} already exists but is not an active ${role}.`);
    }
    return user;
  }

  user = await User.create({
    fullName,
    email,
    password: createPassword(),
    role,
    accountStatus: "Active",
  });
  return user;
};

const getOrCreateSampleTeam = async ({ name, manager, members }) => {
  let team = await Team.findOne({ name });
  if (team && !team.description.includes(MARKER)) {
    throw new Error(`A team named "${name}" already exists and was not created by this seed command.`);
  }

  if (!team) team = new Team({ name });
  team.description = MARKER;
  team.teamLeader = manager._id;
  team.members = members.map((member) => member._id);
  await team.save();
  return team;
};

const getOrCreateSampleProject = async ({ name, manager, team, startDate, endDate }) => {
  let project = await Project.findOne({ name });
  if (project && !project.description.includes(MARKER)) {
    throw new Error(`A project named "${name}" already exists and was not created by this seed command.`);
  }

  if (!project) project = new Project({ name });
  project.description = MARKER;
  project.startDate = startDate;
  project.endDate = endDate;
  project.projectManager = manager._id;
  project.assignedTeams = [team._id];
  project.status = "Active";
  project.progress = 0;
  await project.save();
  return project;
};

const seed = async () => {
  if (!process.argv.includes("--apply")) {
    console.log("Preview only. This command creates 1 sample Manager, 9 sample Employees, 3 teams, and 3 projects.");
    console.log("To write these records to the database in MONGODB_URI, run: npm run seed:task-options -- --apply");
    return;
  }

  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is not configured.");
  await mongoose.connect(process.env.MONGODB_URI, {
    dbName: "pulseworksDB",
    serverSelectionTimeoutMS: 10000,
  });

  const activeAdmin = await User.findOne({ role: "Admin", accountStatus: "Active" });
  if (!activeAdmin) throw new Error("Create or activate an Admin account before seeding sample records.");

  let manager = await User.findOne({ role: "Manager", accountStatus: "Active" }).sort({ createdAt: 1 });
  if (!manager) {
    manager = await getOrCreateSampleUser({
      email: "sample.manager@pulseworks.example",
      fullName: "Sample Project Manager",
      role: "Manager",
    });
  }

  const employees = [];
  for (let index = 1; index <= SAMPLE_EMPLOYEE_COUNT; index += 1) {
    const number = String(index).padStart(2, "0");
    employees.push(await getOrCreateSampleUser({
      email: `sample.employee.${number}@pulseworks.example`,
      fullName: `Sample Employee ${number}`,
      role: "Employee",
    }));
  }

  const startDate = new Date();
  startDate.setHours(0, 0, 0, 0);
  const endDate = new Date(startDate);
  endDate.setDate(endDate.getDate() + 90);

  for (let index = 0; index < 3; index += 1) {
    const teamNumber = index + 1;
    const members = employees.slice(index * 3, index * 3 + 3);
    const team = await getOrCreateSampleTeam({
      name: `Sample Team ${teamNumber}`,
      manager,
      members,
    });
    await getOrCreateSampleProject({
      name: `Sample Project ${teamNumber}`,
      manager,
      team,
      startDate,
      endDate,
    });
  }

  console.log("Seed complete: 3 sample projects, 3 sample teams, and 9 active sample employees are ready.");
  console.log("Each sample project is linked to one team with 3 active employees.");
  console.log("Sample accounts use random passwords and are intended only for task assignment.");
};

seed()
  .catch((error) => {
    console.error(`Task-option seed failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });