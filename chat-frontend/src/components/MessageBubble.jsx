import './MessageBubble.css';

export default function MessageBubble({ message, isOwn }) {
  const { sender, content, type, timestamp } = message;

  // System notification (JOIN / LEAVE)
  if (type === 'JOIN' || type === 'LEAVE') {
    return (
      <div className="bubble-system" role="status">
        <span className="bubble-system__icon">{type === 'JOIN' ? '👋' : '👋'}</span>
        <span className="bubble-system__text">{content}</span>
        {timestamp && <span className="bubble-system__time">{timestamp}</span>}
      </div>
    );
  }

  return (
    <div className={`bubble-row ${isOwn ? 'bubble-row--own' : ''}`}>
      {!isOwn && (
        <div className="bubble-avatar" aria-hidden>
          {sender?.charAt(0) || '?'}
        </div>
      )}

      <div className={`bubble ${isOwn ? 'bubble--own' : 'bubble--other'}`}>
        {!isOwn && (
          <span className="bubble__sender">{sender}</span>
        )}
        <p className="bubble__content">{content}</p>
        {timestamp && (
          <span className="bubble__time">{timestamp}</span>
        )}
      </div>
    </div>
  );
}
