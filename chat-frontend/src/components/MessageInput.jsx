import { useState, useRef } from 'react';
import './MessageInput.css';

const SendIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
       strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="22" y1="2" x2="11" y2="13" />
    <polygon points="22 2 15 22 11 13 2 9 22 2" />
  </svg>
);

export default function MessageInput({ onSend, connected }) {
  const [text, setText] = useState('');
  const inputRef = useRef(null);

  const handleSend = () => {
    if (text.trim() && connected) {
      onSend(text.trim());
      setText('');
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="input-bar glass" role="form" aria-label="Message input">
      <div className="input-bar__connection">
        <span className={`conn-dot ${connected ? 'conn-dot--live' : 'conn-dot--dead'}`} />
        <span className="conn-label">
          {connected ? 'Live' : 'Connecting…'}
        </span>
      </div>

      <input
        ref={inputRef}
        id="message-input"
        type="text"
        value={text}
        onChange={e => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={connected ? 'Type a message… (Enter to send)' : 'Connecting to server…'}
        disabled={!connected}
        maxLength={2000}
        className="input-bar__field"
        autoComplete="off"
        aria-label="Chat message"
      />

      <div className="input-bar__actions">
        <span className="char-count" style={{ opacity: text.length > 1800 ? 1 : 0 }}>
          {text.length}/2000
        </span>
        <button
          id="send-message-btn"
          onClick={handleSend}
          disabled={!connected || !text.trim()}
          className="send-btn btn-primary"
          aria-label="Send message"
          title="Send (Enter)"
        >
          <SendIcon />
          <span>Send</span>
        </button>
      </div>
    </div>
  );
}
