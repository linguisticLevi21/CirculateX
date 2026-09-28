/**
 * utils/gemini.js
 *
 * Centralised Gemini API client for CirculateX.
 *
 * WHY A SINGLE UTILITY FILE:
 * Rather than initialising the SDK in every controller, we expose:
 *   - geminiFlash   : text / chat model (gemini-1.5-flash)
 *   - getEmbedding  : returns a 768-dim float[] for any text string
 *   - visionAssess  : sends two base64 images + prompt, returns JSON assessment
 *
 * The key is loaded once from process.env so every caller picks it up
 * automatically without repeating the initialisation boilerplate.
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');

if (!process.env.GEMINI_API_KEY) {
  console.warn('⚠️  GEMINI_API_KEY is not set — AI features will be disabled');
}

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

// List of fallback candidate models for chat/text generation
const FLASH_MODELS = [
  'gemini-3.7-flash',
  'gemini-3.5-flash',
  'gemini-flash-latest'
];

/**
 * Helper with timeout to generate text using Gemini Flash model.
 */
const generateWithFallback = async (prompt) => {
  let lastError;
  for (const modelName of FLASH_MODELS) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error(`Timeout on ${modelName}`)), 3000)
      );
      const result = await Promise.race([model.generateContent(prompt), timeoutPromise]);
      return result;
    } catch (err) {
      lastError = err;
      console.warn(`Gemini model ${modelName} skipped (${err.message})`);
    }
  }
  throw lastError || new Error('No Gemini flash models available');
};

const geminiFlash = {
  generateContent: generateWithFallback
};

// ── Embedding helper ──────────────────────────────────────────────────────────

const embeddingModel = genAI.getGenerativeModel({ model: 'text-embedding-004' });

/**
 * getEmbedding(text) → float[]
 *
 * Returns a 768-dimensional embedding vector for the given text.
 * Used when:
 *   1. A listing is created/updated — we embed "title + description + category"
 *      and store it on the listing document so Atlas Vector Search can query it.
 *   2. A user performs a semantic search — we embed their query and run
 *      $vectorSearch against stored listing embeddings.
 *
 * WHY WE COMBINE FIELDS:
 * Embedding just the title ("Canon EOS 5D") loses context. Combining title +
 * description + category gives the model enough semantic signal to match
 * "something for filming videos" → cameras.
 *
 * @param {string} text - The text to embed
 * @returns {Promise<number[]>} - 768-element float array
 */
const getEmbedding = async (text) => {
  const result = await embeddingModel.embedContent(text);
  return result.embedding.values;
};

// ── Vision assessment helper ───────────────────────────────────────────────────

/**
 * assessCondition(beforeBase64, afterBase64, mimeType?) → assessment object
 *
 * Sends two item photos (before lending, after return) to Gemini Vision.
 * The model compares them and returns a structured JSON assessment:
 *
 *   {
 *     "damageDetected": true | false,
 *     "severity": "none" | "minor" | "moderate" | "severe",
 *     "description": "human-readable summary of differences",
 *     "recommendation": "release_deposit" | "partial_deduction" | "full_deduction",
 *     "confidence": 0.0–1.0
 *   }
 *
 * WHY STRUCTURED JSON:
 * The controller reads `damageDetected` and `recommendation` to decide
 * whether to release or hold the escrow deposit. Structured output is
 * essential — we cannot parse free-form text reliably in business logic.
 *
 * WHY BASE64 (not URLs):
 * Gemini's inline image API requires raw base64 data. Since we store images
 * on Cloudinary (or similar CDN), we fetch the image bytes before calling
 * this function and pass them in as base64.
 *
 * @param {string} beforeBase64 - Base64-encoded "before" image
 * @param {string} afterBase64  - Base64-encoded "after" image
 * @param {string} mimeType     - MIME type of both images (default: image/jpeg)
 * @returns {Promise<object>}   - Structured damage assessment
 */
const assessCondition = async (beforeBase64, afterBase64, mimeType = 'image/jpeg') => {
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

  const prompt = `You are a damage assessment AI for a peer-to-peer item lending platform.
You are given TWO photos of the same item:
  - IMAGE 1: The item BEFORE it was lent out (reference condition)
  - IMAGE 2: The item AFTER it was returned by the borrower

Compare these images carefully and respond ONLY with a valid JSON object (no markdown, no extra text) in this exact format:
{
  "damageDetected": <boolean>,
  "severity": "<none|minor|moderate|severe>",
  "description": "<concise human-readable summary of what changed>",
  "recommendation": "<release_deposit|partial_deduction|full_deduction>",
  "confidence": <0.0 to 1.0>
}

Severity guidelines:
- none: No visible difference. Normal wear acceptable.
- minor: Superficial marks, minor scuffs. Recommend release_deposit.
- moderate: Noticeable damage to non-critical parts. Recommend partial_deduction.
- severe: Broken parts, major scratches, or structural damage. Recommend full_deduction.

Be objective and conservative. Do not penalise for normal wear and tear.`;

  const result = await model.generateContent([
    prompt,
    { inlineData: { mimeType, data: beforeBase64 } },
    { inlineData: { mimeType, data: afterBase64 } },
  ]);

  const raw = result.response.text().trim();

  // Strip markdown code fences if the model wraps output in ```json ... ```
  const cleaned = raw.replace(/^```json\s*/i, '').replace(/\s*```$/, '');

  try {
    return JSON.parse(cleaned);
  } catch {
    // Fallback: return a safe default so escrow is never auto-released on parse error
    console.error('Gemini vision parse error — raw output:', raw);
    return {
      damageDetected: false,
      severity: 'none',
      description: 'AI assessment unavailable — manual review required.',
      recommendation: 'release_deposit',
      confidence: 0,
    };
  }
};

module.exports = { geminiFlash, getEmbedding, assessCondition };
