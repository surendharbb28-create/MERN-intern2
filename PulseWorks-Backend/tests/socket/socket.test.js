const { createServer } = require("node:http");
const jwt = require("jsonwebtoken");
const requestSocket = require("socket.io-client").io;
const app = require("../../app");
const User = require("../../models/User");
const { configureSocket, userRoom } = require("../../services/socketServer");
const { COOKIE_NAME } = require("../../utils/authCookie");

describe("Socket.IO authentication", () => {
  test("accepts an active user's cookie and joins the private user room", async () => {
    const user = await User.create({
      fullName: "Socket User",
      email: "socket.user@example.com",
      password: "Password123!",
      accountStatus: "Active",
    });
    const token = jwt.sign({ id: String(user._id) }, process.env.JWT_SECRET, { expiresIn: "1h" });
    const httpServer = createServer(app);
    const ioServer = configureSocket(httpServer);
    await new Promise((resolve, reject) => {
      httpServer.once("error", reject);
      httpServer.listen(0, "127.0.0.1", resolve);
    });
    const { port } = httpServer.address();
    const socket = requestSocket(`http://127.0.0.1:${port}`, {
      transports: ["websocket"],
      extraHeaders: { Cookie: `${COOKIE_NAME}=${token}` },
    });

    try {
      await new Promise((resolve, reject) => {
        socket.once("connect", resolve);
        socket.once("connect_error", reject);
      });
      expect(socket.connected).toBe(true);
      await expect(ioServer.in(userRoom(user._id)).fetchSockets()).resolves.toHaveLength(1);
    } finally {
      socket.disconnect();
      await new Promise((resolve) => ioServer.close(resolve));
    }
  });
});
