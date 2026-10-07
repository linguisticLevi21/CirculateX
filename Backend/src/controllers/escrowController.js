/**
 * controllers/escrowController.js
 *
 * Handles escrow deposit release, safe return confirmation, and damage claim handling.
 */

const BorrowRequest = require('../models/BorrowRequest');
const EscrowTransaction = require('../models/EscrowTransaction');
const Listing = require('../models/Listing');
const Payment = require('../models/Payment');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendError } = require('../utils/response');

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
 * Lender confirms item returned safely. Releases full security deposit back to borrower.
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

  // Authorization: Only the lender can confirm safe return
  if (borrowRequest.lenderId.toString() !== req.user._id.toString()) {
    return sendError(res, 403, 'Only the lender can confirm item return', 'FORBIDDEN');
  }

  if (!['APPROVED', 'ACTIVE'].includes(borrowRequest.status)) {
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
  await borrowRequest.save();

  escrow.status = 'RELEASED';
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

  // 4. Socket.io notification to borrower
  const io = getSocketIO();
  if (io) {
    const borrowerRoom = `user_${borrowRequest.borrowerId._id}`;
    io.to(borrowerRoom).emit('notification', {
      type: 'ESCROW_RELEASED',
      title: 'Deposit Refunded! 💸',
      message: `The lender confirmed safe return of "${borrowRequest.listingId?.title}". Your full security deposit of ₹${escrow.amount.toLocaleString()} has been refunded.`,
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
    `Item return confirmed. Security deposit of ₹${escrow.amount.toLocaleString()} has been released to the borrower.`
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

  const escrow = await EscrowTransaction.findOne({ requestId });
  if (!escrow) {
    return sendError(res, 404, 'Escrow record not found', 'ESCROW_NOT_FOUND');
  }

  escrow.status = 'DISPUTED';
  escrow.notes = `Claim filed: ${reason || 'Item condition issue'}. Claimed deduction: ₹${deductionAmount || escrow.amount}`;
  await escrow.save();

  await Payment.findOneAndUpdate(
    { requestId: borrowRequest._id },
    { escrowStatus: 'DISPUTED', notes: escrow.notes }
  );

  const io = getSocketIO();
  if (io) {
    const borrowerRoom = `user_${borrowRequest.borrowerId._id}`;
    io.to(borrowerRoom).emit('notification', {
      type: 'ESCROW_DISPUTED',
      title: 'Escrow Claim Raised ⚠️',
      message: `Lender reported an issue regarding "${borrowRequest.listingId?.title}": ${reason || 'Condition assessment required'}.`,
      requestId: borrowRequest._id,
    });
  }

  return sendSuccess(res, 200, { escrow }, 'Escrow claim registered. Dispute opened for review.');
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

module.exports = { release, claim, getMy };
