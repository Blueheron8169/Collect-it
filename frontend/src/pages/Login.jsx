import { useState } from 'react';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { auth } from '../firebase';
import '../styles/login.css';

const provider = new GoogleAuthProvider();

export default function Login() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      await signInWithPopup(auth, provider);
      // User will be automatically redirected to dashboard
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <h1>🎮 Collect It</h1>
          <p>Premium Pokémon TCG Collection Management</p>
        </div>

        <div className="login-body">
          <p className="login-description">
            Manage your Pokémon card collection, track market values, and evaluate trades in real-time.
          </p>

          <button 
            onClick={handleGoogleSignIn} 
            disabled={loading}
            className="google-signin-btn"
          >
            {loading ? 'Signing in...' : '🔐 Sign in with Google'}
          </button>

          {error && <p className="error-message">{error}</p>}

          <div className="login-features">
            <h3>Features:</h3>
            <ul>
              <li>✅ Create & manage collections</li>
              <li>📊 Real-time card valuations</li>
              <li>⚖️ Trade evaluator with fairness analysis</li>
              <li>🤖 AI-powered grading estimates</li>
              <li>💰 Portfolio tracking & insights</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
