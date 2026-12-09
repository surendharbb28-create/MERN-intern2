const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const aiRateLimiter = require("../middleware/aiRateLimiter");
const { summarize } = require("../controllers/aiController");

const router = express.Router();

router.post("/summarize", authMiddleware, aiRateLimiter, summarize);

module.exports = router;