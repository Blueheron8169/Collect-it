import { useState, useEffect } from 'react';
import '../styles/collections.css';
import { collectionService } from '../services/collectionService';
import cardService from '../services/cardService';

export default function Collections({ user }) {
  const [activeTab, setActiveTab] = useState('view');
  const [collections, setCollections] = useState([]);
  const [selectedCollectionId, setSelectedCollectionId] = useState(null);
  const [collectionCards, setCollectionCards] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [newCollection, setNewCollection] = useState({
    name: '',
    description: '',
    visibility: 'private'
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (user) {
      loadCollections();
    }
  }, [user]);

  useEffect(() => {
    if (selectedCollectionId) {
      loadCollectionCards(selectedCollectionId);
    } else {
      setCollectionCards([]);
    }
  }, [selectedCollectionId]);

  const loadCollections = async () => {
    setLoading(true);
    try {
      const data = await collectionService.getUserCollections(user.uid);
      setCollections(data);
      if (data.length > 0) {
        setSelectedCollectionId(data[0].id);
      }
      if (data.length === 0) {
        setMessage('Create a collection to start tracking cards.');
      }
    } catch (error) {
      console.error(error);
      setMessage('Unable to load collections.');
    } finally {
      setLoading(false);
    }
  };

  const loadCollectionCards = async (collectionId) => {
    try {
      const cards = await collectionService.getCollectionCards(collectionId);
      setCollectionCards(cards);
    } catch (error) {
      console.error(error);
      setMessage('Unable to load cards for this collection.');
    }
  };

  const handleCreateCollection = async (event) => {
    event.preventDefault();

    if (!newCollection.name.trim()) {
      setMessage('Please enter a collection name.');
      return;
    }

    setLoading(true);
    setMessage('Creating collection...');

    try {
      const collectionId = await collectionService.createCollection(user.uid, {
        name: newCollection.name,
        description: newCollection.description,
        visibility: newCollection.visibility
      });

      const createdCollection = {
        id: collectionId,
        userId: user.uid,
        ...newCollection,
        stats: { cardCount: 0, totalValue: 0 }
      };

      setCollections((prev) => [createdCollection, ...prev]);
      setSelectedCollectionId(collectionId);
      setNewCollection({ name: '', description: '', visibility: 'private' });
      setActiveTab('view');
      setMessage('Collection created successfully.');
    } catch (error) {
      console.error(error);
      setMessage('Failed to create collection.');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (event) => {
    event.preventDefault();

    if (!searchTerm.trim()) {
      setMessage('Enter a card name to search.');
      return;
    }

    setLoading(true);
    setMessage('Searching cards...');

    try {
      const results = await cardService.searchCards(searchTerm, 20);
      setSearchResults(results);
      setMessage(results.length > 0 ? `Found ${results.length} cards.` : 'No cards found.');
    } catch (error) {
      console.error(error);
      setMessage('Card search failed.');
    } finally {
      setLoading(false);
    }
  };

  const getCardValue = (card) => {
    return (
      card.tcgplayer?.prices?.averageSellPrice ||
      card.cardmarket?.prices?.averageSellPrice ||
      0
    );
  };

  const handleAddCard = async (card) => {
    if (!selectedCollectionId) {
      setMessage('Select or create a collection first.');
      return;
    }

    setLoading(true);
    setMessage(`Adding ${card.name} to collection...`);

    try {
      const value = getCardValue(card);
      await collectionService.addCardToCollection(selectedCollectionId, {
        cardId: card.id,
        name: card.name,
        set: card.set?.name || 'Unknown Set',
        rarity: card.rarity || 'Unknown',
        imageUrl: card.images?.small || '',
        value,
        pricingSource: value > 0 ? 'Pokémon TCG API' : 'Unavailable'
      });
      await loadCollectionCards(selectedCollectionId);
      setMessage(`${card.name} added to your collection.`);
    } catch (error) {
      console.error(error);
      setMessage('Unable to add card to collection.');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveCard = async (cardId) => {
    if (!selectedCollectionId) return;

    setLoading(true);
    try {
      await collectionService.removeCardFromCollection(selectedCollectionId, cardId);
      await loadCollectionCards(selectedCollectionId);
      setMessage('Card removed from collection.');
    } catch (error) {
      console.error(error);
      setMessage('Failed to remove card.');
    } finally {
      setLoading(false);
    }
  };

  const selectedCollection = collections.find((collection) => collection.id === selectedCollectionId);

  return (
    <div className="collections-page">
      <h2>My Collections</h2>

      <div className="collections-tabs">
        <button className={activeTab === 'view' ? 'active' : ''} onClick={() => setActiveTab('view')}>
          View Collections
        </button>
        <button className={activeTab === 'create' ? 'active' : ''} onClick={() => setActiveTab('create')}>
          Create New
        </button>
      </div>

      {message && <p className="notification-message">{message}</p>}

      {activeTab === 'view' && (
        <div className="collections-view-section">
          <div className="collections-container">
            <aside className="collections-sidebar">
              <h3>Your Collections</h3>
              {collections.length === 0 ? (
                <p className="empty-state">No collections yet. Create one to get started.</p>
              ) : (
                collections.map((collection) => (
                  <button
                    key={collection.id}
                    className={selectedCollectionId === collection.id ? 'active' : ''}
                    onClick={() => setSelectedCollectionId(collection.id)}
                  >
                    {collection.name}
                  </button>
                ))
              )}
            </aside>

            <section className="collection-detail-panel">
              {selectedCollection ? (
                <>
                  <div className="collection-summary">
                    <h3>{selectedCollection.name}</h3>
                    <p>{selectedCollection.description}</p>
                    <div className="collection-meta">
                      <span>{selectedCollection.visibility === 'public' ? 'Public' : 'Private'}</span>
                      <span>{collectionCards.length} cards</span>
                      <span>${collectionCards.reduce((sum, card) => sum + (card.value || 0), 0).toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="card-search-panel">
                    <h4>Add Cards</h4>
                    <form onSubmit={handleSearch} className="search-form">
                      <input
                        type="text"
                        placeholder="Search Pokémon cards"
                        value={searchTerm}
                        onChange={(event) => setSearchTerm(event.target.value)}
                      />
                      <button type="submit" className="submit-btn" disabled={loading}>
                        Search
                      </button>
                    </form>

                    {searchResults.length > 0 ? (
                      <div className="search-results">
                        {searchResults.map((card) => (
                          <div key={card.id} className="search-result-item">
                            <div>
                              <strong>{card.name}</strong>
                              <p>{card.set?.name || 'Unknown set'}</p>
                              <p>${getCardValue(card).toFixed(2)}</p>
                            </div>
                            <button className="submit-btn" onClick={() => handleAddCard(card)}>
                              Add Card
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="empty-state">Search for cards and add them to this collection.</p>
                    )}
                  </div>

                  <div className="collection-cards-panel">
                    <h4>Collection Cards</h4>
                    {collectionCards.length === 0 ? (
                      <p className="empty-state">This collection has no cards yet.</p>
                    ) : (
                      <div className="cards-grid">
                        {collectionCards.map((card) => (
                          <div key={card.id} className="collection-card-item">
                            {card.imageUrl ? (
                              <img src={card.imageUrl} alt={card.name} />
                            ) : (
                              <div className="placeholder">No image</div>
                            )}
                            <div className="card-info">
                              <strong>{card.name}</strong>
                              <p>{card.set}</p>
                              <p>${(card.value || 0).toFixed(2)}</p>
                            </div>
                            <button className="remove-card-btn" onClick={() => handleRemoveCard(card.id)}>
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <p className="empty-state">Select a collection to manage cards.</p>
              )}
            </section>
          </div>
        </div>
      )}

      {activeTab === 'create' && (
        <form onSubmit={handleCreateCollection} className="create-collection-form">
          <div className="form-group">
            <label>Collection Name</label>
            <input
              type="text"
              name="name"
              placeholder="e.g., Vintage Charizards"
              value={newCollection.name}
              onChange={(event) => setNewCollection((prev) => ({ ...prev, name: event.target.value }))}
              required
            />
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea
              name="description"
              placeholder="Describe your collection..."
              value={newCollection.description}
              onChange={(event) => setNewCollection((prev) => ({ ...prev, description: event.target.value }))}
            />
          </div>

          <div className="form-group">
            <label>Visibility</label>
            <select
              name="visibility"
              value={newCollection.visibility}
              onChange={(event) => setNewCollection((prev) => ({ ...prev, visibility: event.target.value }))}
            >
              <option value="private">Private</option>
              <option value="public">Public</option>
            </select>
          </div>

          <button type="submit" className="submit-btn" disabled={loading}>
            Create Collection
          </button>
        </form>
      )}
    </div>
  );
}
