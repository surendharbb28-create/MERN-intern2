require("dotenv").config();
const app = require("./app");
const connectDB = require("./config/db");
const { createServer } = require("node:http");
const { configureSocket } = require("./services/socketServer");

const PORT = process.env.PORT || 5000;
const httpServer = createServer(app);
configureSocket(httpServer);

const start = async () => {
  // The in-memory employee API works without a database, so a DB failure is reported but does not stop the server.
  try {
    await connectDB();
  } catch (err) {
    console.error("MongoDB connection failed:", err.message);
    console.error("Task/User/Auth endpoints will return errors until MONGODB_URI is valid and your IP is allowed in Atlas.");
  }
  httpServer.listen(PORT, () => console.log(`PulseWorks API running on http://localhost:${PORT}`));
};

start();
