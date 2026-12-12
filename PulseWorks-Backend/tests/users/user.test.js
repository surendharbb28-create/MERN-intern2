const mongoose = require("mongoose");
const request = require("supertest");
const app = require("../../app");
const User = require("../../models/User");
const { createUser, authorizationFor } = require("../helpers/testHelpers");

describe("Admin user management API", () => {
  let admin;

  beforeEach(async () => {
    admin = await createUser({ fullName: "Workspace Admin", email: "admin@example.com", role: "Admin" });
  });

  const adminRequest = (method, path) =>
    request(app)[method](path).set("Authorization", authorizationFor(admin));

  test("creates a user", async () => {
    const response = await adminRequest("post", "/api/users").send({
      fullName: "Created Manager",
      email: "created.manager@example.com",
      password: "Password123!",
      role: "Manager",
    });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      success: true,
      data: { fullName: "Created Manager", email: "created.manager@example.com", role: "Manager", accountStatus: "Active" },
    });
    expect(response.body.data.password).toBeUndefined();
  });

  test("lists users, retrieves an individual user, and updates details", async () => {
    const employee = await createUser({ email: "employee@example.com" });

    const list = await adminRequest("get", "/api/users");
    expect(list.status).toBe(200);
    expect(list.body.data.map((user) => user.email)).toEqual(expect.arrayContaining([admin.email, employee.email]));

    const detail = await adminRequest("get", `/api/users/${employee.id}`);
    expect(detail.status).toBe(200);
    expect(detail.body.data.email).toBe(employee.email);

    const updated = await adminRequest("put", `/api/users/${employee.id}`).send({ fullName: "Updated Employee", phone: "555-0101" });
    expect(updated.status).toBe(200);
    expect(updated.body.data).toMatchObject({ fullName: "Updated Employee", phone: "555-0101" });
  });

  test("deletes a user", async () => {
    const employee = await createUser({ email: "delete@example.com" });

    const deleted = await adminRequest("delete", `/api/users/${employee.id}`);

    expect(deleted.status).toBe(200);
    expect(deleted.body).toMatchObject({ success: true, message: "User deleted safely" });
    expect(await User.findById(employee.id)).toBeNull();
  });

  test("searches, filters by role, and paginates results", async () => {
    await createUser({ fullName: "Search Candidate", email: "search.candidate@example.com", role: "Manager" });
    await createUser({ fullName: "Another Manager", email: "another.manager@example.com", role: "Manager" });
    await createUser({ fullName: "Search Employee", email: "search.employee@example.com" });

    const searched = await adminRequest("get", "/api/users").query({ search: "Search Candidate" });
    expect(searched.status).toBe(200);
    expect(searched.body.data).toHaveLength(1);
    expect(searched.body.data[0].fullName).toBe("Search Candidate");

    const filtered = await adminRequest("get", "/api/users").query({ role: "Manager" });
    expect(filtered.status).toBe(200);
    expect(filtered.body.data).toHaveLength(2);
    expect(filtered.body.data.every((user) => user.role === "Manager")).toBe(true);

    const page = await adminRequest("get", "/api/users").query({ limit: 2, page: 2 });
    expect(page.status).toBe(200);
    expect(page.body).toMatchObject({ page: 2, pages: 2, total: 4, count: 2 });
    expect(page.body.data).toHaveLength(2);
  });

  test("activates and deactivates user accounts", async () => {
    const pending = await createUser({ email: "pending@example.com", accountStatus: "Pending" });
    const active = await createUser({ email: "active@example.com" });

    const activated = await adminRequest("patch", `/api/users/${pending.id}/status`).send({ accountStatus: "Active" });
    const deactivated = await adminRequest("patch", `/api/users/${active.id}/status`).send({ accountStatus: "Inactive" });

    expect(activated.status).toBe(200);
    expect(activated.body.data.accountStatus).toBe("Active");
    expect(deactivated.status).toBe(200);
    expect(deactivated.body.data.accountStatus).toBe("Inactive");
  });

  test("rejects missing fields, invalid user data, and duplicate emails", async () => {
    const missing = await adminRequest("post", "/api/users").send({ email: "missing@example.com" });
    const invalid = await adminRequest("post", "/api/users").send({
      fullName: "Invalid User",
      email: "not-an-email",
      password: "short",
    });
    const duplicate = await adminRequest("post", "/api/users").send({
      fullName: "Duplicate Admin",
      email: admin.email,
      password: "Password123!",
    });

    expect(missing.status).toBe(400);
    expect(missing.body.message).toMatch(/required/i);
    expect(invalid.status).toBe(400);
    expect(invalid.body).toMatchObject({ success: false, message: "Validation failed" });
    expect(invalid.body.errors).toEqual(expect.any(Array));
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.message).toMatch(/already exists/i);
  });

  test("returns clear responses for invalid and nonexistent user IDs", async () => {
    const invalid = await adminRequest("get", "/api/users/not-an-object-id");
    const missing = await adminRequest("get", `/api/users/${new mongoose.Types.ObjectId()}`);

    expect(invalid.status).toBe(400);
    expect(missing.status).toBe(404);
    expect(missing.body.message).toBe("User not found");
  });

  test("rejects unauthenticated access to admin user APIs", async () => {
    const response = await request(app).get("/api/users");
    expect(response.status).toBe(401);
  });
});
