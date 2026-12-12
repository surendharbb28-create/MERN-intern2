const request = require("supertest");
const app = require("../../app");
const User = require("../../models/User");
const { COOKIE_NAME } = require("../../utils/authCookie");
const { createUser, authorizationFor } = require("../helpers/testHelpers");

describe("Authentication API", () => {
  test("registers a valid employee for pending approval", async () => {
    const response = await request(app).post("/api/auth/register").send({
      fullName: "New Employee",
      email: "new.employee@example.com",
      password: "Password123!",
    });

    expect(response.status).toBe(202);
    expect(response.body).toMatchObject({
      success: true,
      pendingApproval: true,
      message: expect.stringMatching(/awaiting Admin approval/i),
      data: { fullName: "New Employee", email: "new.employee@example.com", role: "Employee", accountStatus: "Pending" },
    });
    expect(response.body.data.password).toBeUndefined();
    expect(response.headers["set-cookie"]).toBeUndefined();
  });

  test("registers the first administrator and sets an authentication cookie", async () => {
    const response = await request(app).post("/api/auth/register").send({
      fullName: "Initial Admin",
      email: "initial.admin@example.com",
      password: "Password123!",
      role: "Admin",
    });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      success: true,
      message: "User registered successfully",
      data: { email: "initial.admin@example.com", role: "Admin", accountStatus: "Active" },
    });
    expect(response.headers["set-cookie"][0]).toContain(`${COOKIE_NAME}=`);
  });

  test.each([
    ["missing fields", { email: "missing@example.com", password: "Password123!" }, "Name, email and password are required"],
    ["invalid email", { fullName: "Bad Email", email: "not-an-email", password: "Password123!" }, "Validation failed"],
    ["invalid password", { fullName: "Short Password", email: "short@example.com", password: "short" }, "Validation failed"],
  ])("rejects registration with %s", async (_caseName, body, expectedMessage) => {
    const response = await request(app).post("/api/auth/register").send(body);

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ success: false, message: expectedMessage });
    if (expectedMessage === "Validation failed") expect(response.body.errors).toEqual(expect.any(Array));
  });

  test("rejects registration using an existing email", async () => {
    await createUser({ email: "duplicate@example.com" });

    const response = await request(app).post("/api/auth/register").send({
      fullName: "Duplicate User",
      email: "duplicate@example.com",
      password: "Password123!",
    });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      success: false,
      message: "An account with this email already exists",
    });
  });

  test("logs in an active user and returns a safe user object", async () => {
    await createUser({ email: "login@example.com" });

    const response = await request(app).post("/api/auth/login").send({
      email: "LOGIN@example.com",
      password: "Password123!",
    });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      message: "Login successful",
      data: { email: "login@example.com", role: "Employee", accountStatus: "Active" },
    });
    expect(response.body.data.password).toBeUndefined();
    expect(response.headers["set-cookie"][0]).toContain(`${COOKIE_NAME}=`);
  });

  test.each([
    ["incorrect password", "known@example.com", "WrongPassword123!", 401, "Invalid email or password"],
    ["nonexistent email", "missing@example.com", "Password123!", 401, "Invalid email or password"],
    ["missing credentials", "", "", 400, "Email and password are required"],
  ])("rejects login with %s", async (_caseName, email, password, status, message) => {
    if (email === "known@example.com") await createUser({ email });

    const response = await request(app).post("/api/auth/login").send({ email, password });

    expect(response.status).toBe(status);
    expect(response.body).toMatchObject({ success: false, message });
  });

  test("logs out and clears the session cookie", async () => {
    const response = await request(app).post("/api/auth/logout");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ success: true, message: "Logged out successfully" });
    expect(response.headers["set-cookie"][0]).toContain(`${COOKIE_NAME}=;`);
  });

  test("allows a valid JWT to access the protected current-user route", async () => {
    const user = await createUser();

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", authorizationFor(user));

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      data: { email: user.email, role: "Employee", accountStatus: "Active" },
    });
  });

  test.each([
    ["without a token", undefined],
    ["with an invalid token", "Bearer invalid.token.value"],
  ])("rejects protected access %s", async (_caseName, authorization) => {
    let call = request(app).get("/api/auth/me");
    if (authorization) call = call.set("Authorization", authorization);
    const response = await call;

    expect(response.status).toBe(401);
    expect(response.body).toMatchObject({ success: false });
  });

  test("rejects an expired JWT", async () => {
    const user = await createUser();
    const expiredToken = require("jsonwebtoken").sign(
      { id: String(user._id) },
      process.env.JWT_SECRET,
      { expiresIn: "-1s" }
    );

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${expiredToken}`);

    expect(response.status).toBe(401);
    expect(response.body.message).toMatch(/invalid or expired/i);
  });
});
