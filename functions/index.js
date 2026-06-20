const functions = require('firebase-functions');
const admin = require('firebase-admin');
const axios = require('axios');
const cheerio = require('cheerio');

admin.initializeApp();
const db = admin.firestore();

/**
 * Fetch pricing from PokéBeach (Primary Source)
 * Free API: https://pkmncards.io
 */
async function fetchPokéBeachPrice(cardName, setName) {
  try {
    const response = await axios.get('https://pkmncards.io/api/v1/cards/', {
      params: {
        q: `name:"${cardName}" set:"${setName}"`,
        limit: 10
      },
      timeout: 5000
    });

    if (response.data.cards && response.data.cards.length > 0) {
      // Extract price from TCGPlayer data if available
      const prices = response.data.cards
        .filter(card => card.tcgplayer?.prices?.averageSellPrice)
        .map(card => card.tcgplayer.prices.averageSellPrice);

      if (prices.length > 0) {
        const avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length;
        return {
          price: avgPrice,
          source: 'PokéBeach',
          confidence: 0.85,
          timestamp: new Date()
        };
      }
    }
  } catch (error) {
    console.warn('PokéBeach fetch failed:', error.message);
  }
  return null;
}

/**
 * Fetch pricing by scraping Bulbapedia (Fallback)
 */
async function fetchBulbapediaPrice(cardName, setName) {
  try {
    const response = await axios.get(
      `https://bulbapedia.bulbagarden.net/w/api.php`,
      {
        params: {
          action: 'query',
          titles: `${cardName} (${setName})`,
          format: 'json'
        },
        timeout: 5000
      }
    );

    // Bulbapedia doesn't provide pricing directly, but confirms card exists
    if (response.data.query.pages) {
      const pages = Object.values(response.data.query.pages);
      if (pages[0].pageid) {
        return {
          price: 0,
          source: 'Bulbapedia',
          confidence: 0.3,
          timestamp: new Date()
        };
      }
    }
  } catch (error) {
    console.warn('Bulbapedia fetch failed:', error.message);
  }
  return null;
}

/**
 * Fetch pricing from TCGPlayer with Rate Limiting
 */
