import { useEffect, useRef } from 'react';
import MessageBubble from './MessageBubble';
import './ChatWindow.css';

export default function ChatWindow({ messages, username, onlineUsers }) {
  const bottomRef = useRef(null);

  // Auto-scroll to the newest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="chat-window glass">
      {/* Online users sidebar strip */}
      <div className="chat-sidebar">
        <div className="sidebar-label">ONLINE</div>
        {onlineUsers.length === 0 ? (
          <span className="sidebar-empty">—</span>
        ) : (
          onlineUsers.map((u, i) => (
            <div key={i} className="sidebar-user" title={u}>
              <span className="sidebar-user__dot" />
              <span className="sidebar-user__name">{u}</span>
            </div>
          ))
        )}
      </div>

      {/* Message list */}
      <div className="chat-messages" id="chat-messages-list">
        {messages.length === 0 ? (
          <div className="chat-empty">
            <div className="chat-empty__icon">💬</div>
            <p className="chat-empty__text">No messages yet.</p>
            <p className="chat-empty__sub">Be the first to say hello!</p>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <MessageBubble
              key={idx}
              message={msg}
              isOwn={msg.sender === username}
            />
          ))
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
