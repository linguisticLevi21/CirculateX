/**
 * controllers/messageController.js
 *
 * GET  /api/messages/:requestId   — fetch chat history for a request
 * POST /api/messages/:requestId   — send a message (also emits via Socket.io)
 * PUT  /api/messages/:requestId/read — mark messages as read
 */

const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendError } = require('../utils/response');
const Message = require('../models/Message');
const BorrowRequest = require('../models/BorrowRequest');

// Verify caller is part of the request
const assertParty = (request, userId) => {
  const uid = userId.toString();
  return (
    request.borrowerId.toString() === uid ||
    request.lenderId.toString() === uid
  );
};

// GET /api/messages/:requestId
const getChatHistory = asyncHandler(async (req, res) => {
  const request = await BorrowRequest.findById(req.params.requestId);
  if (!request) return sendError(res, 404, 'Request not found', 'NOT_FOUND');
  if (!assertParty(request, req.user._id)) return sendError(res, 403, 'Forbidden', 'FORBIDDEN');

  const messages = await Message.find({ requestId: req.params.requestId })
    .populate('senderId', 'name avatar')
    .sort({ createdAt: 1 });

  return sendSuccess(res, 200, { messages, total: messages.length });
});

// POST /api/messages/:requestId
const sendMessage = asyncHandler(async (req, res) => {
  const { text } = req.body;
  if (!text || !text.trim()) return sendError(res, 400, 'Message text is required', 'VALIDATION_ERROR');

  const request = await BorrowRequest.findById(req.params.requestId);
  if (!request) return sendError(res, 404, 'Request not found', 'NOT_FOUND');
  if (!assertParty(request, req.user._id)) return sendError(res, 403, 'Forbidden', 'FORBIDDEN');

  const receiverId = request.borrowerId.toString() === req.user._id.toString()
    ? request.lenderId
    : request.borrowerId;

  const message = await Message.create({
    requestId: req.params.requestId,
    senderId: req.user._id,
    receiverId,
    text: text.trim(),
  });

  const populated = await message.populate('senderId', 'name avatar');

  // Emit via Socket.io if available
  const io = req.app.get('io');
  if (io) {
    io.to(`request_${req.params.requestId}`).emit('new_message', populated);
    io.to(`user_${receiverId}`).emit('notification', {
      type: 'NEW_MESSAGE',
      message: `New message from ${req.user.name}`,
      requestId: req.params.requestId,
    });
  }

  return sendSuccess(res, 201, populated, 'Message sent');
});

// PUT /api/messages/:requestId/read
const markRead = asyncHandler(async (req, res) => {
  await Message.updateMany(
    { requestId: req.params.requestId, receiverId: req.user._id, read: false },
    { read: true }
  );
  return sendSuccess(res, 200, null, 'Messages marked as read');
});

module.exports = { getChatHistory, sendMessage, markRead };
