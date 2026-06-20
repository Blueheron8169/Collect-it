import { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import '../styles/dashboard.css';

export default function Dashboard({ user }) {
  const [collections, setCollections] = useState([]);
  const [stats, setStats] = useState({
    totalValue: 0,
    totalCards: 0,
    collectionsCount: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUserData();
  }, [user]);

  const loadUserData = async () => {
    try {
      // Query user's collections
      const q = query(collection(db, 'collections'), where('userId', '==', user.uid));
      const querySnapshot = await getDocs(q);
      
      const userCollections = [];
      let totalValue = 0;
      let totalCards = 0;

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        userCollections.push({ id: doc.id, ...data });
        totalValue += data.stats?.totalValue || 0;
        totalCards += data.stats?.cardCount || 0;
      });

      setCollections(userCollections);
      setStats({
        totalValue,
        totalCards,
        collectionsCount: userCollections.length
      });
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h2>Welcome, {user?.displayName}! 🎊</h2>
      </div>

      <div className="portfolio-snapshot">
        <div className="stat-card">
          <h3>Total Value</h3>
          <p className="stat-value">${stats.totalValue.toFixed(2)}</p>
        </div>
        <div className="stat-card">
          <h3>Total Cards</h3>
          <p className="stat-value">{stats.totalCards}</p>
        </div>
        <div className="stat-card">
          <h3>Collections</h3>
          <p className="stat-value">{stats.collectionsCount}</p>
        </div>
      </div>

      <div className="quick-actions">
        <button className="action-btn" onClick={() => window.location.href = '/collections'}>
          ➕ Add Card
        </button>
        <button className="action-btn" onClick={() => window.location.href = '/trade'}>
          ⚖️ Trade Evaluator
        </button>
        <button className="action-btn">
          🔄 Refresh Values
        </button>
      </div>

      <div className="collections-section">
        <h3>Your Collections</h3>
        {loading ? (
          <p>Loading collections...</p>
        ) : collections.length === 0 ? (
          <p className="empty-state">No collections yet. <a href="/collections">Create one!</a></p>
        ) : (
          <div className="collections-grid">
            {collections.map((col) => (
              <div key={col.id} className="collection-card">
                <div className="collection-cover">
                  {col.coverImageUrl ? (
                    <img src={col.coverImageUrl} alt={col.name} />
                  ) : (
                    <div className="placeholder">📦</div>
                  )}
                </div>
                <h4>{col.name}</h4>
                <p>{col.stats?.cardCount || 0} cards</p>
                <p className="value">${col.stats?.totalValue?.toFixed(2) || '0.00'}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
