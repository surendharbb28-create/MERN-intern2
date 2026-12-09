const mongoose = require("mongoose");

const taskCommentSchema = new mongoose.Schema(
  {
    task: { type: mongoose.Schema.Types.ObjectId, ref: "Task", required: true, index: true },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    message: { type: String, required: true, trim: true, minlength: 1, maxlength: 2000 },
  },
  { timestamps: true, toJSON: { transform: (_, ret) => { delete ret.__v; return ret; } } },
);

taskCommentSchema.index({ task: 1, createdAt: -1 });

module.exports = mongoose.model("TaskComment", taskCommentSchema);
