const test = require("node:test");
const assert = require("node:assert/strict");
const User = require("../models/User");
const AdminBootstrap = require("../models/AdminBootstrap");
const notificationService = require("../services/notificationService");
let latestAdminNotification;
notificationService.sendAdminNotification = async (...args) => {
  latestAdminNotification = args;
};
const { login, register } = require("../controllers/authController");
const { setUserStatus } = require("../controllers/userController");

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

test("Employee signup is pending approval and does not create an authenticated session", async () => {
  const originalFindOne = User.findOne;
  const originalCreate = User.create;
  try {
    User.findOne = () => ({ select: async () => null });
    User.create = async (data) => ({
      _id: "pending-employee-id",
      ...data,
      toJSON() { return { _id: this._id, fullName: this.fullName, role: this.role, accountStatus: this.accountStatus }; },
    });
    const response = {
      statusCode: null,
      body: null,
      status(code) { this.statusCode = code; return this; },
      cookie() { assert.fail("Pending employees must not receive an auth cookie"); },
      json(body) { this.body = body; return this; },
    };

    await register(makeRequest("Employee"), response);

    assert.equal(response.statusCode, 202);
    assert.equal(response.body.pendingApproval, true);
    assert.equal(response.body.data.accountStatus, "Pending");
    assert.equal(latestAdminNotification[0].type, "user.pending_approval");
    assert.equal(String(latestAdminNotification[0].targetUser), "pending-employee-id");
    assert.deepEqual(latestAdminNotification[1], ["pending-employee-id"]);
  } finally {
    User.findOne = originalFindOne;
    User.create = originalCreate;
  }
});

test("Pending employees cannot log in before Admin approval", async () => {
  const originalFindOne = User.findOne;
  try {
    User.findOne = () => ({
      select: async () => ({
        accountStatus: "Pending",
        comparePassword: async () => true,
      }),
    });
    await assert.rejects(login({
      body: { email: "pending@example.com", password: "password123" },
    }, {
      cookie() { assert.fail("Pending employees must not receive an auth cookie"); },
    }), { statusCode: 403, message: "Your account is awaiting Admin approval." });
  } finally {
    User.findOne = originalFindOne;
  }
});

test("Admin approval and denial notify both the Admin and employee", async () => {
  const originalFindById = User.findById;
  const originalFindOneAndUpdate = User.findOneAndUpdate;
  try {
    for (const [accountStatus, expectedType] of [["Active", "user.approved"], ["Inactive", "user.denied"]]) {
      const previous = { _id: "pending-employee-id", fullName: "Pending User", accountStatus: "Pending" };
      const updated = { ...previous, accountStatus };
      User.findById = async () => previous;
      User.findOneAndUpdate = async (filter) => {
        assert.equal(filter.accountStatus, "Pending");
        return updated;
      };
      const response = { json(body) { this.body = body; return this; } };

      await setUserStatus({
        params: { id: previous._id },
        body: { accountStatus, expectedStatus: "Pending" },
        userId: "admin-id",
        user: { fullName: "Workspace Admin" },
      }, response);

      assert.equal(latestAdminNotification[0].type, expectedType);
      assert.deepEqual(latestAdminNotification[1], [previous._id]);
      assert.equal(latestAdminNotification[0].includePerformer, true);
    }
  } finally {
    User.findById = originalFindById;
    User.findOneAndUpdate = originalFindOneAndUpdate;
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
