import { db } from '../firebase';
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
  getDocs,
  getDoc,
  serverTimestamp
} from 'firebase/firestore';

/**
 * Service for managing user collections
 */

export const collectionService = {
  /**
   * Create a new collection
   */
  async createCollection(userId, collectionData) {
    try {
      const docRef = await addDoc(collection(db, 'collections'), {
        userId,
        ...collectionData,
        stats: {
          cardCount: 0,
          totalValue: 0,
          lastValuationUpdate: serverTimestamp()
        },
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      return docRef.id;
    } catch (error) {
      console.error('Error creating collection:', error);
      throw error;
    }
  },

  /**
   * Get user's collections
   */
  async getUserCollections(userId) {
    try {
      const q = query(collection(db, 'collections'), where('userId', '==', userId));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      console.error('Error getting collections:', error);
      throw error;
    }
  },

  /**
   * Get cards in a collection
   */
  async getCollectionCards(collectionId) {
    try {
      const cardsRef = collection(db, 'collections', collectionId, 'cards');
      const snapshot = await getDocs(cardsRef);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      console.error('Error getting collection cards:', error);
      throw error;
    }
  },

  /**
   * Add a card to a collection
   */
  async addCardToCollection(collectionId, cardData) {
    try {
      const cardsRef = collection(db, 'collections', collectionId, 'cards');
      const docRef = await addDoc(cardsRef, {
        ...cardData,
        addedAt: serverTimestamp()
      });
      return docRef.id;
    } catch (error) {
      console.error('Error adding card to collection:', error);
      throw error;
    }
  },

  /**
   * Remove a card from a collection
   */
  async removeCardFromCollection(collectionId, cardId) {
    try {
      const cardRef = doc(db, 'collections', collectionId, 'cards', cardId);
      await deleteDoc(cardRef);
    } catch (error) {
      console.error('Error removing card from collection:', error);
      throw error;
    }
  },

  /**
   * Get single collection
   */
  async getCollection(collectionId) {
    try {
      const docRef = doc(db, 'collections', collectionId);
      const snapshot = await getDoc(docRef);
      return { id: collectionId, ...snapshot.data() };
    } catch (error) {
      console.error('Error getting collection:', error);
      throw error;
    }
  },

  /**
   * Update collection
   */
  async updateCollection(collectionId, data) {
    try {
      const docRef = doc(db, 'collections', collectionId);
      await updateDoc(docRef, {
        ...data,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      console.error('Error updating collection:', error);
      throw error;
    }
  },

  /**
   * Delete collection
   */
  async deleteCollection(collectionId) {
    try {
      await deleteDoc(doc(db, 'collections', collectionId));
    } catch (error) {
      console.error('Error deleting collection:', error);
      throw error;
    }
  }
};

export default collectionService;
