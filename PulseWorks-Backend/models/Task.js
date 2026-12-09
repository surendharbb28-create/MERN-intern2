const mongoose = require("mongoose");

const PRIORITIES = ["Low", "Medium", "High"];
const STATUSES = ["Pending", "In Progress", "In Review", "Completed"];

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", default: null },
    team: { type: mongoose.Schema.Types.ObjectId, ref: "Team", default: null },
    assignedEmployee: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    assignedTo: { type: String, trim: true, maxlength: 100, default: "" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    priority: { type: String, enum: PRIORITIES, default: "Medium" },
    dueDate: { type: Date, required: true },
    status: { type: String, enum: STATUSES, default: "Pending" },
    imageUrl: { type: String, default: "", trim: true, maxlength: 2048 },
    imagePublicId: { type: String, default: "", trim: true, maxlength: 512 },
  },
  { timestamps: true }
);

taskSchema.index({ status: 1, priority: 1 });
taskSchema.index({ project: 1, team: 1, assignedEmployee: 1 });
taskSchema.index({ dueDate: 1 });

const Task = mongoose.model("Task", taskSchema);
module.exports = Task;
module.exports.PRIORITIES = PRIORITIES;
module.exports.STATUSES = STATUSES;
