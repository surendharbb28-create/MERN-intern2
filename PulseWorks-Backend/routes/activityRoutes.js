const express = require("express");
const controller = require("../controllers/activityController");
const auth = require("../middleware/authMiddleware");
const validateObjectId = require("../middleware/validateObjectId");
const requireDb = require("../middleware/requireDb");

const router = express.Router();
router.get("/activities", auth, requireDb, controller.getActivities);
router.get("/notifications", auth, requireDb, controller.getNotifications);
router.patch("/notifications/read-all", auth, requireDb, controller.markAllRead);
router.patch("/notifications/:id/read", auth, requireDb, validateObjectId, controller.markRead);
router.delete("/notifications/:id", auth, requireDb, validateObjectId, controller.deleteNotification);

module.exports = router;
