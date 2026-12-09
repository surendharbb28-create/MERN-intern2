const mongoose = require("mongoose");

const activitySchema = new mongoose.Schema(
  {
    type: { type: String, required: true, trim: true, maxlength: 80, index: true },
    message: { type: String, required: true, trim: true, maxlength: 500 },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    targetUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    targetTeam: { type: mongoose.Schema.Types.ObjectId, ref: "Team", default: null },
    targetProject: { type: mongoose.Schema.Types.ObjectId, ref: "Project", default: null },
    targetTask: { type: mongoose.Schema.Types.ObjectId, ref: "Task", default: null },
    recipients: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }],
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    hiddenFor: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true, toJSON: { transform: (_, ret) => { delete ret.__v; return ret; } } },
);

activitySchema.index({ recipients: 1, createdAt: -1 });
activitySchema.index({ recipients: 1, readBy: 1, createdAt: -1 });

module.exports = mongoose.model("Activity", activitySchema);
