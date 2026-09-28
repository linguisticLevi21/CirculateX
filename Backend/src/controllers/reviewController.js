/**
 * controllers/reviewController.js
 *
 * POST /api/reviews       — submit a review after a completed borrow
 * GET  /api/reviews/:userId — get all reviews for a user (public profile)
 * GET  /api/reviews/listing/:listingId — get reviews for a listing
 */

const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendError } = require('../utils/response');
const Review = require('../models/Review');
const BorrowRequest = require('../models/BorrowRequest');

// POST /api/reviews
const createReview = asyncHandler(async (req, res) => {
  const { requestId, rating, comment } = req.body;

  if (!requestId || !rating) {
    return sendError(res, 400, 'requestId and rating are required', 'VALIDATION_ERROR');
  }
  if (rating < 1 || rating > 5) {
    return sendError(res, 400, 'Rating must be between 1 and 5', 'VALIDATION_ERROR');
  }

  const request = await BorrowRequest.findById(requestId).populate('listingId', 'lenderId');
  if (!request) return sendError(res, 404, 'Borrow request not found', 'NOT_FOUND');

  if (request.status !== 'RETURNED' && request.status !== 'COMPLETED') {
    return sendError(res, 409, 'You can only review a completed borrow', 'INVALID_STATE');
  }

  const isBorrower = request.borrowerId.toString() === req.user._id.toString();
  const isLender   = request.lenderId.toString()  === req.user._id.toString();
  if (!isBorrower && !isLender) {
    return sendError(res, 403, 'Only parties of this request can leave a review', 'FORBIDDEN');
  }

  const reviewType    = isBorrower ? 'lender_review' : 'borrower_review';
  const revieweeId    = isBorrower ? request.lenderId : request.borrowerId;

  // Prevent duplicate
  const existing = await Review.findOne({ requestId, reviewerId: req.user._id });
  if (existing) return sendError(res, 409, 'You have already reviewed this transaction', 'ALREADY_REVIEWED');

  const review = await Review.create({
    requestId,
    listingId: request.listingId._id || request.listingId,
    reviewerId: req.user._id,
    revieweeId,
    type: reviewType,
    rating: Number(rating),
    comment: comment || '',
  });

  return sendSuccess(res, 201, review, 'Review submitted successfully');
});

// GET /api/reviews/user/:userId
const getUserReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ revieweeId: req.params.userId })
    .populate('reviewerId', 'name avatar')
    .populate('listingId', 'title category')
    .sort({ createdAt: -1 })
    .limit(50);

  const avgRating = reviews.length
    ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10
    : null;

  return sendSuccess(res, 200, { reviews, avgRating, total: reviews.length });
});

// GET /api/reviews/listing/:listingId
const getListingReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ listingId: req.params.listingId, type: 'lender_review' })
    .populate('reviewerId', 'name avatar')
    .sort({ createdAt: -1 });

  return sendSuccess(res, 200, { reviews, total: reviews.length });
});

module.exports = { createReview, getUserReviews, getListingReviews };
