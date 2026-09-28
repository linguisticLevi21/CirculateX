/**
 * models/Review.js
 *
 * A Review is created after a BorrowRequest reaches status RETURNED.
 * Either party (borrower OR lender) can leave a review for the other.
 *
 * Design:
 *  - reviewerId  : who wrote the review
 *  - revieweeId  : who received the review (the other party)
 *  - requestId   : the completed BorrowRequest this review is tied to
 *  - rating      : 1-5 stars
 *  - comment     : optional text
 *
 * On save, a post-hook updates the Listing's cached rating + ratingCount.
 */

const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    requestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BorrowRequest',
      required: true,
    },
    listingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
      required: true,
    },
    reviewerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    revieweeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // 'lender_review' = borrower reviewed the lender/item
    // 'borrower_review' = lender reviewed the borrower
    type: {
      type: String,
      enum: ['lender_review', 'borrower_review'],
      required: true,
    },
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: [1, 'Rating must be at least 1'],
      max: [5, 'Rating cannot exceed 5'],
    },
    comment: {
      type: String,
      trim: true,
      maxlength: [500, 'Review comment cannot exceed 500 characters'],
      default: '',
    },
  },
  { timestamps: true }
);

// Prevent duplicate reviews per requestId+reviewerId combination
reviewSchema.index({ requestId: 1, reviewerId: 1 }, { unique: true });
reviewSchema.index({ revieweeId: 1 });
reviewSchema.index({ listingId: 1 });

// After saving a review, recalculate the Listing's cached rating
reviewSchema.post('save', async function () {
  try {
    const Listing = mongoose.model('Listing');
    // Aggregate all lender_review ratings for this listing
    const stats = await mongoose.model('Review').aggregate([
      { $match: { listingId: this.listingId, type: 'lender_review' } },
      { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    if (stats.length > 0) {
      await Listing.findByIdAndUpdate(this.listingId, {
        rating: Math.round(stats[0].avg * 10) / 10,
        ratingCount: stats[0].count,
      });
    }
  } catch (err) {
    console.warn('Failed to update listing rating cache:', err.message);
  }
});

const Review = mongoose.model('Review', reviewSchema);
module.exports = Review;
