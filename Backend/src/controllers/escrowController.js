/**
 * controllers/escrowController.js
 *
 * Handles escrow deposit release, safe return confirmation, and damage claim handling.
 */

const BorrowRequest = require('../models/BorrowRequest');
const EscrowTransaction = require('../models/EscrowTransaction');
const Listing = require('../models/Listing');
const Payment = require('../models/Payment');
const Dispute = require('../models/Dispute');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendError } = require('../utils/response');
const { delCacheByPrefix } = require('../config/redis');
const { TOPICS, publishEvent } = require('../config/kafka');

const getSocketIO = () => {
  try {
    const { getIO } = require('../utils/socket');
    return getIO();
  } catch (_) {
    return null;
  }
};

/**
 * POST /api/escrow/release
 * Lender confirms item returned safely. Releases full security deposit back to borrower
 * and marks rental payout as released.
 */
const release = asyncHandler(async (req, res) => {
  const { requestId } = req.body;

  if (!requestId) {
    return sendError(res, 400, 'Request ID is required', 'MISSING_REQUEST_ID');
  }

  const borrowRequest = await BorrowRequest.findById(requestId)
    .populate('listingId', 'title category')
    .populate('borrowerId', 'name email phone');

  if (!borrowRequest) {
    return sendError(res, 404, 'Borrow request not found', 'REQUEST_NOT_FOUND');
  }

  if (borrowRequest.lenderId.toString() !== req.user._id.toString()) {
    return sendError(res, 403, 'Only the lender can confirm item return', 'FORBIDDEN');
  }

  if (!['ACTIVE', 'OVERDUE', 'APPROVED'].includes(borrowRequest.status)) {
    return sendError(
      res,
      409,
      `Cannot release escrow for a request with status '${borrowRequest.status}'`,
      'INVALID_STATE_TRANSITION'
    );
  }

  const escrow = await EscrowTransaction.findOne({ requestId });
  if (!escrow) {
    return sendError(res, 404, 'Escrow record not found', 'ESCROW_NOT_FOUND');
  }

  if (escrow.status !== 'HELD') {
    return sendError(
      res,
      409,
      `Cannot release escrow with status '${escrow.status}'`,
      'INVALID_ESCROW_STATE'
    );
  }

  // 1. Update BorrowRequest & EscrowTransaction
  borrowRequest.status = 'RETURNED';
  borrowRequest.returnedAt = new Date();
  await borrowRequest.save();

  escrow.status = 'RELEASED';
  escrow.refundedAmount = escrow.amount;
  escrow.deductedAmount = 0;
  escrow.releasedAt = new Date();
  await escrow.save();

  // 2. Update Payment record
  await Payment.findOneAndUpdate(
    { requestId: borrowRequest._id },
    {
      escrowStatus: 'RELEASED',
      refundedAt: new Date(),
    }
  );

  // 3. Make listing available again + increment lend count
  await Listing.findByIdAndUpdate(borrowRequest.listingId._id, {
    available: true,
    $inc: { totalLends: 1 },
  });

  await Promise.all([
    delCacheByPrefix('listings:'),
    delCacheByPrefix(`summary:${borrowRequest.borrowerId._id}`),
    delCacheByPrefix(`summary:${borrowRequest.lenderId}`),
  ]);

  publishEvent(TOPICS.ESCROW_EVENTS, 'ESCROW_RELEASED', {
    entityId: escrow._id,
    actorId: req.user._id,
    payload: { requestId: borrowRequest._id, refundedAmount: escrow.amount },
  });

  // 4. Socket.io notification to borrower
  const io = getSocketIO();
  if (io) {
    const borrowerRoom = `user_${borrowRequest.borrowerId._id}`;
    io.to(borrowerRoom).emit('notification', {
      type: 'ESCROW_RELEASED',
      title: 'Deposit Refunded!',
      message: `Lender confirmed safe return of "${borrowRequest.listingId?.title}". Your deposit of ₹${escrow.amount.toLocaleString()} has been released.`,
      requestId: borrowRequest._id,
      amount: escrow.amount,
      createdAt: new Date(),
    });
    io.to(borrowerRoom).emit('request_updated', borrowRequest);
  }

  return sendSuccess(
    res,
    200,
    { request: borrowRequest, escrow },
    `Return confirmed! ₹${escrow.amount.toLocaleString()} deposit refunded to borrower.`
  );
});

