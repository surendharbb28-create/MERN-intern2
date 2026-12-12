const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const aiRateLimiter = require("../middleware/aiRateLimiter");
const { mapProviderError } = require("../services/aiService");
const app = require("../app");

let server;
let baseUrl;
let token;

beforeAll(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api/ai/summarize`;
});

beforeEach(async () => {
  const user = await User.create({
    fullName: "AI Test User",
    email: "ai-test@example.com",
    password: "Password123!",
    role: "Employee",
    accountStatus: "Active",
  });
  token = jwt.sign({ id: String(user._id) }, process.env.JWT_SECRET, { expiresIn: "1h" });
});

afterEach(() => {
  aiRateLimiter.resetKey("::ffff:127.0.0.1");
  aiRateLimiter.resetKey("127.0.0.1");
});

afterAll(async () => {
  if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

const post = (body, authorization = `Bearer ${token}`) => fetch(baseUrl, {
  method: "POST",
  headers: { "Content-Type": "application/json", ...(authorization ? { Authorization: authorization } : {}) },
  body: JSON.stringify(body),
});

test("Gemini provider failures map to safe client errors", () => {
  const invalidCredentials = mapProviderError(Object.assign(new Error("API key rejected: do not expose this detail"), { status: 400 }));
  assert.equal(invalidCredentials.statusCode, 502);
  assert.match(invalidCredentials.message, /configured credentials/);
  assert.doesNotMatch(invalidCredentials.message, /do not expose this detail/);

  const quota = mapProviderError(Object.assign(new Error("RESOURCE_EXHAUSTED"), { status: 429 }));
  assert.equal(quota.statusCode, 429);
  assert.match(quota.message, /quota exceeded/);

  const unavailable = mapProviderError(Object.assign(new Error("provider error"), { status: 503 }));
  assert.equal(unavailable.statusCode, 503);
  assert.match(unavailable.message, /temporarily unavailable/);

  const networkFailure = mapProviderError(Object.assign(new Error("fetch failed"), { cause: { code: "ECONNRESET" } }));
  assert.equal(networkFailure.statusCode, 503);
});

test("AI summary rejects missing and invalid JWTs", async () => {
  assert.equal((await post({ description: "A task" }, null)).status, 401);
  assert.equal((await post({ description: "A task" }, "Bearer invalid.token.value")).status, 401);

  const user = await User.findOne({ email: "ai-test@example.com" });
  const expiredToken = jwt.sign({ id: String(user._id) }, process.env.JWT_SECRET, { expiresIn: "-1s" });
  assert.equal((await post({ description: "A task" }, `Bearer ${expiredToken}`)).status, 401);
});

test("AI summary validates description without calling Gemini", async () => {
  const empty = await post({ description: "  " });
  assert.equal(empty.status, 400);
  assert.equal((await empty.json()).message, "Description is required.");

  const wrongType = await post({ description: { text: "not a string" } });
  assert.equal(wrongType.status, 400);
  assert.equal((await post({ description: "x".repeat(4001) })).status, 400);
});

test("AI summary reports missing backend Gemini configuration safely", async () => {
  const previousKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    const response = await post({ description: "Implement JWT authentication." });
    assert.equal(response.status, 503);
    const body = await response.json();
    assert.equal(body.success, false);
    assert.match(body.message, /not configured/);
  } finally {
    if (previousKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previousKey;
  }
});

test("AI summary rate limit returns 429 with a clear message", async () => {
  let response;
  for (let attempt = 0; attempt < 12; attempt += 1) {
    response = await post({ description: "" });
    if (response.status === 429) break;
  }

  assert.equal(response.status, 429);
  assert.match((await response.json()).message, /Too many AI summary requests/);
});
