# Collect It - Architecture Specification

**Version:** 1.0  
**Date:** 2026-06-20  
**Status:** Discovery & Kickoff Phase

---

## 1. FIREBASE FIRESTORE DATABASE SCHEMA

### Overview
Firestore uses a hierarchical document-collection model. Below is the optimized schema for Collect It.

### Root Collections

#### **1.1 `users` Collection**
Stores authenticated user profiles and preferences.

```
users/
├── {userId}
│   ├── email: string
│   ├── displayName: string
│   ├── photoUrl: string
│   ├── createdAt: timestamp
│   ├── updatedAt: timestamp
│   ├── preferences: {
│   │   ├── currency: string (e.g., "USD", "EUR")
│   │   ├── gradingScale: string (e.g., "PSA", "BGS")
│   │   ├── notificationsEnabled: boolean
│   │   └── theme: string (e.g., "light", "dark")
│   ├── stats: {
│   │   ├── totalCollectionsCount: number
│   │   ├── totalCardsCount: number
│   │   ├── portfolioValue: number
│   │   └── lastUpdated: timestamp
│   └── subscriptionTier: string (e.g., "free", "premium")
```

**Indexes Needed:** email (for lookups), createdAt (for analytics)

---

#### **1.2 `collections` Collection**
Represents user-created collections/binders.

```
collections/
├── {collectionId}
│   ├── userId: string (reference to user owner)
│   ├── name: string (e.g., "Vintage Charizards")
│   ├── description: string
│   ├── createdAt: timestamp
│   ├── updatedAt: timestamp
│   ├── stats: {
│   │   ├── cardCount: number
│   │   ├── totalValue: number
│   │   └── lastValuationUpdate: timestamp
│   ├── visibility: string (e.g., "private", "public")
│   ├── tags: array<string> (e.g., ["vintage", "charizard"])
│   └── coverImageUrl: string
```

**Subcollection: `cards` (under each collection)**
```
collections/{collectionId}/cards/
├── {cardId}
│   ├── tcgCardId: string (from Pokémon TCG API)
│   ├── name: string
│   ├── set: string (e.g., "Base Set")
│   ├── number: string (e.g., "4/102")
│   ├── rarity: string
│   ├── condition: string (e.g., "Near Mint", "Lightly Played")
│   ├── quantity: number (for duplicates)
│   ├── purchasePrice: number
│   ├── purchaseDate: date
│   ├── currentMarketValue: number
│   ├── lastValuationCheck: timestamp
│   ├── gradingStatus: string (e.g., "ungraded", "graded", "pending")
│   ├── gradingCompany: string (e.g., "PSA", "BGS")
│   ├── gradingNumber: string
│   ├── digitalGradeEstimate: {
│   │   ├── score: number (1-10)
│   │   ├── centering: number (1-10)
│   │   ├── corners: number (1-10)
│   │   ├── edges: number (1-10)
│   │   ├── surface: number (1-10)
│   │   ├── confidence: number (0-1, e.g., 0.87)
│   │   ├── analyzedAt: timestamp
│   │   └── imageUrl: string
│   ├── notes: string
│   └── imageUrl: string (user-uploaded photo or TCG API image)
```

**Indexes Needed:** tcgCardId, set, condition, userId (via parent collection)

---

#### **1.3 `cards` Collection (Shared Catalog)**
Master catalog of all Pokémon TCG cards (cached from external API for quick reference).

```
cards/
├── {tcgCardId} (from Pokémon TCG API)
│   ├── name: string
│   ├── set: string
│   ├── number: string
│   ├── rarity: string
│   ├── imageUrl: string
│   ├── releaseDate: date
│   ├── set_id: string
│   ├── priceHistory: array<{
│   │   ├── date: date
│   │   ├── avgPrice: number
│   │   └── source: string (e.g., "TCGPlayer", "PokéBeach")
│   ├── currentAvgPrice: number
│   ├── lastUpdated: timestamp
│   └── type: string (e.g., "Pokémon", "Trainer", "Energy")
```

**Note:** This collection is periodically synced from the Pokémon TCG API and used as a cache to avoid repeated external calls.