/**
 * POST /api/escrow/claim
 * Lender claims damage deduction / flags item dispute.
 */
const claim = asyncHandler(async (req, res) => {
  const { requestId, reason, deductionAmount } = req.body;

  if (!requestId) {
    return sendError(res, 400, 'Request ID is required', 'MISSING_REQUEST_ID');
  }

  const borrowRequest = await BorrowRequest.findById(requestId)
    .populate('listingId', 'title')
    .populate('borrowerId', 'name');

  if (!borrowRequest) {
    return sendError(res, 404, 'Borrow request not found', 'REQUEST_NOT_FOUND');
  }

  if (borrowRequest.lenderId.toString() !== req.user._id.toString()) {
    return sendError(res, 403, 'Only the lender can file an escrow claim', 'FORBIDDEN');
  }

  if (!['ACTIVE', 'OVERDUE'].includes(borrowRequest.status)) {
    return sendError(res, 409, `Cannot file a claim for status '${borrowRequest.status}'`, 'INVALID_STATE_TRANSITION');
  }

  const escrow = await EscrowTransaction.findOne({ requestId });
  if (!escrow) {
    return sendError(res, 404, 'Escrow record not found', 'ESCROW_NOT_FOUND');
  }

  if (escrow.status !== 'HELD') {
    return sendError(res, 409, `Escrow is already '${escrow.status}'`, 'INVALID_ESCROW_STATE');
  }

  const deduction = Math.min(escrow.amount, Math.max(0, Number(deductionAmount) || escrow.amount));
  const claimReason = (reason || 'Item condition issue reported on return').trim();

  escrow.status = 'DISPUTED';
  escrow.deductedAmount = deduction;
  escrow.notes = `Claim filed: ${claimReason}. Claimed deduction: ₹${deduction}`;
  await escrow.save();

  borrowRequest.status = 'DISPUTED';
  await borrowRequest.save();

  await Payment.findOneAndUpdate(
    { requestId: borrowRequest._id },
    { escrowStatus: 'DISPUTED', notes: escrow.notes }
  );

  // Sync with Dispute model if not already open
  const existingDispute = await Dispute.findOne({ requestId, status: { $in: ['OPEN', 'UNDER_REVIEW'] } });
  if (!existingDispute) {
    await Dispute.create({
      requestId,
      filedBy: req.user._id,
      againstUser: borrowRequest.borrowerId._id,
      type: 'ITEM_DAMAGED',
      description: `${claimReason} (Claimed deduction: ₹${deduction})`,
    });
  }

  const io = getSocketIO();
  if (io) {
    const borrowerRoom = `user_${borrowRequest.borrowerId._id}`;
    io.to(borrowerRoom).emit('notification', {
      type: 'ESCROW_DISPUTED',
      title: 'Escrow Claim Raised',
      message: `Lender reported an issue for "${borrowRequest.listingId?.title}": ${claimReason}.`,
      requestId: borrowRequest._id,
    });
    io.to(borrowerRoom).emit('request_updated', borrowRequest);
  }

  await Promise.all([
    delCacheByPrefix(`summary:${borrowRequest.borrowerId._id}`),
    delCacheByPrefix(`summary:${borrowRequest.lenderId}`),
  ]);

  publishEvent(TOPICS.ESCROW_EVENTS, 'ESCROW_DISPUTED', {
    entityId: escrow._id,
    actorId: req.user._id,
    payload: { requestId: borrowRequest._id, deduction, reason: claimReason },
  });

  return sendSuccess(res, 200, { escrow, request: borrowRequest }, 'Escrow claim registered. Dispute opened.');
});

/**
 * POST /api/escrow/settle
 * Lender settles a DISPUTED escrow (full release or agreed partial deduction) and marks item returned.
 */
