import { useState } from 'react';
import '../styles/trade.css';

export default function TradeEvaluator({ user }) {
  const [yourCards, setYourCards] = useState([]);
  const [theirCards, setTheirCards] = useState([]);
  const [tradeVerdict, setTradeVerdict] = useState(null);

  const yourTotal = yourCards.reduce((sum, card) => sum + (card.value || 0), 0);
  const theirTotal = theirCards.reduce((sum, card) => sum + (card.value || 0), 0);
  const difference = theirTotal - yourTotal;

  const getVerdict = () => {
    const percentDiff = (Math.abs(difference) / Math.max(yourTotal, theirTotal)) * 100;
    
    if (percentDiff < 5) return { status: 'fair', label: '🟢 Fair Trade', color: '#4CAF50' };
    if (difference > 0) return { status: 'gain', label: '🟡 Gain for You', color: '#FFC107' };
    return { status: 'loss', label: '🔴 Loss for You', color: '#F44336' };
  };

  const verdict = getVerdict();

  return (
    <div className="trade-evaluator">
      <h2>Trade Evaluator</h2>

      <div className="trade-container">
        <div className="trade-side your-side">
          <h3>Your Cards</h3>
          <div className="cards-list">
            {yourCards.length === 0 ? (
              <p className="empty">Click "Add Card" to start</p>
            ) : (
              yourCards.map((card, idx) => (
                <div key={idx} className="card-item">
                  <span>{card.name}</span>
                  <span>${card.value}</span>
                </div>
              ))
            )}
          </div>
          <button className="add-card-btn">+ Add Card</button>
          <div className="total">Total: ${yourTotal.toFixed(2)}</div>
        </div>

        <div className="trade-verdict">
          <div style={{ color: verdict.color, fontSize: '24px', marginBottom: '10px' }}>
            {verdict.label}
          </div>
          <div className="vs">VS</div>
          <div className="difference">
            Difference: ${Math.abs(difference).toFixed(2)}
          </div>
        </div>

        <div className="trade-side their-side">
          <h3>Their Cards</h3>
          <div className="cards-list">
            {theirCards.length === 0 ? (
              <p className="empty">Click "Add Card" to start</p>
            ) : (
              theirCards.map((card, idx) => (
                <div key={idx} className="card-item">
                  <span>{card.name}</span>
                  <span>${card.value}</span>
                </div>
              ))
            )}
          </div>
          <button className="add-card-btn">+ Add Card</button>
          <div className="total">Total: ${theirTotal.toFixed(2)}</div>
        </div>
      </div>

      <div className="trade-actions">
        <textarea placeholder="Add notes about this trade..." className="trade-notes" />
        <button className="submit-trade-btn">Send Trade Proposal</button>
      </div>
    </div>
  );
}
