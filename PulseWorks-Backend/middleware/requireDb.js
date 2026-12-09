const mongoose = require("mongoose");
const AppError = require("../utils/AppError");

// Return a clear 503 instead of letting queries hang when MongoDB is not connected.
module.exports = (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return next(new AppError("Database is not connected. Check MONGODB_URI and Atlas network access.", 503));
  }
  next();
};