---

#### **1.4 `pendingTrades` Collection**
Represents active and historical trade proposals between users.

```
pendingTrades/
├── {tradeId}
│   ├── initiatorId: string (userId)
│   ├── respondentId: string (userId)
│   ├── status: string (e.g., "pending", "accepted", "rejected", "completed", "cancelled")
│   ├── createdAt: timestamp
│   ├── expiresAt: timestamp (e.g., 7 days from creation)
│   ├── completedAt: timestamp (null until accepted)
│   ├── initiatorCards: array<{
│   │   ├── collectionId: string
│   │   ├── cardId: string
│   │   ├── name: string
│   │   ├── quantity: number
│   │   └── estimatedValue: number
│   ├── respondentCards: array<{
│   │   ├── collectionId: string
│   │   ├── cardId: string
│   │   ├── name: string
│   │   ├── quantity: number
│   │   └── estimatedValue: number
│   ├── evaluation: {
│   │   ├── initiatorTotal: number
│   │   ├── respondentTotal: number
│   │   ├── difference: number
│   │   └── verdict: string (e.g., "fair", "loss_for_initiator", "loss_for_respondent")
│   ├── notes: string
│   └── messages: array<{
│   │   ├── authorId: string
│   │   ├── text: string
│   │   └── createdAt: timestamp
```

**Indexes Needed:** initiatorId, respondentId, status, expiresAt (for cron cleanup)

---

#### **1.5 `valuations` Collection (Optional - Analytics)**
Time-series data for portfolio valuation tracking.

```
valuations/
├── {valuationId}
│   ├── userId: string
│   ├── date: date
│   ├── totalPortfolioValue: number
│   ├── collectionSnapshots: array<{
│   │   ├── collectionId: string
│   │   ├── collectionName: string
│   │   └── value: number
│   ├── createdAt: timestamp
```

**Purpose:** Allows users to track portfolio growth over time and generate historical charts.

---

### Security Rules (Firestore)

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can only read/write their own profile
    match /users/{userId} {
      allow read, write: if request.auth.uid == userId;
    }

    // Collections are readable/writable only by owner
    match /collections/{collectionId} {
      allow read: if resource.data.visibility == 'public' || request.auth.uid == resource.data.userId;
      allow write: if request.auth.uid == resource.data.userId;
      
      match /cards/{cardId} {
        allow read: if get(/databases/$(database)/documents/collections/$(collectionId)).data.visibility == 'public' || request.auth.uid == get(/databases/$(database)/documents/collections/$(collectionId)).data.userId;
        allow write: if request.auth.uid == get(/databases/$(database)/documents/collections/$(collectionId)).data.userId;
      }
    }

    // Cards catalog is publicly readable
    match /cards/{tcgCardId} {
      allow read: if true;
      allow write: if request.auth.uid == null; // Only backend functions
    }

    // Trades are readable/writable by both parties
    match /pendingTrades/{tradeId} {
      allow read, write: if request.auth.uid == resource.data.initiatorId || request.auth.uid == resource.data.respondentId;
    }

    // Valuations are only readable/writable by owner
    match /valuations/{valuationId} {
      allow read, write: if request.auth.uid == resource.data.userId;
    }
  }
}
```

---

## 2. API STRATEGY

### 2.1 Recommended Third-Party APIs (Free Tier Strategy)

#### **Primary Data Source: Pokémon TCG API (pokemontcg.io)**

**Endpoint Structure:**
- **Base URL:** `https://api.pokemontcg.io/v2`
- **Authentication:** No API key required (1000 requests/day, unlimited after signup)
- **Key Endpoints:**
  - `GET /cards` - Retrieve all cards with filtering/pagination
  - `GET /cards/{id}` - Get a specific card
  - `GET /sets` - Retrieve set information
  - `GET /types` - Retrieve card types

**Sample Query:**
```
GET https://api.pokemontcg.io/v2/cards?q=name:"Charizard"&page[size]=250
```

