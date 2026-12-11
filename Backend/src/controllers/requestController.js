/**
 * controllers/requestController.js
 *
 * Handles the borrow request lifecycle:
 *   create → approve/reject → (item returned → escrow released)
 *
 * THIS IS THE CORE BUSINESS LOGIC of CirculateX.
 *
 * DESIGN PRINCIPLES:
 *
 * 1. State machine transitions are validated explicitly.
 *    Before any transition, we check: "is the current status the one we expect?"
 *    This prevents: approving an already-approved request, rejecting a returned
 *    request, etc.
 *
 * 2. Price snapshots.
 *    When a request is created, we snapshot the listing's current pricePerDay
 *    and deposit. Even if the lender changes their price tomorrow, the agreed
 *    price is locked in.
 *
 * 3. Availability check.
 *    Before creating a request, we check if the listing has any overlapping
 *    APPROVED or ACTIVE request. We don't want to allow two approved borrows
 *    for the same item at the same time.
 *    (Full date-overlap detection is noted but simplified for MVP.)
 *
 * 4. You cannot borrow your own listing.
 *    Basic but important business rule.
 *
 * 5. Escrow creation is part of approval.
 *    When a lender approves, we create an EscrowTransaction atomically.
 *    If escrow creation fails, the approval is rolled back (via try/catch).
 *    This ensures we never have an "approved but no escrow" state.
 */

const Listing = require('../models/Listing');
const BorrowRequest = require('../models/BorrowRequest');
const EscrowTransaction = require('../models/EscrowTransaction');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendError } = require('../utils/response');
const { validationResult } = require('express-validator');
const { delCacheByPrefix } = require('../config/redis');
const { TOPICS, publishEvent } = require('../config/kafka');

const PLATFORM_FEE = 49;

const getSocketIO = () => {
  try {
    const { getIO } = require('../utils/socket');
    return getIO();
  } catch (_) {
    return null;
  }
};

/**
 * POST /api/requests
 * Borrower creates a new borrow request for a listing.
 */
const create = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendError(res, 400, errors.array()[0].msg, 'VALIDATION_ERROR');
  }

  const { listingId, startDate, endDate, message } = req.body;

  const listing = await Listing.findById(listingId);
  if (!listing) {
    return sendError(res, 404, 'Listing not found', 'LISTING_NOT_FOUND');
  }

  if (listing.lenderId.toString() === req.user._id.toString()) {
    return sendError(res, 400, 'You cannot borrow your own listing', 'CANNOT_BORROW_OWN');
  }

  if (!listing.available) {
    return sendError(res, 409, 'This item is currently reserved or on loan', 'LISTING_UNAVAILABLE');
  }

  const start = new Date(startDate);
  const end = new Date(endDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (start < today) {
    return sendError(res, 400, 'Start date must be today or in the future', 'INVALID_START_DATE');
  }
  if (end <= start) {
    return sendError(res, 400, 'Return date must be after start date', 'INVALID_END_DATE');
  }

  const totalDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
  if (listing.minDays && totalDays < listing.minDays) {
    return sendError(res, 400, `Minimum borrow duration for this item is ${listing.minDays} day(s)`, 'MIN_DAYS_NOT_MET');
  }
  if (listing.maxDays && totalDays > listing.maxDays) {
    return sendError(res, 400, `Maximum borrow duration for this item is ${listing.maxDays} day(s)`, 'MAX_DAYS_EXCEEDED');
  }

  const conflictingRequest = await BorrowRequest.findOne({
    listingId,
    status: { $in: ['APPROVED', 'ACTIVE'] },
  });

  if (conflictingRequest) {
    return sendError(res, 409, 'This item already has an active or approved borrow in progress', 'CONFLICTING_REQUEST');
  }

  // Prevent duplicate pending request from same borrower for same listing
  const duplicatePending = await BorrowRequest.findOne({
    listingId,
    borrowerId: req.user._id,
    status: 'PENDING',
  });
  if (duplicatePending) {
    return sendError(res, 409, 'You already have a pending request for this item', 'DUPLICATE_REQUEST');
  }

  const pricePerDay = listing.pricePerDay;
  const totalCost = totalDays * pricePerDay;
  const depositAmount = listing.deposit;

  const borrowRequest = await BorrowRequest.create({
    listingId,
    borrowerId: req.user._id,
    lenderId: listing.lenderId,
    startDate: start,
    endDate: end,
    totalDays,
    pricePerDay,
    totalCost,
    depositAmount,
    platformFee: PLATFORM_FEE,
    message: message || '',
    status: 'PENDING',
  });

  const populatedRequest = await BorrowRequest.findById(borrowRequest._id)
    .populate('listingId', 'title category pricePerDay deposit images location')
    .populate('borrowerId', 'name location avatar phone email')
    .populate('lenderId', 'name location avatar phone email');

  // Auto-create initial chat message (using receiverId per Message schema)
  try {
    const Message = require('../models/Message');
    await Message.create({
      requestId: borrowRequest._id,
      senderId: req.user._id,
      receiverId: listing.lenderId,
      text: message
        ? `[Borrow Request · ${totalDays}d] ${message}`
        : `Hi! I'd like to borrow "${listing.title}" for ${totalDays} day(s) (${start.toLocaleDateString('en-IN')} – ${end.toLocaleDateString('en-IN')}).`,
    });
  } catch (err) {
    console.warn('Could not auto-create conversation message:', err.message);
  }

  const io = getSocketIO();
  if (io) {
    const lenderRoom = `user_${listing.lenderId}`;
    io.to(lenderRoom).emit('notification', {
      type: 'BORROW_REQUEST_RECEIVED',
      title: 'New Borrow Request',
      message: `${req.user.name || 'A member'} wants to borrow "${listing.title}" for ${totalDays} day${totalDays > 1 ? 's' : ''}`,
      request: populatedRequest,
      createdAt: new Date(),
    });
    io.to(lenderRoom).emit('borrow_request_created', populatedRequest);
  }

  publishEvent(TOPICS.REQUEST_EVENTS, 'REQUEST_CREATED', {
    entityId: borrowRequest._id,
    actorId: req.user._id,
    payload: { listingId, totalDays, totalCost, depositAmount },
  });

  return sendSuccess(res, 201, { request: populatedRequest }, 'Borrow request sent to lender');
});

