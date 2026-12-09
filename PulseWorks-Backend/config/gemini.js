const { GoogleGenAI } = require("@google/genai");
const AppError = require("../utils/AppError");

const GEMINI_MODEL = "gemini-3.5-flash-lite";
let client;
let configuredKey;

const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new AppError("AI summarization is not configured. Set GEMINI_API_KEY on the backend.", 503);
  }

  if (!client || configuredKey !== apiKey) {
    client = new GoogleGenAI({ apiKey });
    configuredKey = apiKey;
  }

  return client;
};

module.exports = { GEMINI_MODEL, getGeminiClient };