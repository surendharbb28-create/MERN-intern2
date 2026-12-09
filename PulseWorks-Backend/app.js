const express = require("express");
const helmetConfig = require("./config/helmetConfig");
const corsConfig = require("./config/corsConfig");
const sanitize = require("./middleware/sanitize");
const requireDb = require("./middleware/requireDb");
const { notFound, errorHandler } = require("./middleware/errorHandler");

const app = express();

app.disable("x-powered-by");
app.use(helmetConfig);
app.use(corsConfig); // CORS is applied before any route
app.use(express.json({ limit: "10kb" }));
app.use(sanitize);

app.get("/api/health", (req, res) => res.json({ success: true, status: "ok", time: new Date().toISOString() }));
app.use("/api/employees", require("./routes/employeeRoutes"));
app.use("/api/tasks", requireDb, require("./routes/taskRoutes"));
app.use("/api/users", requireDb, require("./routes/userRoutes"));
app.use("/api/teams", requireDb, require("./routes/teamRoutes"));
app.use("/api/projects", requireDb, require("./routes/projectRoutes"));
app.use("/api/dashboard", requireDb, require("./routes/dashboardRoutes"));
app.use("/api/auth", requireDb, require("./routes/authRoutes"));
app.use("/api/ai", require("./routes/aiRoutes"));
app.use("/api", require("./routes/activityRoutes"));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
