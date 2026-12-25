const Navbar = ({ apiStatus, onAddClick }) => {
  const statusLabel =
    apiStatus === 'online'
      ? 'API Live'
      : apiStatus === 'offline'
        ? 'API Offline'
        : 'Checking...';

  return (
    <header className="navbar">
      <div className="brand">
        <div className="brand-mark" aria-hidden="true">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="6" cy="6" r="3" />
            <circle cx="6" cy="18" r="3" />
            <line x1="20" y1="4" x2="8.12" y2="15.88" />
            <line x1="14.47" y1="14.48" x2="20" y2="20" />
            <line x1="8.12" y1="8.12" x2="12" y2="12" />
          </svg>
        </div>
        <div>
          <h1 className="brand-title">
            SilentKill
            <span className={`api-status ${apiStatus}`}>
              <span className="status-dot" />
              {statusLabel}
            </span>
          </h1>
          <p className="brand-tagline">
            Catch notice-period lock-ins and expiring free trials before charges hit.
          </p>
        </div>
      </div>

      <button type="button" className="btn btn-primary" onClick={onAddClick}>
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
        Add Subscription
      </button>
    </header>
  );
};

export default Navbar;
