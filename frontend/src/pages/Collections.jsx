import { useState, useEffect } from 'react';
import '../styles/collections.css';

export default function Collections({ user }) {
  const [activeTab, setActiveTab] = useState('view');

  return (
    <div className="collections-page">
      <h2>My Collections</h2>
      
      <div className="collections-tabs">
        <button 
          className={activeTab === 'view' ? 'active' : ''} 
          onClick={() => setActiveTab('view')}
        >
          View Collections
        </button>
        <button 
          className={activeTab === 'create' ? 'active' : ''} 
          onClick={() => setActiveTab('create')}
        >
          Create New
        </button>
      </div>

      {activeTab === 'view' && <ViewCollections user={user} />}
      {activeTab === 'create' && <CreateCollection user={user} />}
    </div>
  );
}

function ViewCollections({ user }) {
  return (
    <div className="collections-container">
      <p>Collections will be displayed here</p>
    </div>
  );
}

function CreateCollection({ user }) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    visibility: 'private'
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log('Creating collection:', formData);
  };

  return (
    <form onSubmit={handleSubmit} className="create-collection-form">
      <div className="form-group">
        <label>Collection Name</label>
        <input
          type="text"
          name="name"
          placeholder="e.g., Vintage Charizards"
          value={formData.name}
          onChange={handleChange}
          required
        />
      </div>

      <div className="form-group">
        <label>Description</label>
        <textarea
          name="description"
          placeholder="Describe your collection..."
          value={formData.description}
          onChange={handleChange}
        />
      </div>

      <div className="form-group">
        <label>Visibility</label>
        <select name="visibility" value={formData.visibility} onChange={handleChange}>
          <option value="private">Private</option>
          <option value="public">Public</option>
        </select>
      </div>

      <button type="submit" className="submit-btn">Create Collection</button>
    </form>
  );
}
