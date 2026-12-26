import { Link, NavLink } from 'react-router-dom';

const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/analytics', label: 'Analytics' },
  { to: '/guides', label: 'Guides' },
  { to: '/help', label: 'Help' },
];

const Navbar = ({ apiStatus, user, onSignOut }) => {
  const statusLabel =
    apiStatus === 'online'
      ? 'API Live'
      : apiStatus === 'offline'
        ? 'API Offline'
        : 'Checking';

  const initial = (user?.name || user?.email || 'U').trim().charAt(0).toUpperCase();

  return (
    <header className="navbar navbar-sticky">
      <Link to="/" className="navbar-brand-link">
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
            <div className="brand-title">SilentKill</div>
            <p className="brand-tagline">Lock-in defense</p>
          </div>
        </div>
      </Link>

      <nav className="nav-links" aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            {item.label}
          </NavLink>
        ))}
        {!user && (
          <NavLink
            to="/login"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            Login
          </NavLink>
        )}
      </nav>

      <div className="navbar-right">
        <span className={`api-status ${apiStatus}`} title="Express + MongoDB API status">
          <span className="status-dot" />
          {statusLabel}
        </span>

        {user ? (
          <div className="user-badge">
            <span className="user-avatar" aria-hidden="true">
              {initial}
            </span>
            <span>{user.name || user.email}</span>
            <button
              type="button"
              className="user-signout-btn"
              onClick={onSignOut}
              title="Sign out of demo session"
            >
              Sign out
            </button>
          </div>
        ) : (
          <Link to="/login" className="btn btn-primary btn-sm">
            Sign In
          </Link>
        )}
      </div>
    </header>
  );
};

export default Navbar;
