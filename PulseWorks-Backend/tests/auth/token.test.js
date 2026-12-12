const jwt = require("jsonwebtoken");
const request = require("supertest");
const app = require("../../app");
const User = require("../../models/User");
const { COOKIE_NAME } = require("../../utils/authCookie");

describe("Authentication token and credential handling", () => {
  test("registration stores a hashed password and returns no password", async () => {
    const response = await request(app).post("/api/auth/register").send({
      fullName: "Password Check",
      email: "password.check@example.com",
      password: "Password123!",
    });

    expect(response.status).toBe(202);
    expect(response.body.data.password).toBeUndefined();
    const user = await User.findOne({ email: "password.check@example.com" }).select("+password");
    expect(user.password).not.toBe("Password123!");
    await expect(user.comparePassword("Password123!")).resolves.toBe(true);
  });

  test("login returns a cookie containing a valid signed JWT", async () => {
    const user = await User.create({
      fullName: "JWT User",
      email: "jwt.user@example.com",
      password: "Password123!",
      accountStatus: "Active",
    });

    const response = await request(app).post("/api/auth/login").send({
      email: user.email,
      password: "Password123!",
    });

    expect(response.status).toBe(200);
    const cookie = response.headers["set-cookie"].find((value) => value.startsWith(`${COOKIE_NAME}=`));
    expect(cookie).toBeDefined();
    const token = decodeURIComponent(cookie.split(";", 1)[0].slice(COOKIE_NAME.length + 1));
    expect(jwt.verify(token, process.env.JWT_SECRET)).toMatchObject({ id: String(user._id) });
  });
});