const settle = asyncHandler(async (req, res) => {
  const { requestId, deductionAmount = 0, note = '' } = req.body;

  if (!requestId) {
    return sendError(res, 400, 'Request ID is required', 'MISSING_REQUEST_ID');
  }

  const borrowRequest = await BorrowRequest.findById(requestId).populate('listingId', 'title');
  if (!borrowRequest) {
    return sendError(res, 404, 'Borrow request not found', 'REQUEST_NOT_FOUND');
  }

  if (borrowRequest.lenderId.toString() !== req.user._id.toString()) {
    return sendError(res, 403, 'Only the lender can settle this escrow', 'FORBIDDEN');
  }

  const escrow = await EscrowTransaction.findOne({ requestId });
  if (!escrow || escrow.status !== 'DISPUTED') {
    return sendError(res, 409, 'Only disputed escrows can be settled', 'INVALID_ESCROW_STATE');
  }

  const deduction = Math.min(escrow.amount, Math.max(0, Number(deductionAmount) || 0));
  const refund = escrow.amount - deduction;

  escrow.deductedAmount = deduction;
  escrow.refundedAmount = refund;
  escrow.status = refund === 0 ? 'FORFEITED' : refund === escrow.amount ? 'RELEASED' : 'REFUNDED';
  escrow.releasedAt = new Date();
  escrow.notes = note || `Settled: ₹${deduction} deducted, ₹${refund} refunded to borrower.`;
  await escrow.save();

  borrowRequest.status = 'RETURNED';
  borrowRequest.returnedAt = new Date();
  await borrowRequest.save();

  await Payment.findOneAndUpdate(
    { requestId: borrowRequest._id },
    { escrowStatus: escrow.status, refundedAt: new Date(), notes: escrow.notes }
  );

  await Dispute.updateMany(
    { requestId, status: { $in: ['OPEN', 'UNDER_REVIEW'] } },
    {
      status: 'RESOLVED',
      resolution: refund === 0 ? 'DEPOSIT_WITHHELD' : refund === escrow.amount ? 'DEPOSIT_RELEASED' : 'PARTIAL_REFUND',
      adminNote: escrow.notes,
      resolvedAt: new Date(),
    }
  );

  await Listing.findByIdAndUpdate(borrowRequest.listingId._id || borrowRequest.listingId, {
    available: true,
    $inc: { totalLends: 1 },
  });

  await Promise.all([
    delCacheByPrefix('listings:'),
    delCacheByPrefix(`summary:${borrowRequest.borrowerId}`),
    delCacheByPrefix(`summary:${borrowRequest.lenderId}`),
  ]);

  publishEvent(TOPICS.ESCROW_EVENTS, 'ESCROW_SETTLED', {
    entityId: escrow._id,
    actorId: req.user._id,
    payload: { requestId: borrowRequest._id, deduction, refund, status: escrow.status },
  });

  const io = getSocketIO();
  if (io) {
    const borrowerRoom = `user_${borrowRequest.borrowerId}`;
    io.to(borrowerRoom).emit('notification', {
      type: 'ESCROW_SETTLED',
      title: 'Escrow Settled',
      message: `Dispute for "${borrowRequest.listingId?.title}" settled: ₹${refund.toLocaleString()} refunded.`,
      requestId: borrowRequest._id,
    });
    io.to(borrowerRoom).emit('request_updated', borrowRequest);
  }

  return sendSuccess(res, 200, { escrow, request: borrowRequest }, 'Escrow settled and item marked returned.');
});

/**
 * GET /api/escrow/my
 * Returns the logged-in user's escrow transactions.
 */
const getMy = asyncHandler(async (req, res) => {
  const escrows = await EscrowTransaction.find({
    $or: [{ borrowerId: req.user._id }, { lenderId: req.user._id }],
  })
    .sort({ createdAt: -1 })
    .populate({
      path: 'requestId',
      select: 'startDate endDate totalDays totalCost status listingId',
      populate: { path: 'listingId', select: 'title category pricePerDay deposit images' },
    })
    .populate('borrowerId', 'name phone email avatar')
    .populate('lenderId', 'name phone email avatar');

  return sendSuccess(res, 200, { escrows });
});

module.exports = { release, claim, settle, getMy };
