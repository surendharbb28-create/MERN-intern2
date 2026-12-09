const express = require("express");
const c = require("../controllers/teamController");
const auth = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");
const validateObjectId = require("../middleware/validateObjectId");

const router = express.Router();
router.use(auth);
router.get("/", c.getTeams);
router.post("/", role("Admin"), c.createTeam);
router.get("/:id", validateObjectId, c.getTeam);
router.put("/:id", validateObjectId, role("Admin"), c.updateTeam);
router.delete("/:id", validateObjectId, role("Admin"), c.deleteTeam);
router.post("/:id/members", validateObjectId, role("Admin"), c.addMember);
router.delete("/:id/members/:userId", validateObjectId, validateObjectId.forParam("userId"), role("Admin"), c.removeMember);

module.exports = router;
