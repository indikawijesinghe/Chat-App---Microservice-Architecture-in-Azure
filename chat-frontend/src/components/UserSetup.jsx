import { useState } from 'react';
import './UserSetup.css';

const AVATARS = ['🚀', '🦊', '🐉', '🌊', '⚡', '🎯', '🔥', '🌙', '💎', '🎲'];

export default function UserSetup({ onJoin }) {
  const [name, setName]     = useState('');
  const [avatar, setAvatar] = useState(AVATARS[0]);
  const [error, setError]   = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a username.');
      return;
    }
    if (trimmed.length < 2) {
      setError('Username must be at least 2 characters.');
      return;
    }
    onJoin(`${avatar} ${trimmed}`);
  };

  return (
    <div className="setup-overlay" aria-modal="true" role="dialog">
      <div className="setup-card glass">
        {/* Azure logo */}
        <div className="setup-icon">
          <svg width="48" height="48" viewBox="0 0 96 96" fill="none">
            <path d="M33.1 6L12 71.4h20.2l11.2-32.5L62 81.8l-8.1-13.5L33.1 6z" fill="#50b0ff"/>
            <path d="M55.4 17.3l-15 43.4 21.7.1L84 90 55.4 17.3z" fill="#0078d4"/>
          </svg>
        </div>

        <h2 className="setup-title text-gradient">Welcome to AzureChat</h2>
        <p className="setup-subtitle">Real-time chat powered by Azure AKS + Spring Boot</p>

        <form onSubmit={handleSubmit} className="setup-form" id="user-setup-form">
          {/* Avatar picker */}
          <div className="avatar-row">
            {AVATARS.map(a => (
              <button
                key={a}
                type="button"
                className={`avatar-btn ${avatar === a ? 'avatar-btn--active' : ''}`}
                onClick={() => setAvatar(a)}
                aria-label={`Select avatar ${a}`}
              >
                {a}
              </button>
            ))}
          </div>

          <div className="input-group">
            <label className="input-label" htmlFor="username-input">Your name</label>
            <input
              id="username-input"
              type="text"
              value={name}
              onChange={e => { setName(e.target.value); setError(''); }}
              placeholder="Enter your name…"
              maxLength={30}
              autoFocus
              className="setup-input"
              autoComplete="off"
            />
            {error && <span className="input-error">{error}</span>}
          </div>

          <button type="submit" className="btn-primary setup-submit" id="join-chat-btn">
            <span>Join Chat</span>
            <span>→</span>
          </button>
        </form>

        <div className="setup-footer">
          <span className="tech-pill">☸️ AKS</span>
          <span className="tech-pill">🍃 Spring Boot</span>
          <span className="tech-pill">⚛️ React</span>
          <span className="tech-pill">🔑 Key Vault</span>
        </div>
      </div>
    </div>
  );
}
