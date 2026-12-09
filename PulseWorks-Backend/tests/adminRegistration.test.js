const test = require("node:test");
const assert = require("node:assert/strict");
const { register } = require("../controllers/authController");

test("Public registration rejects privileged roles before database access", async () => {
  const request = (role) => register({
    body: { fullName: "Test User", email: "test@example.com", password: "password123", role },
  }, {});

  await assert.rejects(request("Admin"), { statusCode: 403 });
  await assert.rejects(request("Manager"), { statusCode: 403 });
});
