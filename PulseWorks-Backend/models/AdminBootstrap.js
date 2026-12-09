const mongoose = require("mongoose");

const adminBootstrapSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    claimedAt: { type: Date, default: Date.now },
  },
  { versionKey: false },
);

module.exports = mongoose.model("AdminBootstrap", adminBootstrapSchema);
