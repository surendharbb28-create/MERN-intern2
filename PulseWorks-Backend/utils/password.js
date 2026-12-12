const bcrypt = require("bcryptjs");

const SALT_ROUNDS = 10;

const hashPassword = (plain) => bcrypt.hash(plain, SALT_ROUNDS);

const verifyPassword = (plain, stored) => bcrypt.compare(plain, stored || "");

module.exports = { hashPassword, verifyPassword, SALT_ROUNDS };

