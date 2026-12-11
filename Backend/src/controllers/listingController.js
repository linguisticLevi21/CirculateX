/**
 * controllers/listingController.js
 *
 * Handles all CRUD operations for listings.
 *
 * KEY PATTERNS:
 *
 * 1. Authorization check (not just authentication):
 *    auth middleware ensures the user is logged in (authentication).
 *    The controller checks the user OWNS the listing (authorization).
 *    These are separate concerns. Auth middleware can't do the ownership
 *    check because it doesn't know which listing is being requested.
 *
 * 2. Pagination on getAll:
 *    We don't return all listings in one response — that would break for
 *    thousands of listings. We use page + limit to paginate results.
 *
 * 3. Partial update (PATCH vs PUT):
 *    PATCH: update only the provided fields
 *    PUT: replace the entire resource
 *    We use PATCH because lenders should be able to update just the
 *    price without re-sending the entire listing object.
 *
 * 4. Cannot delete active listings:
 *    If a listing has an APPROVED or ACTIVE borrow request, deleting it
 *    would create orphaned records. We prevent this.
 */

const Listing = require('../models/Listing');
const BorrowRequest = require('../models/BorrowRequest');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendError } = require('../utils/response');
const { validationResult } = require('express-validator');
const { getCache, setCache, delCacheByPrefix } = require('../config/redis');

/**
 * GET /api/listings
 * Public — browse all listings with search, filter, sort, pagination (Redis cached).
 */
const getAll = asyncHandler(async (req, res) => {
  const cacheKey = `listings:${JSON.stringify(req.query)}`;
  const cached = await getCache(cacheKey);
  if (cached) {
    res.set('X-Cache', 'HIT');
    return sendSuccess(res, 200, cached);
  }

  const {
    search,
    category,
    available,
    minPrice,
    maxPrice,
    sort = 'newest',
    page = 1,
    limit = 24,
  } = req.query;

  const query = {};

  if (search && search.trim()) {
    const term = search.trim();
    query.$or = [
      { title: { $regex: term, $options: 'i' } },
      { description: { $regex: term, $options: 'i' } },
      { category: { $regex: term, $options: 'i' } },
      { location: { $regex: term, $options: 'i' } },
    ];
  }

  if (category && category !== 'All') {
    query.category = category;
  }

  if (available !== undefined) {
    query.available = available === 'true';
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    query.pricePerDay = {};
    if (minPrice !== undefined && !Number.isNaN(Number(minPrice))) {
      query.pricePerDay.$gte = Number(minPrice);
    }
    if (maxPrice !== undefined && !Number.isNaN(Number(maxPrice))) {
      query.pricePerDay.$lte = Number(maxPrice);
    }
  }

  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    'price-asc': { pricePerDay: 1 },
    'price-desc': { pricePerDay: -1 },
    rating: { rating: -1, totalLends: -1 },
  };
  const sortOption = sortMap[sort] || sortMap.newest;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 24));
  const skip = (pageNum - 1) * limitNum;

  const [listings, total] = await Promise.all([
    Listing.find(query)
      .sort(sortOption)
      .skip(skip)
      .limit(limitNum)
      .populate('lenderId', 'name location avatar'),
    Listing.countDocuments(query),
  ]);

  const payload = {
    listings,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    },
  };

  await setCache(cacheKey, payload, 60);
  res.set('X-Cache', 'MISS');
  return sendSuccess(res, 200, payload);
});

/**
 * GET /api/listings/my
 * Protected — returns listings owned by the logged-in user.
 * IMPORTANT: This route must be registered BEFORE /api/listings/:id
 * in the router, otherwise Express will try to match 'my' as an ObjectId.
 */
const getMy = asyncHandler(async (req, res) => {
  const listings = await Listing.find({ lenderId: req.user._id })
    .sort({ createdAt: -1 });

  return sendSuccess(res, 200, { listings });
});

/**
 * GET /api/listings/:id
 * Public — get a single listing with full lender details.
 */
const getOne = asyncHandler(async (req, res) => {
  const listing = await Listing.findById(req.params.id)
    .populate('lenderId', 'name location avatar createdAt');

  if (!listing) {
    return sendError(res, 404, 'Listing not found', 'LISTING_NOT_FOUND');
  }

  return sendSuccess(res, 200, { listing });
});

/**
 * POST /api/listings
 * Protected — create a new listing.
 */
