const express = require("express");
const c = require("../controllers/taskController");
const auth = require("../middleware/authMiddleware");
const validateObjectId = require("../middleware/validateObjectId");
const upload = require("../middleware/upload");
const comments = require("../controllers/taskCommentController");

const router = express.Router();
router.use(auth);
router.route("/").get(c.getTasks).post(upload.single("image"), c.createTask);
router.route("/:id/comments").all(validateObjectId).get(comments.getComments).post(comments.createComment);
router.patch("/:id/status", validateObjectId, c.updateTaskStatus);
router.route("/:id").all(validateObjectId).get(c.getTask).put(upload.single("image"), c.updateTask).delete(c.deleteTask);

module.exports = router;
