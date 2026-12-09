const jwt = require("jsonwebtoken");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const { getCookieToken } = require("../utils/authCookie");

const authMiddleware = async (req, res, next) => {
  const authorization = req.headers.authorization;
  const token = authorization?.startsWith("Bearer ")
    ? authorization.slice(7).trim()
    : getCookieToken(req.headers.cookie);
  if (!token || !process.env.JWT_SECRET) return next(new AppError("Authentication token is required", 401));

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded.id) return next(new AppError("Invalid authentication token", 401));
    const user = await User.findById(decoded.id);
    if (!user) return next(new AppError("User not found", 401));
    if (user.accountStatus !== "Active") return next(new AppError("Account is inactive", 403));
    req.userId = String(user._id);
    req.user = user;
    next();
  } catch (error) {
    if (error.statusCode) return next(error);
    return next(new AppError("Invalid or expired authentication token", 401));
  }
};

module.exports = authMiddleware;
