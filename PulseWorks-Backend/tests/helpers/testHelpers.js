const jwt = require("jsonwebtoken");
const User = require("../../models/User");

const createUser = async ({
  fullName = "Test User",
  email = "test@example.com",
  password = "Password123!",
  role = "Employee",
  accountStatus = "Active",
} = {}) => User.create({ fullName, email, password, role, accountStatus });

const tokenFor = (user, options = {}) =>
  jwt.sign({ id: String(user._id) }, process.env.JWT_SECRET, { expiresIn: "1h", ...options });

const authorizationFor = (user, options) => `Bearer ${tokenFor(user, options)}`;

module.exports = { createUser, tokenFor, authorizationFor };
