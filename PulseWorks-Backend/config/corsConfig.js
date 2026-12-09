const cors = require("cors");

// Only origins listed in FRONTEND_URL (comma separated) are allowed. No wildcard.
const getAllowedOrigins = () =>
  (process.env.FRONTEND_URL || "http://localhost:5173")
    .split(",")
    .map((o) => o.trim().replace(/\/$/, ""))
    .filter(Boolean);

const corsOptions = {
  origin(origin, callback) {
    // Requests without an Origin header (curl, Postman, server-to-server) are not browser CORS requests.
    if (!origin) return callback(null, true);
    if (getAllowedOrigins().includes(origin)) return callback(null, true);
    const err = new Error(`Origin ${origin} is not allowed by CORS`);
    err.statusCode = 403;
    return callback(err);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"],
  optionsSuccessStatus: 204,
  maxAge: 600,
};

module.exports = cors(corsOptions);
module.exports.getAllowedOrigins = getAllowedOrigins;