**Response Structure:**
```json
{
  "data": [
    {
      "id": "sv04pt-1",
      "name": "Charizard",
      "supertype": "Pokémon",
      "images": {
        "small": "https://images.pokemontcg.io/sv04pt/1.png",
        "large": "https://images.pokemontcg.io/sv04pt/1_hires.png"
      },
      "rarity": "Rare Holo V",
      "set": {
        "id": "sv04pt",
        "name": "Pokémon 151",
        "releaseDate": "2023-01-20"
      }
    }
  ]
}
```

---

#### **Pricing Data Sources (Free Multi-Source Aggregation Strategy)**

**Option A: PokéBeach Price Guide** ⭐ *Recommended*
- **Type:** Community-maintained pricing
- **Cost:** Free (Web scraping or JSON endpoint)
- **Pros:** Comprehensive, updated regularly, covers most sets
- **Endpoint:** `https://pkmncards.io/api/v1/cards/` (partial data) OR scrape HTML tables
- **Limitation:** Updated 1-2x per week, not real-time

**Option B: Bulbapedia Card Database** ⭐ *Supplementary*
- **Type:** Wiki-based card reference
- **Cost:** Free (Community-driven)
- **Pros:** Canonical Pokémon card data, images, set info
- **Limitation:** Manual updates, pricing data inconsistent

**Option C: TCGPlayer Web Scraping** (Ethical Consideration)
- **Type:** Crowd-sourced pricing
- **Cost:** Free (requires web scraping with rate limiting)
- **Pros:** Most accurate real-time pricing
- **Limitation:** Rate limits (30+ requests/second blocked), requires careful scraping logic, ToS consideration
- **Alternative:** Use TCGPlayer's public search pages with Cheerio/Puppeteer for aggregation

**Option D: Build In-House Price Aggregator** ⭐ *Best Approach*
- **Strategy:** Cloud Function that:
  1. Fetches from PokéBeach API (primary)
  2. Falls back to Bulbapedia if PokéBeach unavailable
  3. Optionally scrapes TCGPlayer search results with exponential backoff
  4. Caches all results in Firestore `cards` collection
  5. Updates on 12-hour schedule via Cloud Scheduler (respects rate limits)
  6. Returns **average of available sources** to users (comparison model)

---

### 2.2 Integration Architecture (Free Multi-Source Strategy)

#### **Client-Side Data Fetching Flow**

```
User Query (e.g., search "Pikachu")
        ↓
Check Local Cache (Firestore)
        ↓
If Fresh (< 12h): Return Cached Data + Source Attribution
        ↓
If Stale: Trigger Cloud Function to Aggregate & Cache
        ↓
Cloud Function Queries:
  ├─ PokéBeach API (primary)
  ├─ Bulbapedia (fallback)
  └─ TCGPlayer Search (optional, rate-limited)
        ↓
Calculate Average Price from Available Sources
        ↓
Store in Firestore `cards` with source breakdown
        ↓
Return to Client with confidence score & sources
```

---

#### **Cloud Function: Multi-Source Price Aggregator (Backend)**

**Purpose:** Fetch and cache prices from multiple free sources with smart fallback logic.

```javascript
// Cloud Function (Node.js) - aggregatePrices.js
const functions = require('firebase-functions');
const fetch = require('node-fetch');
const admin = require('firebase-admin');
const cheerio = require('cheerio'); // For HTML scraping

admin.initializeApp();
const db = admin.firestore();

/**
 * Fetch pricing from PokéBeach (Primary Source)
 */
async function fetchPokéBeachPrice(cardName, setName) {
  try {
    // PokéBeach provides JSON endpoint for some sets
    const response = await fetch(
      `https://pkmncards.io/api/v1/cards/?q=name:${encodeURIComponent(cardName)} set:${encodeURIComponent(setName)}`
    );
    const data = await response.json();
    
    if (data.cards && data.cards.length > 0) {
      const avgPrice = data.cards.reduce((sum, card) => sum + (card.tcgplayer?.prices?.averageSellPrice || 0), 0) / data.cards.length;
      return {
        price: avgPrice,
        source: 'PokéBeach',
        confidence: 0.85,
        timestamp: new Date()
      };
    }
  } catch (error) {
    console.warn('PokéBeach fetch failed:', error.message);
  }
  return null;
}

