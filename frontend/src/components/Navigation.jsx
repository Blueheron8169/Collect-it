import { signOut } from 'firebase/auth';
import { auth } from '../firebase';
import '../styles/navigation.css';

export default function Navigation({ user }) {
  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <nav className="navigation">
      <div className="nav-brand">
        <h1>🎮 Collect It</h1>
      </div>
      
      <ul className="nav-menu">
        <li><a href="/">Dashboard</a></li>
        <li><a href="/collections">Collections</a></li>
        <li><a href="/trade">Trade Evaluator</a></li>
        <li><a href="/settings">Settings</a></li>
      </ul>

      <div className="nav-user">
        <span>{user?.displayName || 'User'}</span>
        <button onClick={handleLogout} className="logout-btn">Logout</button>
      </div>
    </nav>
  );
}