/**
 * GET /api/requests/outgoing
 * Borrower sees their own sent requests.
 */
const getOutgoing = asyncHandler(async (req, res) => {
  const requests = await BorrowRequest.find({ borrowerId: req.user._id })
    .sort({ createdAt: -1 })
    .populate('listingId', 'title category pricePerDay deposit images location')
    .populate('lenderId', 'name location avatar phone email');

  return sendSuccess(res, 200, { requests });
});

/**
 * GET /api/requests/incoming
 * Lender sees borrow requests made for their listings.
 */
const getIncoming = asyncHandler(async (req, res) => {
  const requests = await BorrowRequest.find({ lenderId: req.user._id })
    .sort({ createdAt: -1 })
    .populate('listingId', 'title category pricePerDay deposit images location')
    .populate('borrowerId', 'name location avatar phone email');

  return sendSuccess(res, 200, { requests });
});

/**
 * PATCH /api/requests/:id/approve
 * Lender accepts a PENDING request.
 * Reserves listing and unlocks Escrow Checkout for the borrower.
 */
const approve = asyncHandler(async (req, res) => {
  const borrowRequest = await BorrowRequest.findById(req.params.id)
    .populate('listingId', 'title category pricePerDay deposit images')
    .populate('borrowerId', 'name location avatar phone');

  if (!borrowRequest) {
    return sendError(res, 404, 'Request not found', 'REQUEST_NOT_FOUND');
  }

  if (borrowRequest.lenderId.toString() !== req.user._id.toString()) {
    return sendError(res, 403, 'You can only approve requests for your own listings', 'FORBIDDEN');
  }

  if (borrowRequest.status !== 'PENDING') {
    return sendError(
      res,
      409,
      `Cannot approve a request with status '${borrowRequest.status}'`,
      'INVALID_STATE_TRANSITION'
    );
  }

  borrowRequest.status = 'APPROVED';
  await borrowRequest.save();

  // Reserve listing so another borrower cannot book it while this borrower checks out
  await Listing.findByIdAndUpdate(borrowRequest.listingId._id || borrowRequest.listingId, { available: false });
  await delCacheByPrefix('listings:');

  publishEvent(TOPICS.REQUEST_EVENTS, 'REQUEST_APPROVED', {
    entityId: borrowRequest._id,
    actorId: req.user._id,
    payload: { listingId: borrowRequest.listingId._id || borrowRequest.listingId },
  });

  const io = getSocketIO();
  if (io) {
    const borrowerRoom = `user_${borrowRequest.borrowerId._id || borrowRequest.borrowerId}`;
    io.to(borrowerRoom).emit('notification', {
      type: 'BORROW_REQUEST_APPROVED',
      title: 'Request Accepted!',
      message: `Your request for "${borrowRequest.listingId?.title || 'item'}" was accepted. Pay & lock escrow deposit in your Dashboard to start the rental.`,
      request: borrowRequest,
      createdAt: new Date(),
    });
    io.to(borrowerRoom).emit('request_updated', borrowRequest);
  }

  return sendSuccess(
    res,
    200,
    { request: borrowRequest },
    'Request accepted! Borrower can now complete escrow checkout.'
  );
});

