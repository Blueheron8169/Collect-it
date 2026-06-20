import axios from 'axios';

/**
 * Service for fetching card data from Pokémon TCG API
 */

const API_BASE = 'https://api.pokemontcg.io/v2';

export const cardService = {
  /**
   * Search for cards by name
   */
  async searchCards(query, limit = 25) {
    try {
      const response = await axios.get(`${API_BASE}/cards`, {
        params: {
          q: `name:${query}*`,
          'page[size]': limit
        }
      });
      return response.data.data;
    } catch (error) {
      console.error('Search error:', error);
      throw error;
    }
  },

  /**
   * Get card by ID
   */
  async getCard(cardId) {
    try {
      const response = await axios.get(`${API_BASE}/cards/${cardId}`);
      return response.data.data;
    } catch (error) {
      console.error('Get card error:', error);
      throw error;
    }
  },

  /**
   * Get all sets
   */
  async getSets() {
    try {
      const response = await axios.get(`${API_BASE}/sets`);
      return response.data.data;
    } catch (error) {
      console.error('Get sets error:', error);
      throw error;
    }
  }
};

export default cardService;
