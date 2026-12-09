const mongoose = require("mongoose");
const AppError = require("../utils/AppError");

const validateParam = (param, req, res, next) => {
  if (!mongoose.isValidObjectId(req.params[param]) || String(req.params[param]).length !== 24) {
    return next(new AppError("Invalid ID format", 400));
  }
  next();
};

const validateObjectId = (req, res, next) => validateParam("id", req, res, next);
validateObjectId.forParam = (param) => (req, res, next) => validateParam(param, req, res, next);

module.exports = validateObjectId;
