const request = require("supertest");
const app = require("../../app");
const { createUser, authorizationFor } = require("../helpers/testHelpers");

describe("Role-based API access", () => {
  test("admins can access user management APIs", async () => {
    const admin = await createUser({ role: "Admin", email: "roles.admin@example.com" });

    const response = await request(app)
      .get("/api/users")
      .set("Authorization", authorizationFor(admin));

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  test("employees cannot access admin-only user or project creation APIs", async () => {
    const employee = await createUser({ email: "roles.employee@example.com" });
    const authorization = authorizationFor(employee);

    const users = await request(app).get("/api/users").set("Authorization", authorization);
    const project = await request(app)
      .post("/api/projects")
      .set("Authorization", authorization)
      .send({});

    expect(users.status).toBe(403);
    expect(project.status).toBe(403);
  });

  test("managers can read permitted resources and create projects, but cannot administer users or teams", async () => {
    const manager = await createUser({ role: "Manager", email: "roles.manager@example.com" });
    const authorization = authorizationFor(manager);

    const projects = await request(app).get("/api/projects").set("Authorization", authorization);
    const teams = await request(app).get("/api/teams").set("Authorization", authorization);
    const users = await request(app).get("/api/users").set("Authorization", authorization);
    const teamCreation = await request(app)
      .post("/api/teams")
      .set("Authorization", authorization)
      .send({});
    const projectCreation = await request(app)
      .post("/api/projects")
      .set("Authorization", authorization)
      .send({
        name: "Manager Project",
        startDate: "2030-01-01",
        endDate: "2030-02-01",
        projectManager: manager.id,
      });

    expect(projects.status).toBe(200);
    expect(teams.status).toBe(200);
    expect(users.status).toBe(403);
    expect(teamCreation.status).toBe(403);
    expect(projectCreation.status).toBe(201);
  });

  test.each(["Manager", "Employee"])("%s cannot use Admin-only user-management operations", async (role) => {
    const user = await createUser({ role, email: `restricted.${role.toLowerCase()}@example.com` });
    const target = await createUser({ email: `target.${role.toLowerCase()}@example.com` });
    const authorization = authorizationFor(user);
    const responses = await Promise.all([
      request(app).get("/api/users").set("Authorization", authorization),
      request(app).post("/api/users").set("Authorization", authorization).send({
        fullName: "Forbidden User",
        email: `forbidden.${role.toLowerCase()}@example.com`,
        password: "Password123!",
      }),
      request(app).get(`/api/users/${target.id}`).set("Authorization", authorization),
      request(app).put(`/api/users/${target.id}`).set("Authorization", authorization).send({ fullName: "Changed" }),
      request(app).delete(`/api/users/${target.id}`).set("Authorization", authorization),
      request(app).patch(`/api/users/${target.id}/status`).set("Authorization", authorization).send({ accountStatus: "Inactive" }),
      request(app).post(`/api/users/${target.id}/avatar`).set("Authorization", authorization),
    ]);

    expect(responses.map((response) => response.status)).toEqual(Array(7).fill(403));
  });

  test("unauthenticated users cannot access protected APIs", async () => {
    const [users, teams, projects, tasks, currentUser] = await Promise.all([
      request(app).get("/api/users"),
      request(app).get("/api/teams"),
      request(app).get("/api/projects"),
      request(app).get("/api/tasks"),
      request(app).get("/api/auth/me"),
    ]);

    for (const response of [users, teams, projects, tasks, currentUser]) {
      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    }
  });
});
