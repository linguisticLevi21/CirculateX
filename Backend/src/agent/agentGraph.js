/**
 * agent/agentGraph.js
 *
 * Lightweight State-Graph Agent (Plan -> Tool Execution -> Response Synthesis).
 * Parses user intent, executes MCP-style tools over live MongoDB state,
 * and returns structured quotes + confirmation actions without mutating state unprompted.
 */

const {
  searchListingsTool,
  calculateRentalQuoteTool,
  getMyRequestsTool,
} = require('./tools');

const CATEGORY_KEYWORDS = {
  Cameras: ['camera', 'dslr', 'sony', 'canon', 'lens', 'tripod', 'gopro', 'photo', 'video', 'shoot'],
  Gaming: ['ps5', 'playstation', 'xbox', 'nintendo', 'switch', 'console', 'controller', 'gaming'],
  Tools: ['drill', 'bosch', 'tool', 'ladder', 'saw', 'wrench', 'diy'],
  Electronics: ['macbook', 'laptop', 'drone', 'projector', 'ipad', 'monitor', 'tech'],
  Music: ['guitar', 'fender', 'keyboard', 'piano', 'mic', 'speaker', 'amp'],
  Outdoor: ['tent', 'camp', 'camping', 'cycle', 'bicycle', 'trek'],
  Books: ['book', 'novel', 'textbook'],
};

function parseIntent(message) {
  const lower = (message || '').toLowerCase();

  // Extract days ("3 days", "for 5 day", "1 week")
  let days = 2;
  const daysMatch = lower.match(/(\d+)\s*(?:day|days|d\b)/);
  const weekMatch = lower.match(/(\d+)\s*(?:week|weeks)/);
  if (daysMatch) days = Math.max(1, Math.min(30, parseInt(daysMatch[1], 10)));
  else if (weekMatch) days = Math.max(1, Math.min(30, parseInt(weekMatch[1], 10) * 7));

  // Extract max daily budget ("under 1000", "below 500", "max 800")
  let maxPricePerDay;
  const budgetMatch = lower.match(/(?:under|below|max|within|less than|upto)\s*₹?\s*(\d+)/);
  if (budgetMatch) maxPricePerDay = parseInt(budgetMatch[1], 10);

  // Detect category
  let detectedCategory;
  for (const [cat, words] of Object.entries(CATEGORY_KEYWORDS)) {
    if (words.some((w) => lower.includes(w))) {
      detectedCategory = cat;
      break;
    }
  }

  // Detect status / dashboard intent
  const isStatusQuery =
    /\b(my request|my borrow|status|pending|incoming|escrow|approved|refund)\b/.test(lower) &&
    !detectedCategory &&
    !budgetMatch;

  // Build search query words stripping filler
  const stopWords = new Set([
    'i', 'want', 'need', 'to', 'borrow', 'rent', 'find', 'me', 'a', 'an', 'the',
    'for', 'days', 'day', 'under', 'below', 'max', 'in', 'with', 'please', 'can', 'you',
  ]);
  const queryTerms = lower
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !stopWords.has(w) && !/^\d+$/.test(w));

  return {
    type: isStatusQuery ? 'ACCOUNT_STATUS' : 'SEARCH_AND_QUOTE',
    days,
    maxPricePerDay,
    category: detectedCategory,
    query: queryTerms.join(' '),
  };
}

/**
 * Runs the multi-step agent graph:
 *   Node 1: Plan intent
 *   Node 2: Execute tools (search_listings + calculate_rental_quote OR get_my_requests)
 *   Node 3: Synthesize structured reply + optional 1-click booking action
 */
async function runCopilotGraph({ message, user }) {
  const trace = [];
  const plan = parseIntent(message);
  trace.push({ step: 'plan', plan });

  if (plan.type === 'ACCOUNT_STATUS') {
    if (!user) {
      return {
        reply: 'Sign in to check your borrow requests, approvals, and escrow balances.',
        toolResults: {},
        trace,
      };
    }

    const requests = await getMyRequestsTool({ userId: user._id });
    trace.push({ step: 'tool:get_my_requests', counts: { incoming: requests.incoming.length, outgoing: requests.outgoing.length } });

    const pendingIn = requests.incoming.filter((r) => r.status === 'PENDING').length;
    const awaitingPay = requests.outgoing.filter((r) => r.status === 'APPROVED').length;
    const activeLoans = requests.outgoing.filter((r) => r.status === 'ACTIVE').length + requests.incoming.filter((r) => r.status === 'ACTIVE').length;

    const replyParts = [
      `Here is your current activity:`,
      `• Incoming requests awaiting your approval: ${pendingIn}`,
      `• Approved borrows ready for escrow payment: ${awaitingPay}`,
      `• Active rentals in escrow: ${activeLoans}`,
    ];

    return {
      reply: replyParts.join('\n'),
      toolResults: { requests },
      trace,
    };
  }

  // Search & Quote path
  let matches = await searchListingsTool({
    query: plan.query,
    category: plan.category,
    maxPricePerDay: plan.maxPricePerDay,
    availableOnly: true,
  });

  // Broaden search if specific keyword + category combo returned 0
  if (matches.length === 0 && plan.category) {
    matches = await searchListingsTool({
      query: '',
      category: plan.category,
      maxPricePerDay: plan.maxPricePerDay,
      availableOnly: true,
    });
  }

  trace.push({ step: 'tool:search_listings', count: matches.length });

  // Filter out user's own listings if logged in
  if (user?._id) {
    matches = matches.filter((m) => String(m.lenderId) !== String(user._id));
  }

  if (matches.length === 0) {
    return {
      reply: `No available items matched that criteria right now. Try adjusting your budget or browse all categories on the Marketplace.`,
      toolResults: { quotes: [] },
      trace,
    };
  }

  const quotes = await Promise.all(
    matches.slice(0, 3).map((m) => calculateRentalQuoteTool({ listingId: m._id, days: plan.days }))
  );
  trace.push({ step: 'tool:calculate_rental_quote', quotedCount: quotes.length });

  const startDate = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  const endDate = new Date(Date.now() + 86400000 * (1 + quotes[0].days)).toISOString().split('T')[0];

  const top = quotes[0];
  const reply = `Found ${quotes.length} available option${quotes.length > 1 ? 's' : ''} for ${plan.days} day(s). Top match: ${top.title} at ₹${top.pricePerDay}/day (₹${top.rentalCost.toLocaleString()} rental + ₹${top.deposit.toLocaleString()} refundable deposit).`;

  return {
    reply,
    toolResults: {
      quotes,
      suggestedDates: { startDate, endDate },
    },
    trace,
  };
}

module.exports = { runCopilotGraph };