const create = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendError(res, 400, errors.array()[0].msg, 'VALIDATION_ERROR');
  }

  const {
    title,
    description,
    category,
    condition = 'Good',
    pricePerDay,
    deposit,
    minDays = 1,
    maxDays = 30,
    location,
    images = [],
  } = req.body;

  const parsedMinDays = Math.max(1, Number(minDays) || 1);
  const parsedMaxDays = Math.max(parsedMinDays, Number(maxDays) || 30);

  const listing = await Listing.create({
    title,
    description,
    category,
    condition,
    pricePerDay: Number(pricePerDay),
    deposit: Number(deposit),
    minDays: parsedMinDays,
    maxDays: parsedMaxDays,
    images: Array.isArray(images) ? images : [],
    location: location || req.user.location || null,
    lenderId: req.user._id,
  });

  await delCacheByPrefix('listings:');
  return sendSuccess(res, 201, { listing }, 'Listing created successfully');
});

/**
 * PATCH /api/listings/:id
 * Protected — update own listing (partial update).
 */
const update = asyncHandler(async (req, res) => {
  const listing = await Listing.findById(req.params.id);

  if (!listing) {
    return sendError(res, 404, 'Listing not found', 'LISTING_NOT_FOUND');
  }

  if (listing.lenderId.toString() !== req.user._id.toString()) {
    return sendError(res, 403, 'You can only edit your own listings', 'FORBIDDEN');
  }

  const allowedFields = ['title', 'description', 'category', 'condition', 'pricePerDay', 'deposit', 'minDays', 'maxDays', 'location', 'images', 'available'];
  const updates = {};
  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  });

  const updatedListing = await Listing.findByIdAndUpdate(
    req.params.id,
    updates,
    { new: true, runValidators: true }
  );

  await delCacheByPrefix('listings:');
  return sendSuccess(res, 200, { listing: updatedListing }, 'Listing updated');
});

/**
 * DELETE /api/listings/:id
 * Protected — delete own listing.
 *
 * BUSINESS RULE: Cannot delete if there's an active/approved borrow request.
 * Deleting an active listing would create orphaned BorrowRequest records
 * and confuse the borrower and lender.
 */
const remove = asyncHandler(async (req, res) => {
  const listing = await Listing.findById(req.params.id);

  if (!listing) {
    return sendError(res, 404, 'Listing not found', 'LISTING_NOT_FOUND');
  }

  if (listing.lenderId.toString() !== req.user._id.toString()) {
    return sendError(res, 403, 'You can only delete your own listings', 'FORBIDDEN');
  }

  // Check for active/approved requests
  const activeRequest = await BorrowRequest.findOne({
    listingId: listing._id,
    status: { $in: ['APPROVED', 'ACTIVE'] },
  });

  if (activeRequest) {
    return sendError(
      res,
      409,
      'Cannot delete a listing with an active borrow request',
      'LISTING_HAS_ACTIVE_REQUEST'
    );
  }

  await listing.deleteOne();
  await delCacheByPrefix('listings:');

  return sendSuccess(res, 200, null, 'Listing deleted successfully');
});

/**
 * GET /api/listings/nearby?lat=12.9&lng=77.6&radius=5000
 * Public — find available listings within `radius` meters using $geoNear.
 *
 * Requires the 2dsphere index on `coordinates` field.
 * Listings without coordinates are excluded automatically.
 */
const getNearby = asyncHandler(async (req, res) => {
  const { lat, lng, radius = 5000, limit = 20 } = req.query;

  if (!lat || !lng) {
    return sendError(res, 400, 'lat and lng query parameters are required', 'VALIDATION_ERROR');
  }

  const latitude  = parseFloat(lat);
  const longitude = parseFloat(lng);
  const radiusM   = Math.min(50000, Math.max(100, parseInt(radius, 10)));
  const limitNum  = Math.min(50, Math.max(1, parseInt(limit, 10)));

  const listings = await Listing.aggregate([
    {
      $geoNear: {
        near: { type: 'Point', coordinates: [longitude, latitude] },
        distanceField: 'distanceMeters',
        maxDistance: radiusM,
        spherical: true,
        query: { available: true },
      },
    },
    { $limit: limitNum },
    {
      $lookup: {
        from: 'users',
        localField: 'lenderId',
        foreignField: '_id',
        as: 'lenderInfo',
        pipeline: [{ $project: { name: 1, location: 1, avatar: 1 } }],
      },
    },
    { $unwind: { path: '$lenderInfo', preserveNullAndEmpty: true } },
    {
      $addFields: {
        distanceKm: { $round: [{ $divide: ['$distanceMeters', 1000] }, 1] },
      },
    },
  ]);

  return sendSuccess(res, 200, {
    listings,
    total: listings.length,
    searchCenter: { lat: latitude, lng: longitude },
    radiusKm: radiusM / 1000,
  });
});

module.exports = { getAll, getMy, getOne, create, update, remove, getNearby };

