import { useState, useEffect, useRef, useCallback } from 'react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import axios from 'axios';
import Header from './components/Header';
import ChatWindow from './components/ChatWindow';
import MessageInput from './components/MessageInput';
import UserSetup from './components/UserSetup';
import './App.css';

const API_BASE = import.meta.env.VITE_API_BASE || '';

function App() {
  const [username, setUsername]     = useState('');
  const [messages, setMessages]     = useState([]);
  const [connected, setConnected]   = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [showSetup, setShowSetup]   = useState(true);
  const [error, setError]           = useState(null);
  const clientRef = useRef(null);

  /** Load message history from REST API. */
  const loadHistory = useCallback(async () => {
    try {
      const res = await axios.get(`${API_BASE}/api/messages`);
      setMessages(res.data);
    } catch (err) {
      console.error('Failed to load history:', err);
      setError('Could not load message history.');
    }
  }, []);

  /** Connect to STOMP WebSocket. */
  const connect = useCallback((name) => {
    const client = new Client({
      webSocketFactory: () => new SockJS(`${API_BASE}/ws`),
      reconnectDelay: 5000,
      onConnect: () => {
        setConnected(true);
        setError(null);

        client.subscribe('/topic/messages', (frame) => {
          const msg = JSON.parse(frame.body);
          setMessages(prev => [...prev, msg]);
          if (msg.type === 'JOIN') {
            setOnlineUsers(prev => [...new Set([...prev, msg.sender])]);
          }
        });

        // Announce join
        client.publish({
          destination: '/app/chat.join',
          body: JSON.stringify({ sender: name, type: 'JOIN' }),
        });
      },
      onDisconnect: () => {
        setConnected(false);
      },
      onStompError: (frame) => {
        console.error('STOMP error:', frame);
        setError('Connection error. Retrying…');
      },
    });

    client.activate();
    clientRef.current = client;
  }, []);

  /** Send a chat message over WebSocket. */
  const sendMessage = useCallback((content) => {
    if (clientRef.current?.connected && content.trim()) {
      clientRef.current.publish({
        destination: '/app/chat.send',
        body: JSON.stringify({
          sender: username,
          content: content.trim(),
          type: 'CHAT',
        }),
      });
    }
  }, [username]);

  /** Handle username form submission. */
  const handleJoin = async (name) => {
    setUsername(name);
    setShowSetup(false);
    setOnlineUsers([name]);
    await loadHistory();
    connect(name);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => { clientRef.current?.deactivate(); };
  }, []);

  return (
    <div className="app-root">
      {showSetup && <UserSetup onJoin={handleJoin} />}

      <Header username={username} connected={connected} onlineCount={onlineUsers.length} />

      {error && (
        <div style={{
          padding: '8px 16px',
          background: 'rgba(239,68,68,0.12)',
          border: '1px solid rgba(239,68,68,0.3)',
          borderRadius: '8px',
          color: '#fca5a5',
          fontSize: '13px',
        }}>
          ⚠️ {error}
        </div>
      )}

      <div className="app-body">
        <ChatWindow
          messages={messages}
          username={username}
          onlineUsers={onlineUsers}
        />
        <MessageInput onSend={sendMessage} connected={connected} />
      </div>
    </div>
  );
}

export default App;
