import { catchAsyncErrors } from "../middlewares/index.js";
import { AI_CONFIG_ERROR } from "../config/envConfig.js";
import { AppError } from "../utils/AppError.js";

const QUERY_CONFIG = {
  minLength: 3,
  maxLength: 500,
};

/**
 * Express controller handler for answering portfolio questions.
 * Validates that the input query is present and within configured length limits (3 to 500 characters),
 * calls the RAG service to obtain an answer, and returns a JSON response.
 *
 * @param {import("express").Request} req - Express request object.
 * @param {import("express").Response} res - Express response object.
 * @throws {AppError} 400 - If the query is missing, too short, or too long.
 * @returns {Promise<void>} Resolves when response is sent.
 */
export const askQuestion = catchAsyncErrors(async (req, res) => {
  if (process.env.ENABLE_HOSTED_CHAT !== "true" || AI_CONFIG_ERROR) {
    return res.status(503).json({
      success: false,
      error: {
        code: "CHAT_UNAVAILABLE",
        title: "Portfolio chat is unavailable",
        description: "Chat is not configured. Please use the contact page to reach Yuvraj.",
      },
    });
  }

  const { query, history = [] } = req.body ?? {};
  if (!Array.isArray(history) || history.length > 5 || history.some(m =>
    !["user","assistant"].includes(m?.role) || typeof m.content !== "string" || m.content.length > 5000)) {
    throw new AppError("Invalid chat history.", 400, "INVALID_HISTORY");
  }

  if (typeof query !== "string" || !query) {
    throw new AppError(
      "Please provide a question or query.",
      400,
      "MISSING_QUERY",
      { suggestion: "Enter your question in the input field." }
    );
  }

  const trimmedQuery = query.trim();

  if (trimmedQuery.length < QUERY_CONFIG.minLength) {
    const charsNeeded = QUERY_CONFIG.minLength - trimmedQuery.length;
    throw new AppError(
      `Your question must be at least ${QUERY_CONFIG.minLength} characters long.`,
      400,
      "QUERY_TOO_SHORT",
      {
        minLength: QUERY_CONFIG.minLength,
        currentLength: trimmedQuery.length,
        charsNeeded,
        suggestion: `Please write a more detailed question. You need ${charsNeeded} more character${charsNeeded > 1 ? "s" : ""}.`,
      }
    );
  }

  if (trimmedQuery.length > QUERY_CONFIG.maxLength) {
    const charsOverLimit = trimmedQuery.length - QUERY_CONFIG.maxLength;
    throw new AppError(
      `Your question exceeds the maximum limit of ${QUERY_CONFIG.maxLength} characters.`,
      400,
      "QUERY_TOO_LONG",
      {
        maxLength: QUERY_CONFIG.maxLength,
        currentLength: trimmedQuery.length,
        charsOverLimit,
        suggestion: `Please shorten your question by ${charsOverLimit} character${charsOverLimit > 1 ? "s" : ""}.`,
      }
    );
  }

  // Load the provider and vector database clients only when chat is configured.
  const { askPortfolio } = await import("../services/rag/ask.service.js");
  const answer = await askPortfolio(trimmedQuery, history);
  if (!answer) throw new AppError("No portfolio evidence found.", 503, "NO_CONTEXT");
  res.json({ success: true, answer });
});

