// Exercises the in-memory employee API over real HTTP. Does not need MongoDB.
const test = require("node:test");
const assert = require("node:assert");
const app = require("../app");

let server, base;
test.before(async () => {
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://localhost:${server.address().port}/api`;
});
test.after(() => server.close());

const call = (path, method = "GET", body) =>
  fetch(base + path, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });

test("GET /employees lists employees", async () => {
  const res = await call("/employees");
  assert.strictEqual(res.status, 200);
  const json = await res.json();
  assert.ok(Array.isArray(json.data) && json.data.length >= 2);
});

test("POST -> GET -> PUT -> DELETE lifecycle", async () => {
  let res = await call("/employees", "POST", { name: "Test Person", email: "Test@Example.com", department: "QA", isAdmin: true });
  assert.strictEqual(res.status, 201);
  const created = (await res.json()).data;
  assert.strictEqual(created.email, "test@example.com");
  assert.strictEqual(created.isAdmin, undefined, "non-whitelisted fields are dropped");

  res = await call(`/employees/${created.id}`);
  assert.strictEqual(res.status, 200);

  res = await call(`/employees/${created.id}`, "PUT", { position: "Tester" });
  assert.strictEqual((await res.json()).data.position, "Tester");

  res = await call(`/employees/${created.id}`, "DELETE");
  assert.strictEqual(res.status, 200);
  res = await call(`/employees/${created.id}`);
  assert.strictEqual(res.status, 404);
});

test("invalid employee id -> 400, unknown id -> 404", async () => {
  assert.strictEqual((await call("/employees/abc")).status, 400);
  assert.strictEqual((await call("/employees/99999")).status, 404);
  assert.strictEqual((await call("/employees/99999", "DELETE")).status, 404);
});

test("invalid request data -> 400 with field errors", async () => {
  let res = await call("/employees", "POST", { name: "", email: "bad" });
  assert.strictEqual(res.status, 400);
  assert.ok((await res.json()).errors.length >= 1);
  res = await call("/employees", "POST", { name: ["x"], email: "a@b.co" });
  assert.strictEqual(res.status, 400);
  res = await call("/employees/1", "PUT", {});
  assert.strictEqual(res.status, 400);
});

test("malformed JSON -> 400, unknown route -> 404", async () => {
  let res = await fetch(base + "/employees", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{bad" });
  assert.strictEqual(res.status, 400);
  res = await call("/nope");
  assert.strictEqual(res.status, 404);
});

test("DB-backed routes return 503 when MongoDB is not connected", async () => {
  for (const p of ["/tasks", "/users"]) assert.strictEqual((await call(p)).status, 503);
});