async function fetchTCGPlayerPrice(cardName, setName) {
  try {
    const searchUrl = `https://tcgplayer.com/search/pokemon/product?q=${encodeURIComponent(cardName)}&productLineId=2686`;

    const response = await axios.get(searchUrl, {
      headers: {
        'User-Agent': 'Collect-It/1.0 (+https://collectit.app)'
      },
      timeout: 5000
    });

    if (response.status === 429) {
      console.warn('TCGPlayer rate limited - skipping');
      return null;
    }

    // Parse HTML for price (this may need adjustment based on TCGPlayer's current HTML structure)
    const $ = cheerio.load(response.data);
    const priceText = $('[data-testid="price-average"]').first().text();
    const price = parseFloat(priceText.replace(/[^\d.]/g, ''));

    if (!isNaN(price) && price > 0) {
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
 * Main Aggregation Function - Available as Cloud Function
 * Callable from frontend: aggregatePrices({ cardName, setName, tcgCardId })
 */
exports.aggregatePrices = functions.https.onCall(async (data, context) => {
  const { cardName, setName, tcgCardId } = data;

  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User not authenticated');
  }

  if (!cardName || !setName || !tcgCardId) {
    throw new functions.https.HttpsError('invalid-argument', 'Missing required parameters');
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
    const [pokéBeachResult, bulbapediaResult, tcgPlayerResult] = await Promise.allSettled([
      fetchPokéBeachPrice(cardName, setName),
      fetchBulbapediaPrice(cardName, setName),
      fetchTCGPlayerPrice(cardName, setName)
    ]);

    // Collect valid results
    const validPrices = [
      pokéBeachResult.status === 'fulfilled' && pokéBeachResult.value,
      bulbapediaResult.status === 'fulfilled' && bulbapediaResult.value,
      tcgPlayerResult.status === 'fulfilled' && tcgPlayerResult.value
    ].filter(Boolean);

    if (validPrices.length === 0) {
      throw new functions.https.HttpsError('not-found', 'No pricing data found for this card');
    }

    // Calculate weighted average price
    const pricesWithValue = validPrices.filter(p => p.price > 0);
    let avgPrice = 0;

    if (pricesWithValue.length > 0) {
      const totalConfidence = pricesWithValue.reduce((sum, p) => sum + p.confidence, 0);
      avgPrice = pricesWithValue.reduce((sum, p) => sum + (p.price * p.confidence), 0) / totalConfidence;
    }

    const avgConfidence = validPrices.reduce((sum, p) => sum + p.confidence, 0) / validPrices.length;

    const pricingData = {
      avgPrice: parseFloat(avgPrice.toFixed(2)),
      sources: validPrices.map(p => ({
        name: p.source,
        price: parseFloat(p.price.toFixed(2)),
        confidence: p.confidence,
        fetchedAt: p.timestamp.toISOString()
      })),
      aggregatedConfidence: parseFloat(avgConfidence.toFixed(2)),
      lastUpdated: admin.firestore.FieldValue.serverTimestamp()
    };

    // Update Firestore cache
    await db.collection('cards').doc(tcgCardId).set({
      name: cardName,
      set: setName,
      pricingData: pricingData,
      lastUpdated: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });

    return {
      pricing: pricingData,
      cached: false,
      message: 'Aggregated from multiple free sources'
    };

  } catch (error) {
    console.error('Error aggregating prices:', error);
    throw new functions.https.HttpsError('internal', error.message);
  }
});

/**
 * Sync Card Catalog from Pokémon TCG API
 * Runs daily via Cloud Scheduler
 */
exports.syncCardCatalog = functions.pubsub
  .schedule('every 24 hours')
  .onRun(async (context) => {
    try {
      console.log('Starting card catalog sync...');
      let allCards = [];
      let page = 0;
      const pageSize = 250;

      // Fetch all cards from Pokémon TCG API
      while (true) {
        try {
          const response = await axios.get('https://api.pokemontcg.io/v2/cards', {
            params: {
              'page[size]': pageSize,
              'page[number]': page
            },
            timeout: 10000
          });

          allCards = allCards.concat(response.data.data);
          console.log(`Fetched page ${page}: ${response.data.data.length} cards`);

          if (response.data.data.length < pageSize) break;
          page++;

          // Rate limiting - wait between requests
          await new Promise(resolve => setTimeout(resolve, 100));
        } catch (err) {
          console.warn(`Error fetching page ${page}:`, err.message);
          break;
        }
      }

      console.log(`Total cards fetched: ${allCards.length}`);

      // Batch write to Firestore (max 500 per batch)
      const batchSize = 500;
      for (let i = 0; i < allCards.length; i += batchSize) {
        const batch = db.batch();
        const batchCards = allCards.slice(i, i + batchSize);

        batchCards.forEach(card => {
          const docRef = db.collection('cards').doc(card.id);
          batch.set(docRef, {
            name: card.name,
            set: card.set?.name || 'Unknown',
            setId: card.set?.id || '',
            number: card.number || '',
            rarity: card.rarity || '',
            supertype: card.supertype || '',
            imageUrl: card.images?.large || card.images?.small || '',
            releaseDate: card.set?.releaseDate || '',
            lastSynced: admin.firestore.FieldValue.serverTimestamp()
          }, { merge: true });
        });

        await batch.commit();
        console.log(`Committed batch ${Math.floor(i / batchSize) + 1}`);
      }

      console.log('Card catalog sync completed');
      return null;
    } catch (error) {
      console.error('Error syncing card catalog:', error);
      throw error;
    }
  });

/**
 * Scheduled Price Update
 * Runs every 12 hours, updates top 500 cards
 */
exports.scheduledPriceUpdate = functions.pubsub
  .schedule('every 12 hours')
  .onRun(async (context) => {
    try {
      console.log('Starting scheduled price update...');
      const cardsSnapshot = await db.collection('cards')
        .orderBy('lastUpdated', 'desc')
        .limit(500)
        .get();

      let updateCount = 0;

      for (const cardDoc of cardsSnapshot.docs) {
        const cardData = cardDoc.data();
        try {
          await fetchAndUpdatePrice(cardDoc.id, cardData.name, cardData.set);
          updateCount++;
        } catch (err) {
          console.warn(`Failed to update ${cardDoc.id}:`, err.message);
        }
      }

      console.log(`Updated prices for ${updateCount} cards`);
      return null;
    } catch (error) {
      console.error('Scheduled price update failed:', error);
      throw error;
    }
  });

/**
 * Helper: Fetch and update single card price
 */
async function fetchAndUpdatePrice(tcgCardId, cardName, setName) {
  const [pokéBeachResult, tcgPlayerResult] = await Promise.allSettled([
    fetchPokéBeachPrice(cardName, setName),
    fetchTCGPlayerPrice(cardName, setName)
  ]);

  const validPrices = [
    pokéBeachResult.status === 'fulfilled' && pokéBeachResult.value,
    tcgPlayerResult.status === 'fulfilled' && tcgPlayerResult.value
  ].filter(Boolean);

  if (validPrices.length > 0) {
    const pricesWithValue = validPrices.filter(p => p.price > 0);
    let avgPrice = 0;

    if (pricesWithValue.length > 0) {
      const totalConfidence = pricesWithValue.reduce((sum, p) => sum + p.confidence, 0);
      avgPrice = pricesWithValue.reduce((sum, p) => sum + (p.price * p.confidence), 0) / totalConfidence;
    }

    const avgConfidence = validPrices.reduce((sum, p) => sum + p.confidence, 0) / validPrices.length;

    const pricingData = {
      avgPrice: parseFloat(avgPrice.toFixed(2)),
      sources: validPrices.map(p => ({
        name: p.source,
        price: parseFloat(p.price.toFixed(2)),
        confidence: p.confidence,
        fetchedAt: p.timestamp.toISOString()
      })),
      aggregatedConfidence: parseFloat(avgConfidence.toFixed(2)),
      lastUpdated: admin.firestore.FieldValue.serverTimestamp()
    };

    await db.collection('cards').doc(tcgCardId).update({
      pricingData: pricingData,
      lastUpdated: admin.firestore.FieldValue.serverTimestamp()
    });
  }
}