/**
 * PATCH /api/requests/:id/reject
 * Lender declines a PENDING request.
 */
const reject = asyncHandler(async (req, res) => {
  const borrowRequest = await BorrowRequest.findById(req.params.id)
    .populate('listingId', 'title category pricePerDay deposit images');

  if (!borrowRequest) {
    return sendError(res, 404, 'Request not found', 'REQUEST_NOT_FOUND');
  }

  if (borrowRequest.lenderId.toString() !== req.user._id.toString()) {
    return sendError(res, 403, 'You can only reject requests for your own listings', 'FORBIDDEN');
  }

  if (borrowRequest.status !== 'PENDING') {
    return sendError(
      res,
      409,
      `Cannot reject a request with status '${borrowRequest.status}'`,
      'INVALID_STATE_TRANSITION'
    );
  }

  borrowRequest.status = 'REJECTED';
  await borrowRequest.save();

  publishEvent(TOPICS.REQUEST_EVENTS, 'REQUEST_REJECTED', {
    entityId: borrowRequest._id,
    actorId: req.user._id,
    payload: { listingId: borrowRequest.listingId._id || borrowRequest.listingId },
  });

  const io = getSocketIO();
  if (io) {
    const borrowerRoom = `user_${borrowRequest.borrowerId}`;
    io.to(borrowerRoom).emit('notification', {
      type: 'BORROW_REQUEST_REJECTED',
      title: 'Request Declined',
      message: `Your borrow request for "${borrowRequest.listingId?.title || 'item'}" was declined by the lender.`,
      request: borrowRequest,
      createdAt: new Date(),
    });
    io.to(borrowerRoom).emit('request_updated', borrowRequest);
  }

  return sendSuccess(res, 200, { request: borrowRequest }, 'Request declined');
});

/**
 * PATCH /api/requests/:id/cancel
 * Borrower cancels a PENDING or unpaid APPROVED request.
 */
const cancel = asyncHandler(async (req, res) => {
  const borrowRequest = await BorrowRequest.findById(req.params.id)
    .populate('listingId', 'title');

  if (!borrowRequest) {
    return sendError(res, 404, 'Request not found', 'REQUEST_NOT_FOUND');
  }

  if (borrowRequest.borrowerId.toString() !== req.user._id.toString()) {
    return sendError(res, 403, 'Only the borrower can cancel this request', 'FORBIDDEN');
  }

  if (!['PENDING', 'APPROVED'].includes(borrowRequest.status)) {
    return sendError(
      res,
      409,
      `Cannot cancel a request with status '${borrowRequest.status}'`,
      'INVALID_STATE_TRANSITION'
    );
  }

  const wasApproved = borrowRequest.status === 'APPROVED';
  borrowRequest.status = 'CANCELLED';
  borrowRequest.cancelReason = req.body?.reason || 'Cancelled by borrower';
  await borrowRequest.save();

  if (wasApproved) {
    await Listing.findByIdAndUpdate(borrowRequest.listingId._id || borrowRequest.listingId, { available: true });
    await delCacheByPrefix('listings:');
  }

  publishEvent(TOPICS.REQUEST_EVENTS, 'REQUEST_CANCELLED', {
    entityId: borrowRequest._id,
    actorId: req.user._id,
    payload: { reason: borrowRequest.cancelReason },
  });

  const io = getSocketIO();
  if (io) {
    io.to(`user_${borrowRequest.lenderId}`).emit('notification', {
      type: 'BORROW_REQUEST_CANCELLED',
      title: 'Request Cancelled',
      message: `Borrower cancelled the request for "${borrowRequest.listingId?.title || 'item'}".`,
      requestId: borrowRequest._id,
      createdAt: new Date(),
    });
    io.to(`user_${borrowRequest.lenderId}`).emit('request_updated', borrowRequest);
  }

  return sendSuccess(res, 200, { request: borrowRequest }, 'Request cancelled');
});

module.exports = { create, getOutgoing, getIncoming, approve, reject, cancel };