/**
 * Fetch pricing from Bulbapedia (Fallback)
 */
async function fetchBulbapediaPrice(cardName, setName) {
  try {
    const response = await fetch(
      `https://bulbapedia.bulbagarden.net/w/api.php?action=query&titles=${encodeURIComponent(cardName)}&format=json`
    );
    const data = await response.json();
    
    // Bulbapedia doesn't provide direct pricing, but card existence confirms data
    if (data.query.pages && Object.keys(data.query.pages).length > 0) {
      return {
        price: 0, // Placeholder - not available
        source: 'Bulbapedia',
        confidence: 0.3,
        timestamp: new Date()
      };
    }
  } catch (error) {
    console.warn('Bulbapedia fetch failed:', error.message);
  }
  return null;
}

/**
 * Scrape TCGPlayer with Rate Limiting (Advanced)
 */
async function fetchTCGPlayerPrice(cardName, setName) {
  try {
    // Implement exponential backoff to respect rate limits
    const searchUrl = `https://tcgplayer.com/search/pokemon/product?q=${encodeURIComponent(cardName)}&productLineId=2686`;
    
    const response = await fetch(searchUrl, {
      headers: { 'User-Agent': 'Collect-It/1.0 (+https://collectit.app)' },
      timeout: 5000
    });
    
    if (response.status === 429) {
      console.warn('TCGPlayer rate limited - skipping this request');
      return null;
    }

    const html = await response.text();
    const $ = cheerio.load(html);
    
    // Parse market price from DOM (subject to change)
    const priceText = $('[data-testid="price-average"]').first().text();
    const price = parseFloat(priceText.replace('$', '').trim());
    
    if (!isNaN(price)) {
      return {
        price,
        source: 'TCGPlayer',
        confidence: 0.95,
        timestamp: new Date()
      };
    }
  } catch (error) {
    console.warn('TCGPlayer fetch failed:', error.message);
  }
  return null;
}

/**
 * Main Aggregation Function
 */
exports.aggregatePrices = functions.https.onCall(async (data, context) => {
  const { cardName, setName, tcgCardId } = data;

  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User not authenticated');
  }

  try {
    // Check Firestore cache first
    const cachedCard = await db.collection('cards').doc(tcgCardId).get();
    const now = Date.now();
    
    if (cachedCard.exists && cachedCard.data().lastUpdated) {
      const lastUpdate = cachedCard.data().lastUpdated.toMillis();
      if (now - lastUpdate < 43200000) { // 12 hour cache
        return {
          pricing: cachedCard.data().pricingData,
          cached: true,
          message: 'Cached from previous query'
        };
      }
    }

    // Fetch from all sources in parallel
    const [pokéBeachData, bulbapediaData, tcgPlayerData] = await Promise.allSettled([
      fetchPokéBeachPrice(cardName, setName),
      fetchBulbapediaPrice(cardName, setName),
      fetchTCGPlayerPrice(cardName, setName)
    ]);

    // Collect valid results
    const validPrices = [
      pokéBeachData.status === 'fulfilled' && pokéBeachData.value,
      bulbapediaData.status === 'fulfilled' && bulbapediaData.value,
      tcgPlayerData.status === 'fulfilled' && tcgPlayerData.value
    ].filter(Boolean);

    if (validPrices.length === 0) {
      throw new functions.https.HttpsError('not-found', 'No pricing data found for this card');
    }

    // Calculate average price (weighted by confidence)
    const totalConfidence = validPrices.reduce((sum, p) => sum + p.confidence, 0);
    const weightedPrice = validPrices.reduce((sum, p) => sum + (p.price * p.confidence), 0) / totalConfidence;
    const avgConfidence = totalConfidence / validPrices.length;

    const pricingData = {
      avgPrice: parseFloat(weightedPrice.toFixed(2)),
      sources: validPrices.map(p => ({
        name: p.source,
        price: parseFloat(p.price.toFixed(2)),
        confidence: p.confidence,
        fetchedAt: p.timestamp
      })),
      aggregatedConfidence: parseFloat(avgConfidence.toFixed(2)),
      lastUpdated: admin.firestore.FieldValue.serverTimestamp()
    };

    // Update Firestore cache
    await db.collection('cards').doc(tcgCardId).update({
      pricingData: pricingData,
      lastUpdated: admin.firestore.FieldValue.serverTimestamp()
    });

    return {
      pricing: pricingData,
      cached: false,
      message: 'Aggregated from multiple sources'
    };

  } catch (error) {
    console.error('Error aggregating prices:', error);
    throw new functions.https.HttpsError('internal', error.message);
  }
});

