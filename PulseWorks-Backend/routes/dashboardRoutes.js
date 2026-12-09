const express = require("express");
const auth = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");
const c = require("../controllers/dashboardController");

const router = express.Router();
router.use(auth);
router.get("/admin", role("Admin"), c.adminDashboard);
router.get("/manager", role("Manager"), c.managerDashboard);
router.get("/employee", role("Employee"), c.employeeDashboard);

module.exports = router;
