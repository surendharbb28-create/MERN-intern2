const AppError = require("../utils/AppError");
const { GEMINI_MODEL, getGeminiClient } = require("../config/gemini");

const mapProviderError = (error) => {
  if (error instanceof AppError) return error;

  const status = Number(error.status || error.statusCode);
  const detail = String(error.message || "").toLowerCase();
  if ([401, 403].includes(status) || /api.?key|credential|unauthori[sz]ed|permission denied/.test(detail)) {
    return new AppError("Gemini rejected the configured credentials. Check GEMINI_API_KEY.", 502);
  }
  if (status === 429 || /quota|resource exhausted/.test(detail)) {
    return new AppError("Gemini quota exceeded. Please try again later.", 429);
  }

  const networkCode = error.code || error.cause?.code;
  if (
    status >= 500 ||
    ["ECONNRESET", "ETIMEDOUT", "ENOTFOUND", "ECONNREFUSED", "UND_ERR_CONNECT_TIMEOUT"].includes(networkCode) ||
    /fetch failed|network error|socket|connection reset|connection refused|timed out/.test(detail)
  ) {
    return new AppError("Gemini is temporarily unavailable. Please try again later.", 503);
  }

  return new AppError("Gemini could not generate a summary. Please try again.", 502);
};

const summarizeTask = async (description) => {
  const client = getGeminiClient();

  try {
    const response = await client.models.generateContent({
      model: GEMINI_MODEL,
      contents: `Summarize this task description in one concise, clear sentence. Preserve its key action and intent. Return only the summary.\n\nTask description:\n${description}`,
    });
    const summary = response.text?.trim();
    if (!summary) throw new AppError("Gemini did not return a summary. Please try again.", 502);
    return summary;
  } catch (error) {
    throw mapProviderError(error);
  }
};

module.exports = { mapProviderError, summarizeTask };