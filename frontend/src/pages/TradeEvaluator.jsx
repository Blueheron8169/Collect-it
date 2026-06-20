import { useState } from 'react';
import '../styles/trade.css';
import cardService from '../services/cardService';

export default function TradeEvaluator({ user }) {
  const [yourCards, setYourCards] = useState([]);
  const [theirCards, setTheirCards] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchSide, setSearchSide] = useState('yours');
  const [tradeNotes, setTradeNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const yourTotal = yourCards.reduce((sum, card) => sum + (card.value || 0), 0);
  const theirTotal = theirCards.reduce((sum, card) => sum + (card.value || 0), 0);
  const difference = theirTotal - yourTotal;

  const getVerdict = () => {
    if (yourTotal === 0 && theirTotal === 0) {
      return { status: 'empty', label: 'Add cards to evaluate a trade', color: '#666' };
    }

    const percentDiff = (Math.abs(difference) / Math.max(yourTotal, theirTotal, 1)) * 100;

    if (percentDiff < 5) return { status: 'fair', label: '🟢 Fair Trade', color: '#4CAF50' };
    if (difference > 0) return { status: 'gain', label: '🟡 Gain for You', color: '#FFC107' };
    return { status: 'loss', label: '🔴 Loss for You', color: '#F44336' };
  };

  const verdict = getVerdict();

  const getCardValue = (card) => {
    return (
      card.tcgplayer?.prices?.averageSellPrice ||
      card.cardmarket?.prices?.averageSellPrice ||
      card.cardmarket?.prices?.averageSellPrice ||
      0
    );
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
      setMessage(results.length > 0 ? `Found ${results.length} cards.` : 'No cards matched that search.');
    } catch (error) {
      console.error(error);
      setMessage('Card search failed.');
    } finally {
      setLoading(false);
    }
  };

  const addCardToSide = (card, side) => {
    const cardEntry = {
      id: card.id,
      name: card.name,
      value: getCardValue(card),
      imageUrl: card.images?.small || '',
      setName: card.set?.name || 'Unknown Set'
    };

    if (side === 'yours') {
      setYourCards((prev) => [...prev, cardEntry]);
    } else {
      setTheirCards((prev) => [...prev, cardEntry]);
    }

    setMessage(`${card.name} added to ${side === 'yours' ? 'your cards' : 'their cards'}.`);
  };

  const removeCard = (index, side) => {
    if (side === 'yours') {
      setYourCards((prev) => prev.filter((_, idx) => idx !== index));
    } else {
      setTheirCards((prev) => prev.filter((_, idx) => idx !== index));
    }
  };

  return (
    <div className="trade-evaluator">
      <h2>Trade Evaluator</h2>
      {message && <p className="notification-message">{message}</p>}

      <div className="trade-search-panel">
        <div className="search-controls">
          <form onSubmit={handleSearch} className="search-form">
            <input
              type="text"
              placeholder="Search Pokémon cards by name"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
            <button type="submit" className="submit-btn" disabled={loading}>
              Search
            </button>
          </form>

          <div className="trade-side-selector">
            <button
              type="button"
              className={searchSide === 'yours' ? 'active' : ''}
              onClick={() => setSearchSide('yours')}
            >
              Add to Your Cards
            </button>
            <button
              type="button"
              className={searchSide === 'theirs' ? 'active' : ''}
              onClick={() => setSearchSide('theirs')}
            >
              Add to Their Cards
            </button>
          </div>
        </div>

        {searchResults.length > 0 && (
          <div className="search-results">
            {searchResults.map((card) => (
              <div key={card.id} className="search-result-item">
                <div>
                  <strong>{card.name}</strong>
                  <p>{card.set?.name || 'Unknown set'}</p>
                  <p>${getCardValue(card).toFixed(2)}</p>
                </div>
                <button className="submit-btn" onClick={() => addCardToSide(card, searchSide)}>
                  Add to {searchSide === 'yours' ? 'Your Cards' : 'Their Cards'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="trade-container">
        <div className="trade-side your-side">
          <h3>Your Cards</h3>
          <div className="cards-list">
            {yourCards.length === 0 ? (
              <p className="empty">Add your cards from search above.</p>
            ) : (
              yourCards.map((card, idx) => (
                <div key={`${card.id}-${idx}`} className="card-item">
                  <span>{card.name}</span>
                  <span>${card.value.toFixed(2)}</span>
                  <button className="remove-small-btn" onClick={() => removeCard(idx, 'yours')}>
                    ✕
                  </button>
                </div>
              ))
            )}
          </div>
          <div className="total">Total: ${yourTotal.toFixed(2)}</div>
        </div>

        <div className="trade-verdict">
          <div style={{ color: verdict.color, fontSize: '24px', marginBottom: '10px' }}>
            {verdict.label}
          </div>
          <div className="vs">VS</div>
          <div className="difference">Difference: ${Math.abs(difference).toFixed(2)}</div>
        </div>

        <div className="trade-side their-side">
          <h3>Their Cards</h3>
          <div className="cards-list">
            {theirCards.length === 0 ? (
              <p className="empty">Add their cards from search above.</p>
            ) : (
              theirCards.map((card, idx) => (
                <div key={`${card.id}-${idx}`} className="card-item">
                  <span>{card.name}</span>
                  <span>${card.value.toFixed(2)}</span>
                  <button className="remove-small-btn" onClick={() => removeCard(idx, 'theirs')}>
                    ✕
                  </button>
                </div>
              ))
            )}
          </div>
          <div className="total">Total: ${theirTotal.toFixed(2)}</div>
        </div>
      </div>

      <div className="trade-actions">
        <textarea
          value={tradeNotes}
          onChange={(event) => setTradeNotes(event.target.value)}
          placeholder="Add notes about this trade..."
          className="trade-notes"
        />
        <button className="submit-trade-btn" type="button">
          Save Trade Notes
        </button>
      </div>
    </div>
  );
}
