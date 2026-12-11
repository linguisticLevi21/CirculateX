/**
 * agent/tools.js
 *
 * MCP-compatible tool registry for CirculateX Copilot.
 * Each tool has a name, description, JSON schema, and executable handler
 * backed directly by MongoDB models.
 */

const Listing = require('../models/Listing');
const BorrowRequest = require('../models/BorrowRequest');
const EscrowTransaction = require('../models/EscrowTransaction');
const Dispute = require('../models/Dispute');
const Message = require('../models/Message');

const PLATFORM_FEE = 49;

const TOOL_DEFINITIONS = [
  {
    name: 'search_listings',
    description: 'Search marketplace listings by keyword, category, and max daily budget.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string' },
        category: { type: 'string' },
        maxPricePerDay: { type: 'number' },
        availableOnly: { type: 'boolean' },
      },
    },
  },
  {
    name: 'calculate_rental_quote',
    description: 'Calculate exact day-based rental cost, refundable deposit, shield fee, and total checkout.',
    parameters: {
      type: 'object',
      properties: {
        listingId: { type: 'string' },
        days: { type: 'number' },
      },
      required: ['listingId', 'days'],
    },
  },
  {
    name: 'get_my_requests',
    description: 'Fetch active incoming and outgoing borrow requests for the signed-in user.',
    parameters: { type: 'object', properties: {} },
  },
  {
    name: 'triage_dispute',
    description: 'Summarize chat messages, rental details, and deposit claims for a disputed borrow request.',
    parameters: {
      type: 'object',
      properties: { requestId: { type: 'string' } },
      required: ['requestId'],
    },
  },
];

const searchListingsTool = async ({ query = '', category, maxPricePerDay, availableOnly = true }) => {
  const filter = {};
  if (availableOnly) filter.available = true;
  if (category && category !== 'All') filter.category = category;
  if (maxPricePerDay && !Number.isNaN(Number(maxPricePerDay))) {
    filter.pricePerDay = { $lte: Number(maxPricePerDay) };
  }

  const trimmed = (query || '').trim();
  if (trimmed) {
    const terms = trimmed.split(/\s+/).filter((t) => t.length >= 2);
    if (terms.length > 0) {
      filter.$or = terms.flatMap((t) => [
        { title: { $regex: t, $options: 'i' } },
        { description: { $regex: t, $options: 'i' } },
        { category: { $regex: t, $options: 'i' } },
        { location: { $regex: t, $options: 'i' } },
      ]);
    }
  }

  const listings = await Listing.find(filter)
    .sort({ rating: -1, createdAt: -1 })
    .limit(5)
    .populate('lenderId', 'name location');

  return listings.map((l) => ({
    _id: String(l._id),
    title: l.title,
    category: l.category,
    condition: l.condition || 'Good',
    pricePerDay: l.pricePerDay,
    deposit: l.deposit,
    minDays: l.minDays || 1,
    maxDays: l.maxDays || 30,
    location: l.location || 'Local pickup',
    lenderName: l.lenderId?.name || 'Lender',
    lenderId: String(l.lenderId?._id || l.lenderId),
    available: l.available,
  }));
};

const calculateRentalQuoteTool = async ({ listingId, days = 1 }) => {
  const listing = await Listing.findById(listingId);
  if (!listing) throw new Error('Listing not found');

  const safeDays = Math.max(listing.minDays || 1, Math.min(listing.maxDays || 30, Number(days) || 1));
  const rentalCost = safeDays * listing.pricePerDay;
  const deposit = listing.deposit;
  const totalPayable = rentalCost + deposit + PLATFORM_FEE;

  return {
    listingId: String(listing._id),
    title: listing.title,
    days: safeDays,
    pricePerDay: listing.pricePerDay,
    rentalCost,
    deposit,
    platformFee: PLATFORM_FEE,
    totalPayable,
  };
};

const getMyRequestsTool = async ({ userId }) => {
  if (!userId) return { incoming: [], outgoing: [] };

  const [incoming, outgoing] = await Promise.all([
    BorrowRequest.find({ lenderId: userId })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('listingId', 'title')
      .populate('borrowerId', 'name'),
    BorrowRequest.find({ borrowerId: userId })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('listingId', 'title')
      .populate('lenderId', 'name'),
  ]);

  return {
    incoming: incoming.map((r) => ({
      id: String(r._id),
      item: r.listingId?.title || 'Item',
      borrower: r.borrowerId?.name || 'Borrower',
      days: r.totalDays,
      totalCost: r.totalCost,
      status: r.status,
    })),
    outgoing: outgoing.map((r) => ({
      id: String(r._id),
      item: r.listingId?.title || 'Item',
      lender: r.lenderId?.name || 'Lender',
      days: r.totalDays,
      totalCost: r.totalCost,
      deposit: r.depositAmount,
      status: r.status,
    })),
  };
};

const triageDisputeTool = async ({ requestId, userId }) => {
  const request = await BorrowRequest.findById(requestId)
    .populate('listingId', 'title pricePerDay deposit')
    .populate('borrowerId', 'name')
    .populate('lenderId', 'name');

  if (!request) throw new Error('Request not found');

  const uid = String(userId);
  if (String(request.borrowerId._id) !== uid && String(request.lenderId._id) !== uid) {
    throw new Error('Unauthorized to triage this dispute');
  }

  const [escrow, dispute, messages] = await Promise.all([
    EscrowTransaction.findOne({ requestId }),
    Dispute.findOne({ requestId }).sort({ createdAt: -1 }),
    Message.find({ requestId }).sort({ createdAt: -1 }).limit(10).populate('senderId', 'name'),
  ]);

  const depositHeld = escrow?.amount ?? request.depositAmount;
  const claimedDeduction = escrow?.deductedAmount ?? depositHeld;
  const ratio = depositHeld > 0 ? claimedDeduction / depositHeld : 0;

  let suggestedDeduction = 0;
  let recommendation = 'Full refund to borrower if wear is minor.';

  if (ratio >= 0.75) {
    suggestedDeduction = Math.round(depositHeld * 0.5);
    recommendation = 'Claim is high relative to deposit. Recommend 50/50 partial settlement unless repair invoice is provided.';
  } else if (claimedDeduction > 0) {
    suggestedDeduction = claimedDeduction;
    recommendation = 'Claimed deduction is proportional; settle with documented repair amount and refund the rest.';
  }

  return {
    requestId: String(request._id),
    itemTitle: request.listingId?.title || 'Item',
    rentalDays: request.totalDays,
    rentalCost: request.totalCost,
    depositHeld,
    claimedDeduction,
    disputeReason: dispute?.description || escrow?.notes || 'No formal description logged',
    recentMessagesCount: messages.length,
    recentChatSummary: messages
      .slice(0, 4)
      .reverse()
      .map((m) => `${m.senderId?.name || 'User'}: ${m.text}`),
    suggestedDeduction,
    suggestedRefund: Math.max(0, depositHeld - suggestedDeduction),
    recommendation,
  };
};

module.exports = {
  TOOL_DEFINITIONS,
  searchListingsTool,
  calculateRentalQuoteTool,
  getMyRequestsTool,
  triageDisputeTool,
};
