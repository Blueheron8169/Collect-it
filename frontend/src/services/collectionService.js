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
  getDoc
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
          lastValuationUpdate: new Date()
        },
        createdAt: new Date(),
        updatedAt: new Date()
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
        updatedAt: new Date()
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
