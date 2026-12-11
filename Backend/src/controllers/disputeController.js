/**
 * controllers/disputeController.js
 *
 * POST /api/disputes              — file a dispute (auth required)
 * GET  /api/disputes/mine         — my filed disputes
 * GET  /api/disputes/:id          — single dispute
 * PUT  /api/disputes/:id/resolve  — admin resolves dispute
 */

const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendError } = require('../utils/response');
const Dispute = require('../models/Dispute');
const BorrowRequest = require('../models/BorrowRequest');
const EscrowTransaction = require('../models/EscrowTransaction');

// POST /api/disputes
const fileDispute = asyncHandler(async (req, res) => {
  const { requestId, type, description, evidenceUrls } = req.body;

  if (!requestId || !type || !description) {
    return sendError(res, 400, 'requestId, type, and description are required', 'VALIDATION_ERROR');
  }

  const request = await BorrowRequest.findById(requestId);
  if (!request) return sendError(res, 404, 'Borrow request not found', 'NOT_FOUND');

  const uid = req.user._id.toString();
  const isBorrower = request.borrowerId.toString() === uid;
  const isLender   = request.lenderId.toString() === uid;

  if (!isBorrower && !isLender) {
    return sendError(res, 403, 'Only parties of this request can file a dispute', 'FORBIDDEN');
  }

  const againstUser = isBorrower ? request.lenderId : request.borrowerId;

  // Check no open dispute already exists
  const existing = await Dispute.findOne({ requestId, filedBy: req.user._id, status: { $in: ['OPEN', 'UNDER_REVIEW'] } });
  if (existing) return sendError(res, 409, 'You already have an open dispute for this request', 'ALREADY_EXISTS');

  const dispute = await Dispute.create({
    requestId,
    filedBy: req.user._id,
    againstUser,
    type,
    description: description.trim(),
    evidenceUrls: evidenceUrls || [],
  });

  // Mark escrow as disputed so it cannot be auto-released
  await EscrowTransaction.findOneAndUpdate(
    { requestId, status: 'HELD' },
    { status: 'DISPUTED' }
  );

  // Update request status
  await BorrowRequest.findByIdAndUpdate(requestId, { status: 'DISPUTED' });

  // Real-time notification to the other party
  const io = req.app.get('io');
  if (io) {
    io.to(`user_${againstUser}`).emit('notification', {
      type: 'DISPUTE_FILED',
      message: `A dispute has been filed against you for request ${requestId}`,
      disputeId: dispute._id,
    });
  }

  return sendSuccess(res, 201, dispute, 'Dispute filed successfully');
});

// GET /api/disputes/mine
const getMyDisputes = asyncHandler(async (req, res) => {
  const disputes = await Dispute.find({ filedBy: req.user._id })
    .populate('requestId', 'status')
    .populate('againstUser', 'name avatar')
    .sort({ createdAt: -1 });
  return sendSuccess(res, 200, { disputes, total: disputes.length });
});

// GET /api/disputes/:id
const getDispute = asyncHandler(async (req, res) => {
  const dispute = await Dispute.findById(req.params.id)
    .populate('filedBy', 'name avatar')
    .populate('againstUser', 'name avatar')
    .populate('requestId');
  if (!dispute) return sendError(res, 404, 'Dispute not found', 'NOT_FOUND');

  const uid = req.user._id.toString();
  if (dispute.filedBy._id.toString() !== uid && dispute.againstUser._id.toString() !== uid) {
    return sendError(res, 403, 'Forbidden', 'FORBIDDEN');
  }
  return sendSuccess(res, 200, dispute);
});

// PUT /api/disputes/:id/resolve  (admin only — in future add isAdmin middleware)
const resolveDispute = asyncHandler(async (req, res) => {
  const { resolution, adminNote } = req.body;
  if (!resolution) return sendError(res, 400, 'resolution is required', 'VALIDATION_ERROR');

  const dispute = await Dispute.findById(req.params.id);
  if (!dispute) return sendError(res, 404, 'Dispute not found', 'NOT_FOUND');
  if (dispute.status === 'RESOLVED') return sendError(res, 409, 'Dispute already resolved', 'ALREADY_RESOLVED');

  dispute.status = 'RESOLVED';
  dispute.resolution = resolution;
  dispute.adminNote = adminNote || '';
  dispute.resolvedAt = new Date();
  await dispute.save();

  // Update escrow based on resolution
  const escrow = await EscrowTransaction.findOne({ requestId: dispute.requestId });
  if (escrow) {
    if (resolution === 'DEPOSIT_RELEASED') {
      escrow.status = 'RELEASED';
      escrow.refundedAmount = escrow.amount;
      escrow.notes = `Admin resolved: ${adminNote}`;
      escrow.releasedAt = new Date();
    } else if (resolution === 'DEPOSIT_WITHHELD') {
      escrow.status = 'FORFEITED';
      escrow.deductedAmount = escrow.amount;
      escrow.notes = `Admin withheld deposit: ${adminNote}`;
      escrow.releasedAt = new Date();
    }
    await escrow.save();
  }

  // Notify both parties
  const io = req.app.get('io');
  if (io) {
    const notif = { type: 'DISPUTE_RESOLVED', message: `Dispute resolved: ${resolution}`, disputeId: dispute._id };
    io.to(`user_${dispute.filedBy}`).emit('notification', notif);
    io.to(`user_${dispute.againstUser}`).emit('notification', notif);
  }

  return sendSuccess(res, 200, dispute, 'Dispute resolved');
});

module.exports = { fileDispute, getMyDisputes, getDispute, resolveDispute };
