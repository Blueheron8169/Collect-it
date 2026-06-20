export default function Settings({ user }) {
  return (
    <div className="settings-page">
      <h2>Settings</h2>
      <div className="settings-container">
        <h3>User Profile</h3>
        <p>Email: {user?.email}</p>
        <p>Name: {user?.displayName}</p>
        
        <h3>Preferences</h3>
        <div className="form-group">
          <label>Currency: <select><option>USD</option><option>EUR</option><option>GBP</option></select></label>
        </div>
        <div className="form-group">
          <label>Theme: <select><option>Light</option><option>Dark</option></select></label>
        </div>
      </div>
    </div>
  );
}
