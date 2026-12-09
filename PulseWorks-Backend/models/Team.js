const mongoose = require("mongoose");

const teamSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 2000, default: "" },
    teamLeader: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true, toJSON: { transform: (_, ret) => { delete ret.__v; return ret; } } }
);

teamSchema.index({ name: 1 }, { unique: true });
teamSchema.index({ teamLeader: 1, members: 1 });

module.exports = mongoose.model("Team", teamSchema);
