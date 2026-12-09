const mongoose = require("mongoose");

const STATUSES = ["Planning", "Active", "On Hold", "Completed"];

const projectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 150 },
    description: { type: String, trim: true, maxlength: 3000, default: "" },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    projectManager: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    assignedTeams: [{ type: mongoose.Schema.Types.ObjectId, ref: "Team", default: [] }],
    status: { type: String, enum: STATUSES, default: "Planning" },
    progress: { type: Number, min: 0, max: 100, default: 0 },
  },
  { timestamps: true, toJSON: { transform: (_, ret) => { delete ret.__v; return ret; } } }
);

projectSchema.pre("validate", function () {
  if (this.endDate && this.startDate && this.endDate < this.startDate) {
    this.invalidate("endDate", "End date must be on or after start date");
  }
});

projectSchema.index({ projectManager: 1, status: 1 });
projectSchema.index({ name: "text", description: "text" });

const Project = mongoose.model("Project", projectSchema);
module.exports = Project;
module.exports.STATUSES = STATUSES;
