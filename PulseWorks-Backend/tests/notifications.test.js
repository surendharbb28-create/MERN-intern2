const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const Activity = require("../models/Activity");
const TaskComment = require("../models/TaskComment");
const { COOKIE_NAME, getCookieToken, getCookieOptions } = require("../utils/authCookie");

const objectId = () => new mongoose.Types.ObjectId();

test("Activity requires actor, type, message and recipients and defaults to unread", async () => {
  const activity = new Activity({
    type: "task.updated",
    message: "Task updated",
    performedBy: objectId(),
    recipients: [objectId()],
  });
  await activity.validate();
  assert.equal(activity.isRead, false);
  assert.equal(activity.readBy.length, 0);
  assert.ok(Activity.schema.indexes().some(([index]) => index.recipients === 1 && index.createdAt === -1));
});

test("Task comments validate and are timestamped", async () => {
  const comment = new TaskComment({ task: objectId(), performedBy: objectId(), message: "Looks good" });
  await comment.validate();
  assert.equal(comment.message, "Looks good");
  assert.ok(TaskComment.schema.path("createdAt"));
});

test("Cookie auth extracts only the HttpOnly application cookie safely", () => {
  assert.equal(getCookieToken(`other=x; ${COOKIE_NAME}=signed.token%2Bvalue`), "signed.token+value");
  assert.equal(getCookieToken("unrelated=value"), null);
  assert.equal(getCookieToken(`${COOKIE_NAME}=%E0%A4%A`), null);
  assert.equal(getCookieOptions().httpOnly, true);
});
