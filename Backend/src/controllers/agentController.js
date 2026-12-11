/**
 * controllers/agentController.js
 *
 * Exposes CirculateX's Agentic Copilot & Dispute Triage endpoints.
 */

const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendError } = require('../utils/response');
const { TOOL_DEFINITIONS, triageDisputeTool } = require('../agent/tools');
const { runCopilotGraph } = require('../agent/agentGraph');

const getTools = asyncHandler(async (_req, res) => {
  return sendSuccess(res, 200, { tools: TOOL_DEFINITIONS });
});

const chat = asyncHandler(async (req, res) => {
  const { message } = req.body;
  if (!message || !message.trim()) {
    return sendError(res, 400, 'Message is required', 'VALIDATION_ERROR');
  }

  const result = await runCopilotGraph({
    message: message.trim(),
    user: req.user || null,
  });

  return sendSuccess(res, 200, result);
});

const triageDispute = asyncHandler(async (req, res) => {
  const { requestId } = req.body;
  if (!requestId) {
    return sendError(res, 400, 'requestId is required', 'VALIDATION_ERROR');
  }

  const triage = await triageDisputeTool({
    requestId,
    userId: req.user._id,
  });

  return sendSuccess(res, 200, { triage });
});

module.exports = { getTools, chat, triageDispute };
