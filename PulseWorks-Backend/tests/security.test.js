// Requires the real helmet and cors packages (npm install). Verifies headers and CORS rules.
const test = require("node:test");
const assert = require("node:assert");
process.env.FRONTEND_URL = "http://localhost:5173";
const app = require("../app");

let server, base;
test.before(async () => { await new Promise((r) => { server = app.listen(0, r); }); base = `http://localhost:${server.address().port}/api`; });
test.after(() => server.close());

test("Helmet security headers are present", async () => {
  const res = await fetch(base + "/health");
  assert.strictEqual(res.headers.get("x-content-type-options"), "nosniff");
  assert.ok(res.headers.get("content-security-policy"));
  assert.ok(res.headers.get("strict-transport-security"));
  assert.strictEqual(res.headers.get("x-powered-by"), null);
});

test("CORS: allowed origin is echoed back", async () => {
  const res = await fetch(base + "/health", { headers: { Origin: "http://localhost:5173" } });
  assert.strictEqual(res.headers.get("access-control-allow-origin"), "http://localhost:5173");
});

test("CORS: unauthorized origin is rejected with 403", async () => {
  const res = await fetch(base + "/health", { headers: { Origin: "http://evil.example" } });
  assert.strictEqual(res.status, 403);
  assert.strictEqual(res.headers.get("access-control-allow-origin"), null);
});

test("CORS preflight allows API methods including PATCH", async () => {
  const res = await fetch(base + "/employees", { method: "OPTIONS", headers: { Origin: "http://localhost:5173", "Access-Control-Request-Method": "PUT" } });
  assert.strictEqual(res.status, 204);
  const methods = res.headers.get("access-control-allow-methods");
  assert.ok(methods.includes("DELETE") && methods.includes("PATCH"));
});
