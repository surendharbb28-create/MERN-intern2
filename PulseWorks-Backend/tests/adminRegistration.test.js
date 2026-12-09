const test = require("node:test");
const assert = require("node:assert/strict");
const User = require("../models/User");
const AdminBootstrap = require("../models/AdminBootstrap");
const { register } = require("../controllers/authController");

const makeRequest = (role) => ({
  body: { fullName: "Test User", email: "test@example.com", password: "password123", role },
});

test("The first Admin can register and receives an authenticated session", async () => {
  const originalExists = User.exists;
  const originalFindOne = User.findOne;
  const originalCreate = User.create;
  const originalSave = AdminBootstrap.prototype.save;
  const originalSecret = process.env.JWT_SECRET;
  let createdUser;
  try {
    process.env.JWT_SECRET = "test-jwt-secret";
    User.exists = async () => null;
    User.findOne = () => ({ select: async () => null });
    AdminBootstrap.prototype.save = async function () { return this; };
    User.create = async (data) => {
      createdUser = data;
      return {
        _id: "first-admin-id",
        toJSON: () => ({ fullName: data.fullName, role: data.role }),
      };
    };

    const response = {
      statusCode: null,
      body: null,
      status(code) { this.statusCode = code; return this; },
      cookie() {},
      json(body) { this.body = body; return this; },
    };
    await register(makeRequest("Admin"), response);

    assert.equal(createdUser.role, "Admin");
    assert.equal(response.statusCode, 201);
    assert.equal(response.body.data.role, "Admin");
  } finally {
    User.exists = originalExists;
    User.findOne = originalFindOne;
    User.create = originalCreate;
    AdminBootstrap.prototype.save = originalSave;
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  }
});

test("Public registration rejects a second Admin and unsupported roles", async () => {
  const originalExists = User.exists;
  const originalFindOne = User.findOne;
  const originalSave = AdminBootstrap.prototype.save;
  try {
    User.exists = async () => ({ _id: "existing-admin-id" });
    User.findOne = () => ({ select: async () => null });
    AdminBootstrap.prototype.save = async function () { return this; };
    await assert.rejects(register(makeRequest("Admin"), {}), { statusCode: 403 });
    await assert.rejects(register(makeRequest("Manager"), {}), { statusCode: 400 });
  } finally {
    User.exists = originalExists;
    User.findOne = originalFindOne;
    AdminBootstrap.prototype.save = originalSave;
  }
});

test("The existing account owner can promote their account to the initial Admin", async () => {
  const originalExists = User.exists;
  const originalFindOne = User.findOne;
  const originalSave = AdminBootstrap.prototype.save;
  const originalSecret = process.env.JWT_SECRET;
  const existing = {
    _id: "existing-employee-id",
    role: "Employee",
    accountStatus: "Active",
    comparePassword: async (password) => password === "password123",
    toJSON: () => ({ fullName: "Current Employee", role: existing.role }),
    async save() { return this; },
  };
  try {
    process.env.JWT_SECRET = "test-jwt-secret";
    User.exists = async () => null;
    User.findOne = () => ({ select: async () => existing });
    AdminBootstrap.prototype.save = async function () { return this; };

    const response = {
      statusCode: null,
      body: null,
      status(code) { this.statusCode = code; return this; },
      cookie() {},
      json(body) { this.body = body; return this; },
    };
    await register(makeRequest("Admin"), response);

    assert.equal(existing.role, "Admin");
    assert.equal(response.statusCode, 201);
    assert.equal(response.body.data.role, "Admin");
  } finally {
    User.exists = originalExists;
    User.findOne = originalFindOne;
    AdminBootstrap.prototype.save = originalSave;
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  }
});

test("An existing account cannot be promoted without its password", async () => {
  const originalExists = User.exists;
  const originalFindOne = User.findOne;
  const originalSave = AdminBootstrap.prototype.save;
  try {
    User.exists = async () => null;
    User.findOne = () => ({
      select: async () => ({
        role: "Employee",
        accountStatus: "Active",
        comparePassword: async () => false,
      }),
    });
    AdminBootstrap.prototype.save = async function () {
      assert.fail("Invalid credentials must not claim initial Admin setup");
    };

    await assert.rejects(register(makeRequest("Admin"), {}), { statusCode: 401 });
  } finally {
    User.exists = originalExists;
    User.findOne = originalFindOne;
    AdminBootstrap.prototype.save = originalSave;
  }
});

test("Only one concurrent request can claim initial Admin registration", async () => {
  const originalExists = User.exists;
  const originalFindOne = User.findOne;
  const originalCreate = User.create;
  const originalSave = AdminBootstrap.prototype.save;
  try {
    User.exists = async () => null;
    User.findOne = () => ({ select: async () => null });
    AdminBootstrap.prototype.save = async function () {
      const error = new Error("Duplicate bootstrap claim");
      error.code = 11000;
      throw error;
    };
    User.create = async () => assert.fail("User creation must not run after a duplicate claim");

    await assert.rejects(register(makeRequest("Admin"), {}), { statusCode: 403 });
  } finally {
    User.exists = originalExists;
    User.findOne = originalFindOne;
    User.create = originalCreate;
    AdminBootstrap.prototype.save = originalSave;
  }
});
