import './Header.css';

const AzureIcon = () => (
  <svg width="28" height="28" viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M33.1 6L12 71.4h20.2l11.2-32.5L62 81.8l-8.1-13.5L33.1 6z" fill="#50b0ff"/>
    <path d="M55.4 17.3l-15 43.4 21.7.1L84 90 55.4 17.3z" fill="#0078d4"/>
  </svg>
);

const StatusDot = ({ connected }) => (
  <span
    className={`status-dot ${connected ? 'status-dot--online' : 'status-dot--offline'}`}
    title={connected ? 'Connected' : 'Disconnected'}
  />
);

export default function Header({ username, connected, onlineCount }) {
  return (
    <header className="header glass glow-blue">
      <div className="header__brand">
        <AzureIcon />
        <div className="header__title-group">
          <h1 className="header__title text-gradient">AzureChat</h1>
          <span className="header__subtitle">Microservices on AKS</span>
        </div>
      </div>

      <div className="header__badges">
        <span className="badge badge--tech">Spring Boot 3</span>
        <span className="badge badge--tech">AKS</span>
        <span className="badge badge--tech">WebSocket</span>
      </div>

      <div className="header__meta">
        {onlineCount > 0 && (
          <span className="online-count">
            <span className="online-count__dot" />
            {onlineCount} online
          </span>
        )}
        <div className="header__user">
          <StatusDot connected={connected} />
          <span className="header__username">{username || 'Guest'}</span>
        </div>
      </div>
    </header>
  );
}
