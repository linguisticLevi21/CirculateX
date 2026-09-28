# MongoDB Atlas Vector Search — Setup Guide

This guide explains how to activate **semantic search** for CirculateX listings.

## What It Does

Instead of exact keyword matching, semantic search understands *meaning*.

| Keyword search | Semantic search |
|---|---|
| "canon camera" → only finds "canon camera" | "something to record videos" → finds cameras |
| "power drill" → only finds "power drill" | "tool to make holes in walls" → finds drills |

---

## Step 1 — Add Your Gemini API Key

1. Go to [https://aistudio.google.com/apikey](https://aistudio.google.com/apikey)
2. Create a free API key
3. Open `Backend/.env` and set:

```env
GEMINI_API_KEY=your_actual_key_here
```

This enables the **AI Listing Assistant** immediately. New listings will start generating embeddings automatically.

---

## Step 2 — Create the Atlas Search Index

> IMPORTANT: This step requires your cluster to be on MongoDB Atlas (not local). Free M0 tier is supported.

1. Open [MongoDB Atlas](https://cloud.mongodb.com) → your cluster → **Atlas Search** tab
2. Click **Create Search Index**
3. Choose **Atlas Vector Search** (not "Atlas Search")
4. Select the **circulatex** database → **listings** collection
5. Use this JSON configuration:

```json
{
  "fields": [
    {
      "type": "vector",
      "path": "embedding",
      "numDimensions": 768,
      "similarity": "cosine"
    },
    {
      "type": "filter",
      "path": "available"
    }
  ]
}
```

6. Name the index: **`listing_embedding_index`** (must match exactly)
7. Click **Create** and wait ~2 minutes for it to build

---

## Step 3 — Enable Vector Search in .env

```env
ENABLE_VECTOR_SEARCH=true
```

Restart the backend server. Semantic search is now live.

---

## Step 4 — Backfill Existing Listings

Listings created *before* you set up Gemini won't have embeddings. Run this one-time backfill script:

```bash
cd Backend
node scripts/backfillEmbeddings.js
```

The script processes listings in batches of 10, respecting Gemini rate limits.

---

## API Reference

### Semantic Search
```
GET /api/ai/search?q=something+to+film+videos&limit=10
```
- **Public** — no authentication required
- Falls back to regex keyword search if vector search is not enabled
- Returns `searchType: "semantic"` or `"keyword"` so the frontend can indicate which mode is active

### AI Listing Assistant
```
POST /api/ai/listing-assist
Authorization: Bearer <token>
Content-Type: application/json

{ "itemName": "Canon EOS 5D Mark IV", "category": "Cameras" }
```

### Condition Assessment (Damage Detection)
```
POST /api/ai/assess-condition
Authorization: Bearer <token>
Content-Type: multipart/form-data

beforeImage: <file>
afterImage:  <file>
requestId:   <borrowRequestId>
```

Response:
```json
{
  "assessment": {
    "damageDetected": true,
    "severity": "minor",
    "description": "Small scratch on the lens cap. Body in good condition.",
    "recommendation": "release_deposit",
    "confidence": 0.87
  },
  "escrowAction": "released"
}
```
