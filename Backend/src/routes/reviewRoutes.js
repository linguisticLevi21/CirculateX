const express = require('express');
const { protect } = require('../middleware/auth');
const { createReview, getUserReviews, getListingReviews } = require('../controllers/reviewController');

const router = express.Router();

router.post('/', protect, createReview);
router.get('/user/:userId', getUserReviews);
router.get('/listing/:listingId', getListingReviews);

module.exports = router;
