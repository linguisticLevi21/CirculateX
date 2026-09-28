/**
 * scripts/backfillEmbeddings.js
 *
 * One-time script to generate and store vector embeddings for all existing
 * Listing documents that don't yet have an embedding field.
 *
 * RUN THIS ONCE after adding GEMINI_API_KEY to your .env:
 *   node scripts/backfillEmbeddings.js
 *
 * HOW IT WORKS:
 * 1. Connects to MongoDB using MONGODB_URI from .env
 * 2. Finds all listings where embedding is null/undefined
 * 3. In batches of 10, generates embeddings via Gemini text-embedding-004
 * 4. Saves the embedding back to each listing document
 * 5. Reports progress and any failures
 *
 * RATE LIMITING:
 * We pause 1 second between batches to respect Gemini's free-tier rate limit
 * (60 requests per minute). Each batch of 10 uses 10 requests.
 *
 * SAFETY:
 * - Already-embedded listings are skipped (idempotent)
 * - Individual failures don't stop the whole batch
 * - Run it multiple times safely
 */

require('dotenv').config({ path: '../.env' });

const mongoose = require('mongoose');
const { GoogleGenerativeAI } = require('@google/generative-ai');

// ── Validate env ───────────────────────────────────────────────────────────────

if (!process.env.MONGODB_URI) {
  console.error('❌ MONGODB_URI is not set in .env');
  process.exit(1);
}

if (!process.env.GEMINI_API_KEY) {
  console.error('❌ GEMINI_API_KEY is not set in .env');
  process.exit(1);
}

// ── Setup ──────────────────────────────────────────────────────────────────────

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const embeddingModel = genAI.getGenerativeModel({ model: 'text-embedding-004' });

const BATCH_SIZE = 10;
const BATCH_DELAY_MS = 1000; // 1s between batches → ~600 listings/min max

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── Inline Listing schema (minimal — just what we need) ───────────────────────

const listingSchema = new mongoose.Schema({
  title:       String,
  description: String,
  category:    String,
  embedding:   { type: [Number], default: undefined },
}, { strict: false });

const Listing = mongoose.model('Listing', listingSchema);

// ── Main ───────────────────────────────────────────────────────────────────────

async function main() {
  console.log('🔗 Connecting to MongoDB...');
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✅ Connected\n');

  // Find listings without embeddings
  // We check for both missing field and empty array
  const listings = await Listing.find({
    $or: [
      { embedding: { $exists: false } },
      { embedding: { $size: 0 } },
      { embedding: null },
    ],
  }).select('title description category');

  const total = listings.length;

  if (total === 0) {
    console.log('✅ All listings already have embeddings. Nothing to do.');
    await mongoose.disconnect();
    return;
  }

  console.log(`📋 Found ${total} listing(s) without embeddings.\n`);

  let succeeded = 0;
  let failed = 0;

  // Process in batches
  for (let i = 0; i < total; i += BATCH_SIZE) {
    const batch = listings.slice(i, i + BATCH_SIZE);
    const batchNum = Math.floor(i / BATCH_SIZE) + 1;
    const totalBatches = Math.ceil(total / BATCH_SIZE);

    console.log(`⏳ Batch ${batchNum}/${totalBatches} (${batch.length} listings)...`);

    // Process each listing in the batch concurrently
    const results = await Promise.allSettled(
      batch.map(async (listing) => {
        const text = `${listing.title} ${listing.description} ${listing.category}`;
        const result = await embeddingModel.embedContent(text);
        const embedding = result.embedding.values;
        await Listing.findByIdAndUpdate(listing._id, { embedding });
        return listing.title;
      })
    );

    results.forEach((result, idx) => {
      if (result.status === 'fulfilled') {
        succeeded++;
        console.log(`   ✅ "${result.value}"`);
      } else {
        failed++;
        console.log(`   ❌ "${batch[idx].title}": ${result.reason?.message}`);
      }
    });

    // Rate limit: pause between batches (skip after last batch)
    if (i + BATCH_SIZE < total) {
      console.log(`   ⏸️  Waiting ${BATCH_DELAY_MS}ms before next batch...\n`);
      await sleep(BATCH_DELAY_MS);
    }
  }

  console.log('\n─────────────────────────────────────────');
  console.log(`✅ Done! ${succeeded} succeeded, ${failed} failed out of ${total} listings.`);

  if (failed > 0) {
    console.log('⚠️  Run the script again to retry failed listings.');
  } else {
    console.log('🎉 All listings are now vector-search ready!');
    console.log('   Next: set ENABLE_VECTOR_SEARCH=true in .env and restart the server.');
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('💥 Fatal error:', err);
  process.exit(1);
});
