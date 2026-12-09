const express = require("express");
const c = require("../controllers/projectController");
const auth = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");
const validateObjectId = require("../middleware/validateObjectId");

const router = express.Router();
router.use(auth);
router.get("/", c.getProjects);
router.post("/", role("Admin", "Manager"), c.createProject);
router.get("/:id", validateObjectId, c.getProject);
router.put("/:id", validateObjectId, role("Admin", "Manager"), c.updateProject);
router.delete("/:id", validateObjectId, role("Admin", "Manager"), c.deleteProject);

module.exports = router;
