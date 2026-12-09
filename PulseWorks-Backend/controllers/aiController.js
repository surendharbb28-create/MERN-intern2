const AppError = require("../utils/AppError");
const { summarizeTask } = require("../services/aiService");

const MAX_DESCRIPTION_LENGTH = 4000;

const summarize = async (req, res) => {
  const { description } = req.body || {};
  if (typeof description !== "string") {
    throw new AppError("Description must be a string.", 400);
  }

  const trimmedDescription = description.trim();
  if (!trimmedDescription) {
    throw new AppError("Description is required.", 400);
  }
  if (trimmedDescription.length > MAX_DESCRIPTION_LENGTH) {
    throw new AppError(`Description must be ${MAX_DESCRIPTION_LENGTH} characters or fewer.`, 400);
  }

  const summary = await summarizeTask(trimmedDescription);
  res.json({ success: true, summary });
};

module.exports = { summarize };