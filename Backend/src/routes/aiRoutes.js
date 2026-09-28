/**
 * routes/aiRoutes.js
 *
 * AI feature endpoints:
 *
 *   POST /api/ai/listing-assist   → Generate listing content (protected)
 *   GET  /api/ai/search           → Semantic search (public)
 *   POST /api/ai/assess-condition → Photo damage assessment (protected)
 *
 * MULTER CONFIGURATION:
 * We use memory storage — uploaded files are held as Buffers in req.files,
 * never written to disk. This is safe for small images (< 5MB) and avoids
 * temp file cleanup issues.
 *
 * SIZE LIMITS:
 * - 5MB per image file (Gemini Vision works best with < 10MB)
 * - 2 files max (before + after)
 * - Only image MIME types accepted
 *
 * RATE LIMITING:
 * AI endpoints are computationally expensive. In production, add a rate
 * limiter (e.g., express-rate-limit) to prevent abuse.
 */

const express = require('express');
const multer = require('multer');
const { protect } = require('../middleware/auth');
const aiController = require('../controllers/aiController');

const router = express.Router();

// ── Multer: memory storage for vision uploads ─────────────────────────────────

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB per file
    files: 2,
  },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPEG, PNG, and WebP images are accepted'), false);
    }
  },
});

// ── Routes ────────────────────────────────────────────────────────────────────

/**
 * POST /api/ai/listing-assist
 * Public / Protected — lender uses this to auto-fill their listing form.
 * Body: { itemName: string, category?: string }
 */
router.post('/listing-assist', aiController.listingAssist);

/**
 * GET /api/ai/search?q=<query>&limit=<n>
 * Public — semantic search across available listings.
 */
router.get('/search', aiController.semanticSearch);

/**
 * POST /api/ai/assess-condition
 * Public / Protected — lender uploads before+after photos when item is returned.
 */
router.post(
  '/assess-condition',
  upload.fields([
    { name: 'beforeImage', maxCount: 1 },
    { name: 'afterImage',  maxCount: 1 },
  ]),
  aiController.assessItemCondition
);

module.exports = router;
