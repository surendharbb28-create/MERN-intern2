const assert = require("node:assert");
const mongoose = require("mongoose");
const Task = require("../models/Task");
const User = require("../models/User");
const { hashPassword, verifyPassword } = require("../utils/password");
const { clean } = require("../middleware/sanitize");

test("Task: valid document passes and gets defaults", async () => {
  const t = new Task({
    title: "Write report",
    description: "Q4",
    assignedTo: "Maya",
    createdBy: new mongoose.Types.ObjectId(),
    dueDate: "2030-01-01",
  });
  await t.validate();
  assert.strictEqual(t.status, "Pending");
  assert.strictEqual(t.priority, "Medium");
});

test("Task: missing fields and bad enums fail validation", async () => {
  const t = new Task({ title: "ab", priority: "Urgent", status: "Done" });
  await assert.rejects(t.validate(), (err) => {
    for (const f of ["title", "description", "createdBy", "dueDate", "priority", "status"]) assert.ok(err.errors[f], `expected error on ${f}`);
    return true;
  });
});

test("User: invalid email / short name fail validation", async () => {
  const u = new User({ fullName: "A", email: "not-an-email", password: "secret1" });
  await assert.rejects(u.validate(), (err) => Boolean(err.errors.email && err.errors.fullName));
});

test("User: toJSON never exposes password", () => {
  const u = new User({ fullName: "Test User", email: "T@Example.com", password: "secret1" });
  const json = u.toJSON();
  assert.strictEqual(json.password, undefined);
  assert.strictEqual(json.email, "t@example.com");
  assert.strictEqual(json.role, "Employee");
});

test("password hashing: hash differs from plain text, salted, verifiable", async () => {
  const a = await hashPassword("secret1");
  const b = await hashPassword("secret1");
  assert.notStrictEqual(a, "secret1");
  assert.notStrictEqual(a, b);
  assert.ok(await verifyPassword("secret1", a));
  assert.ok(!(await verifyPassword("wrong", a)));
});

test("pre-save hook hashes the password (no DB needed: hook invoked directly)", async () => {
  const u = new User({ fullName: "Test User", email: "t@example.com", password: "secret1" });
  await u.validate();
  const hook = User.schema.s.hooks._pres.get("save").find((h) => h.fn.toString().includes("hashPassword")).fn;
  await hook.call(u);
  assert.match(u.password, /^\$2[aby]\$.{56}$/);
  assert.ok(await u.comparePassword("secret1"));
});

test("sanitize removes $operators and dotted keys recursively", () => {
  const body = { email: { $gt: "" }, name: "x", nested: { "a.b": 1, ok: 2, $where: "1" } };
  clean(body);
  assert.deepStrictEqual(body, { email: {}, name: "x", nested: { ok: 2 } });
});
