/**
 * controllers/paymentController.js
 *
 * Handles end-to-end payment checkout, escrow vault locking, and transaction receipts.
 */

const Payment = require('../models/Payment');
const BorrowRequest = require('../models/BorrowRequest');
const EscrowTransaction = require('../models/EscrowTransaction');
const Listing = require('../models/Listing');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendError } = require('../utils/response');
const { getCache, setCache, delCacheByPrefix } = require('../config/redis');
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
 * POST /api/payments/checkout
 * Process simulated payment for a borrow request.
 * Locks security deposit in Escrow Vault and activates the rental.
 */
const checkout = asyncHandler(async (req, res) => {
  const { requestId, method = 'UPI', upiId, cardNumber, cardNetwork = 'Visa', bankName } = req.body;

  if (!requestId) {
    return sendError(res, 400, 'Borrow requestId is required', 'MISSING_REQUEST_ID');
  }

  const borrowRequest = await BorrowRequest.findById(requestId)
    .populate('listingId')
    .populate('borrowerId', 'name email phone')
    .populate('lenderId', 'name email phone');

  if (!borrowRequest) {
    return sendError(res, 404, 'Borrow request not found', 'REQUEST_NOT_FOUND');
  }

  // Authorization: Only the borrower can pay for their request
  if (borrowRequest.borrowerId._id.toString() !== req.user._id.toString()) {
    return sendError(res, 403, 'You can only pay for your own borrow requests', 'FORBIDDEN');
  }

  if (borrowRequest.status === 'PENDING') {
    return sendError(res, 409, 'Waiting for lender to accept this request before escrow checkout', 'AWAITING_LENDER_APPROVAL');
  }

  if (borrowRequest.status !== 'APPROVED') {
    return sendError(res, 409, `Cannot checkout a request with status '${borrowRequest.status}'`, 'INVALID_STATE_TRANSITION');
  }

  const existingPayment = await Payment.findOne({ requestId: borrowRequest._id, status: 'SUCCESS' });
  if (existingPayment) {
    return sendError(res, 409, 'Payment has already been completed for this request', 'ALREADY_PAID');
  }

  // Calculate pricing breakdown using request snapshot
  const rentalCost = borrowRequest.totalCost;
  const depositAmount = borrowRequest.depositAmount;
  const platformFee = borrowRequest.platformFee ?? 49;
  const totalAmount = rentalCost + depositAmount + platformFee;

  const paymentId = `PAY_CX_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;

  let cardLast4 = '';
  if (method === 'CARD' && cardNumber) {
    const digits = cardNumber.replace(/\D/g, '');
    cardLast4 = digits.slice(-4) || '4242';
  }

  // 1. Create Payment Record
  const payment = await Payment.create({
    paymentId,
    requestId: borrowRequest._id,
    listingId: borrowRequest.listingId._id,
    borrowerId: borrowRequest.borrowerId._id,
    lenderId: borrowRequest.lenderId._id,
    rentalCost,
    depositAmount,
    platformFee,
    totalAmount,
    method,
    paymentDetails: {
      upiId: method === 'UPI' ? (upiId || `${req.user.name?.toLowerCase().replace(/\s+/g, '') || 'circulatex'}@upi`) : '',
      cardLast4: method === 'CARD' ? cardLast4 : '',
      cardNetwork: method === 'CARD' ? cardNetwork : '',
      bankName: method === 'NETBANKING' ? (bankName || 'HDFC Bank') : '',
    },
    status: 'SUCCESS',
    escrowStatus: 'HELD',
    notes: `Escrow checkout (${borrowRequest.totalDays} days) for "${borrowRequest.listingId?.title}"`,
  });

  // 2. Create or Update Escrow Record to HELD
  let escrow = await EscrowTransaction.findOne({ requestId: borrowRequest._id });
  if (escrow) {
    escrow.paymentId = payment._id;
    escrow.status = 'HELD';
    escrow.amount = depositAmount;
    escrow.rentalAmount = rentalCost;
    escrow.platformFee = platformFee;
    escrow.heldAt = new Date();
    await escrow.save();
  } else {
    escrow = await EscrowTransaction.create({
      requestId: borrowRequest._id,
      paymentId: payment._id,
      borrowerId: borrowRequest.borrowerId._id,
      lenderId: borrowRequest.lenderId._id,
      amount: depositAmount,
      rentalAmount: rentalCost,
      platformFee,
      status: 'HELD',
      heldAt: new Date(),
    });
  }

  // 3. Activate rental & ensure listing is marked on loan
  borrowRequest.status = 'ACTIVE';
  borrowRequest.paidAt = new Date();
  await borrowRequest.save();

  await Listing.findByIdAndUpdate(borrowRequest.listingId._id, { available: false });

  await Promise.all([
    delCacheByPrefix('listings:'),
    delCacheByPrefix(`summary:${borrowRequest.borrowerId._id}`),
    delCacheByPrefix(`summary:${borrowRequest.lenderId._id}`),
  ]);

  publishEvent(TOPICS.ESCROW_EVENTS, 'ESCROW_FUNDED', {
    entityId: escrow._id,
    actorId: req.user._id,
    payload: {
      requestId: borrowRequest._id,
      paymentId: payment.paymentId,
      rentalCost,
      depositAmount,
      totalAmount,
      method,
    },
  });

  // 4. Real-time notifications via Socket.io
  const io = getSocketIO();
  if (io) {
    const lenderRoom = `user_${borrowRequest.lenderId._id}`;
    io.to(lenderRoom).emit('notification', {
      type: 'PAYMENT_RECEIVED',
      title: 'Escrow Funded — Rental Active!',
      message: `${req.user.name || 'Borrower'} paid ₹${totalAmount.toLocaleString()} (₹${depositAmount.toLocaleString()} deposit locked in escrow). Hand over "${borrowRequest.listingId?.title}".`,
      paymentId: payment.paymentId,
      requestId: borrowRequest._id,
      createdAt: new Date(),
    });
    io.to(lenderRoom).emit('request_updated', borrowRequest);
  }

  return sendSuccess(
    res,
    200,
    {
      payment,
      escrow,
      request: borrowRequest,
      receipt: {
        paymentId,
        date: new Date(),
        itemTitle: borrowRequest.listingId?.title,
        totalDays: borrowRequest.totalDays,
        rentalCost,
        depositAmount,
        platformFee,
        totalAmount,
        method,
        escrowLocked: true,
      },
    },
    'Payment successful! Rental is now active and deposit is locked in escrow.'
  );
});

/**
 * GET /api/payments/history
 * Return all payments for the authenticated user.
 */
const getHistory = asyncHandler(async (req, res) => {
  const payments = await Payment.find({
    $or: [{ borrowerId: req.user._id }, { lenderId: req.user._id }],
  })
    .sort({ createdAt: -1 })
    .populate('listingId', 'title category images')
    .populate('borrowerId', 'name phone email avatar')
    .populate('lenderId', 'name phone email avatar');

  return sendSuccess(res, 200, { payments, total: payments.length });
});

/**
 * GET /api/payments/summary
 * Aggregate user's financial overview & escrow balance.
 */
const getSummary = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const cacheKey = `summary:${userId}`;
  const cached = await getCache(cacheKey);
  if (cached) {
    res.set('X-Cache', 'HIT');
    return sendSuccess(res, 200, cached);
  }

  const [heldEscrows, releasedEscrows, releasedPayments, pendingPayments, payments] = await Promise.all([
    EscrowTransaction.find({
      $or: [{ borrowerId: userId }, { lenderId: userId }],
      status: { $in: ['HELD', 'DISPUTED'] },
    }),
    EscrowTransaction.find({
      borrowerId: userId,
      status: { $in: ['RELEASED', 'REFUNDED'] },
    }),
    Payment.find({
      lenderId: userId,
      status: 'SUCCESS',
      escrowStatus: 'RELEASED',
    }),
    Payment.find({
      lenderId: userId,
      status: 'SUCCESS',
      escrowStatus: 'HELD',
    }),
    Payment.find({
      $or: [{ borrowerId: userId }, { lenderId: userId }],
    })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('listingId', 'title category')
      .populate('borrowerId', 'name')
      .populate('lenderId', 'name'),
  ]);

  const activeEscrowBalance = heldEscrows.reduce((sum, e) => sum + (e.amount || 0), 0);
  const heldAsBorrower = heldEscrows
    .filter((e) => e.borrowerId.toString() === userId.toString())
    .reduce((sum, e) => sum + (e.amount || 0), 0);
  const totalReleasedRefunds = releasedEscrows.reduce((sum, e) => sum + (e.refundedAmount || e.amount || 0), 0);
  const totalLenderEarnings = releasedPayments.reduce((sum, p) => sum + (p.rentalCost || 0), 0);
  const pendingLenderEarnings = pendingPayments.reduce((sum, p) => sum + (p.rentalCost || 0), 0);

  const summary = {
    activeEscrowBalance,
    heldAsBorrower,
    totalReleasedRefunds,
    totalLenderEarnings,
    pendingLenderEarnings,
    activeEscrowsCount: heldEscrows.length,
    recentTransactions: payments,
  };

  await setCache(cacheKey, summary, 30);
  res.set('X-Cache', 'MISS');
  return sendSuccess(res, 200, summary);
});

/**
 * GET /api/payments/:id
 * Retrieve single transaction receipt.
 */
const getOne = asyncHandler(async (req, res) => {
  const payment = await Payment.findOne({
    $or: [{ _id: req.params.id }, { paymentId: req.params.id }],
  })
    .populate('listingId', 'title category pricePerDay deposit')
    .populate('borrowerId', 'name phone email')
    .populate('lenderId', 'name phone email');

  if (!payment) {
    return sendError(res, 404, 'Payment transaction not found', 'TRANSACTION_NOT_FOUND');
  }

  return sendSuccess(res, 200, { payment });
});

module.exports = { checkout, getHistory, getSummary, getOne };