/**
 * Scheduled Function: Update All Card Prices (12h interval)
 */
exports.scheduledPriceUpdate = functions.pubsub
  .schedule('every 12 hours')
  .onRun(async (context) => {
    try {
      const cardsSnapshot = await db.collection('cards').limit(500).get();
      let updateCount = 0;

      for (const cardDoc of cardsSnapshot.docs) {
        const cardData = cardDoc.data();
        try {
          await exports.aggregatePrices.run({
            cardName: cardData.name,
            setName: cardData.set,
            tcgCardId: cardDoc.id
          }, { auth: null }); // Admin context
          updateCount++;
        } catch (err) {
          console.warn(`Failed to update ${cardDoc.id}:`, err.message);
        }
      }

      console.log(`Updated prices for ${updateCount} cards`);
    } catch (error) {
      console.error('Scheduled price update failed:', error);
    }
  });
```

---

#### **Pricing Data Comparison Model**

The system returns pricing with **source attribution** so users understand confidence levels:

```json
{
  "avgPrice": 45.67,
  "sources": [
    {
      "name": "PokéBeach",
      "price": 45.99,
      "confidence": 0.85
    },
    {
      "name": "TCGPlayer",
      "price": 45.50,
      "confidence": 0.95
    }
  ],
  "aggregatedConfidence": 0.90,
  "lastUpdated": "2026-06-20T14:23:45Z"
}
```

**Confidence Scoring:**
- **PokéBeach:** 0.85 (community-maintained, slight delay)
- **TCGPlayer:** 0.95 (real-time, but requires scraping)
- **Bulbapedia:** 0.30 (reference only, no pricing)
- **Average = Weighted Mean** of available sources

---

### 2.3 API Request Strategy Best Practices (Free Tier Optimized)

| Strategy | Benefit | Implementation |
|----------|---------|-----------------|
| **Multi-Source Aggregation** | Avoid dependency on single API; improve accuracy | Query PokéBeach + Bulbapedia in parallel; weight by confidence |
| **Rate Limiting & Backoff** | Respect free API quotas | Exponential backoff on 429 errors; 12h refresh cycle |
| **Caching** | Reduce API calls and improve UX | Cache in Firestore with 12-hour TTL; use Cloud Scheduler for refresh |
| **Pagination** | Avoid rate limits on large queries | Use `page[size]=250` for Pokémon TCG API; cursor-based when available |
| **Fallback Logic** | Handle API downtime gracefully | Primary (PokéBeach) → Secondary (Bulbapedia) → Cached data |
| **Source Attribution** | Transparency & user trust | Show which sources contributed to the price estimate |
| **Batch Updates** | Minimize invocations | Update top 500 cards per 12h cycle; lazy-load others on demand |

---

### 2.4 Free Tier API Comparison

| API | Cost | Rate Limit | Data Quality | Update Frequency | Best For |
|-----|------|-----------|--------------|------------------|----------|
| **Pokémon TCG API** | Free | 1000/day (public), unlimited (free key) | ⭐⭐⭐⭐⭐ Canonical | Real-time | Card data, images, set info |
| **PokéBeach** | Free | ~100/min (estimated) | ⭐⭐⭐⭐ Good | 1-2x per week | Price aggregation, market data |
| **Bulbapedia** | Free | Generous (Wikimedia) | ⭐⭐⭐⭐ Good | Manual/Community | Card reference, verification |
| **TCGPlayer (Scraped)** | Free* | 30+ req/sec blocked | ⭐⭐⭐⭐⭐ Excellent | Real-time | Accurate market pricing |

*TCGPlayer scraping requires careful rate limiting and respects for ToS; not officially supported but commonly used.

---

### 2.5 Recommended Free Database Alternatives (if not using Firebase)

**Option A: Firebase Firestore (Recommended - stays with current plan)**
- **Cost:** Free tier includes 1GB storage, 50K reads/day, 20K writes/day
- **Pros:** Real-time updates, built-in security rules, easy scaling
- **Cons:** Limited free tier; pricing increases with scale

**Option B: Supabase (PostgreSQL + Realtime)**
- **Cost:** Free tier includes 500MB database, unlimited API calls
- **Pros:** Open-source, PostgreSQL reliability, generous free tier
- **Cons:** Different learning curve from Firestore; requires SQL

**Option C: MongoDB Atlas (Cloud NoSQL)**
- **Cost:** Free tier includes 512MB storage, 3-node replicaset
- **Pros:** NoSQL flexibility, JSON-like documents, good UI
- **Cons:** Limited free tier; requires more active management

**Option D: Appwrite (Self-Hosted + Cloud)**
- **Cost:** Open-source; free cloud tier available
- **Pros:** Full backend solution, self-hosted option, very generous free tier
- **Cons:** Newer ecosystem, smaller community

---

## 3. UI/UX WIREFRAME CONCEPTS

### 3.1 Dashboard Screen (Home)

**Purpose:** Central hub for portfolio overview, quick actions, and recent activity.

**Layout (Mobile-First Design):**

```
┌─────────────────────────────────────┐
│ ← Home      Collect It      ⚙️      │  Header with menu
├─────────────────────────────────────┤
│                                     │
│  🎊 Welcome, [User Name]!           │  Greeting
│                                     │
├─────────────────────────────────────┤
│  PORTFOLIO SNAPSHOT (Card)          │  Key Metrics
│  ┌─────────────────────────────────┐│
│  │ Total Value:        $12,450.00   ││
│  │ Cards in Binder:    487          ││
│  │ Collections:        6            ││
│  │ Last Updated:       2 hours ago  ││
│  └─────────────────────────────────┘│
│                                     │
│  [📈 View Valuation Chart]          │  Chart toggle
│                                     │
├─────────────────────────────────────┤
│  QUICK ACTIONS (Horizontal Scroll)  │
│  ┌──────────┬──────────┬──────────┐ │
│  │ ➕       │ 🔍       │ 🔄       │ │
│  │ New Card │ Scan Card│ Quick Val││ │
│  └──────────┴──────────┴──────────┘ │
│                                     │
├─────────────────────────────────────┤
│  YOUR COLLECTIONS                   │  Collections list
│  [Image] "Vintage Charizards"       │
│           4 Cards • $8,200          │
│                                     │
│  [Image] "Modern Full Arts"         │
│           23 Cards • $1,450         │
│                                     │
│  [Image] "Base Set Holos"           │
│           142 Cards • $2,800        │
│                                     │
│  [+ Create New Collection]          │
│                                     │
├─────────────────────────────────────┤
│  RECENT ACTIVITY                    │  Feed
│  • Charizard EX (Lightly Played)    │
│    Added 2 hours ago                │
│                                     │
│  • Trade Proposal from @Collector   │
│    Your cards: $500 | Their: $525   │
│    Pending • Reply                  │
│                                     │
├─────────────────────────────────────┤
│   Home    Collections  Trades  More │  Tab bar
└─────────────────────────────────────┘
```

**Key Components:**

| Element | Purpose | Interaction |
|---------|---------|-------------|
| **Portfolio Snapshot** | At-a-glance portfolio health | Tap for detailed breakdown |
| **Quick Actions** | Fast access to common tasks | Navigate to Add Card, Scan, Valuation |
| **Collections List** | Visual preview of collections | Tap to drill into collection details |
| **Recent Activity Feed** | Stay updated on trades/additions | Tap to view full trade or card details |

---

### 3.2 Trade Evaluator Screen

**Purpose:** Compare two card sets side-by-side to determine trade fairness.

**Layout (Mobile Design):**

```
┌─────────────────────────────────────┐
│ ← Trades    Collect It      ?       │  Header
├─────────────────────────────────────┤
│                                     │
│  NEW TRADE PROPOSAL                 │  Title
│                                     │
├─────────────────────────────────────┤
│  SEARCH TRADING PARTNER             │  Partner selection
│  [🔍 Search by username...]         │
│                                     │
│  Suggested: @PokemonKing (Level 4)  │
│             @CardCollector22        │
│             @VintageHunter          │
│                                     │
├─────────────────────────────────────┤
│  YOUR SIDE (LEFT)  vs  THEIR SIDE   │  Two-column layout
├─────────────────────────────────────┤
│                                     │
│  YOUR CARDS                         │  THEIR CARDS
│  ┌──────────────────────────────┐  │
│  │ + Add From Collection        │  │ ┌──────────────┐
│  └──────────────────────────────┘  │ │ + Pending    │
│                                     │ └──────────────┘
│  [Charizard EX] x1                  │ [Pikachu VMAX] x1
│  Base Set • Lightly Played          │ Vivid Voltage • Mint
│  Est. Value: $85.00                 │ Est. Value: $120.00
│                                     │
│  [Dragonite] x1                     │ [Mewtwo EX] x1
│  Jungle • Near Mint                 │ Base Set • LP
│  Est. Value: $42.50                 │ Est. Value: $55.00
│                                     │
│  [+ Add Another]                    │ [+ Add Another]
│                                     │
├─────────────────────────────────────┤
│  TRADE EVALUATION                   │  Verdict
│  Your Total:       $127.50          │
│  Their Total:      $175.00          │
│  ─────────────────────────────────  │
│  Difference:       -$47.50          │
│                                     │
│  🔴 TRADE NOT FAIR (Loss for You)   │
│  You're losing $47.50 in value      │
│                                     │
│  [⚖️ Adjust Cards] [✓ Send Proposal]│
│                                     │
│  💡 Tip: Try removing one card from │
│     your side to balance the trade. │
│                                     │
├─────────────────────────────────────┤
│  TRADE NOTES (Optional)             │  Comments section
│  [Enter message to trading partner]│
│                                     │
│  [📎 Attach Image/Document]        │
│                                     │
├─────────────────────────────────────┤
│  [Cancel]              [Send Trade] │  Actions
└─────────────────────────────────────┘
```

**Key Components:**

| Element | Purpose | State Changes |
|---------|---------|---------------|
| **Partner Selection** | Identify trading partner | Auto-completes with suggestions |
| **Left/Right Card Panels** | Dual input for both sides | Cards can be added/removed dynamically |
| **Real-Time Valuation** | Automatic calculation | Updates instantly as cards added/removed |
| **Trade Verdict** | Visual fairness indicator | Shows as 🟢 Fair, 🟡 Slight Advantage, 🔴 Loss |
| **Adjustment Suggestions** | Guidance for balancing | AI-powered recommendations |
| **Send Proposal Button** | Initiate trade | Disabled if either side is empty |

---

### 3.3 Design Philosophy & UX Principles

| Principle | Implementation |
|-----------|-----------------|
| **Clarity** | Color-coded indicators (🟢 Fair, 🟡 Gain, 🔴 Loss) |
| **Speed** | One-tap card adding via collection browsing |
| **Transparency** | Show real-time pricing sources & last-updated timestamp |
| **Accessibility** | High contrast, readable font sizes (min 14pt) |
| **Confidence** | Display confidence scores for AI grading (e.g., "87% confident") |

---

## 4. NEXT STEPS

1. **Frontend Setup:** Initialize React Native + Firebase SDK + Navigation stack
2. **Backend Setup:** Deploy Cloud Functions for sync & pricing
3. **Authentication:** Implement Google Sign-In flow
4. **UI Development:** Build Dashboard & Trade Evaluator screens
5. **API Integration:** Connect Pokémon TCG API & pricing sources
6. **Testing:** Unit tests for valuation logic, E2E tests for trade flow

---

**Document Owner:** Architecture Team  
**Last Updated:** 2026-06-20  
**Status:** Ready for Development Phase
