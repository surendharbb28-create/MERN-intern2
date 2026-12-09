const test = require("node:test");
const assert = require("node:assert/strict");
const { isValidAdminRegistrationCode } = require("../controllers/authController");

test("Admin registration code requires a configured exact match", () => {
  const previous = process.env.ADMIN_REGISTRATION_CODE;
  try {
    delete process.env.ADMIN_REGISTRATION_CODE;
    assert.equal(isValidAdminRegistrationCode("anything"), false);
    process.env.ADMIN_REGISTRATION_CODE = "private-test-admin-code";
    assert.equal(isValidAdminRegistrationCode("private-test-admin-code"), true);
    assert.equal(isValidAdminRegistrationCode("private-test-admin-codf"), false);
    assert.equal(isValidAdminRegistrationCode(""), false);
    assert.equal(isValidAdminRegistrationCode(undefined), false);
  } finally {
    if (previous === undefined) delete process.env.ADMIN_REGISTRATION_CODE;
    else process.env.ADMIN_REGISTRATION_CODE = previous;
  }
});
