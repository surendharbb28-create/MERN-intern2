const express = require("express");
const c = require("../controllers/userController");
const auth = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");
const validateObjectId = require("../middleware/validateObjectId");
const upload = require("../middleware/upload");

const router = express.Router();
router.use(auth);
router.get("/", role("Admin"), c.getUsers);
router.post("/", role("Admin"), c.createUser);
router.post("/:id/avatar", role("Admin"), validateObjectId, upload.single("avatar"), c.uploadAvatar);
router.patch("/:id/status", role("Admin"), validateObjectId, c.setUserStatus);
router.route("/:id").all(validateObjectId).get(role("Admin"), c.getUser).put(role("Admin"), c.updateUser).delete(role("Admin"), c.deleteUser);

module.exports = router;
