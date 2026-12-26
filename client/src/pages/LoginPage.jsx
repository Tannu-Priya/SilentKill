import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const LoginPage = ({ user, onSignIn, showToast }) => {
  const [mode, setMode] = useState('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [imgState, setImgState] = useState('loading');

  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 4) {
      setError('Password must be at least 4 characters.');
      return;
    }
    if (mode === 'signup' && !name.trim()) {
      setError('Please enter your display name.');
      return;
    }

    const displayName =
      mode === 'signup' ? name.trim() : cleanEmail.split('@')[0].replace(/[._-]+/g, ' ');

    const sessionUser = {
      name: displayName.charAt(0).toUpperCase() + displayName.slice(1),
      email: cleanEmail,
      signedInAt: new Date().toISOString(),
    };

    onSignIn(sessionUser);
    showToast?.(
      mode === 'signup'
        ? `Welcome to SilentKill, ${sessionUser.name}!`
        : `Signed in as ${sessionUser.name}`
    );
    navigate('/dashboard');
  };

  const handleDemoUser = () => {
    const demoSession = {
      name: 'Demo User',
      email: 'demo@silentkill.app',
      isDemo: true,
      signedInAt: new Date().toISOString(),
    };
    onSignIn(demoSession);
    showToast?.('Entered as Demo User — explore the live dashboard!');
    navigate('/dashboard');
  };

  return (
    <div className="auth-layout page-enter">
      <section className="auth-card">
        <div className="page-eyebrow">Client Demo Session</div>
        <h1 className="page-title">
          {mode === 'signin' ? 'Welcome back' : 'Create your account'}
        </h1>
        <p className="page-subtitle">
          {user
            ? `Currently signed in as ${user.name} (${user.email}). Sign in again to switch.`
            : 'Access your SilentKill lock-in dashboard and personalized cancellation playbooks.'}
        </p>

        <div className="auth-toggle" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signin'}
            className={`auth-toggle-btn ${mode === 'signin' ? 'active' : ''}`}
            onClick={() => {
              setMode('signin');
              setError('');
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            className={`auth-toggle-btn ${mode === 'signup' ? 'active' : ''}`}
            onClick={() => {
              setMode('signup');
              setError('');
            }}
          >
            Create Account
          </button>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {error && <div className="form-error">{error}</div>}

          {mode === 'signup' && (
            <div className="form-field">
              <label htmlFor="auth-name">Full Name</label>
              <input
                id="auth-name"
                type="text"
                className="form-input"
                placeholder="Alex Rivera"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
              />
            </div>
          )}

          <div className="form-field">
            <label htmlFor="auth-email">Email Address</label>
            <input
              id="auth-email"
              type="email"
              className="form-input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              type="password"
              className="form-input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }}>
            {mode === 'signin' ? 'Sign In to Dashboard' : 'Create Demo Account'}
          </button>
        </form>

        <div className="auth-divider">or explore instantly</div>

        <button
          type="button"
          className="btn btn-emerald btn-lg"
          style={{ width: '100%' }}
          onClick={handleDemoUser}
        >
          Continue as Demo User →
        </button>

        <div className="auth-demo-note">
          <strong>Lightweight Demo Mode:</strong> Authentication stores a local session in{' '}
          <code>localStorage</code> without altering the Express backend or exposing passwords.
          No real credentials are sent to any server.
        </div>
      </section>

      <aside className="auth-visual-card" aria-label="SilentKill 3D preview card">
        {imgState !== 'error' && (
          <img
            src="/media/auth-3d.jpg"
            alt=""
            className="auth-visual-img"
            style={{ opacity: imgState === 'loaded' ? 1 : 0 }}
            onLoad={() => setImgState('loaded')}
            onError={() => setImgState('error')}
          />
        )}

        {imgState !== 'loaded' && (
          <div
            style={{
              position: 'relative',
              zIndex: 2,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
            }}
          >
            <div className="auth-3d-scene" aria-hidden="true">
              <div className="auth-3d-ring" />
              <div className="auth-3d-ring auth-3d-ring-2" />
              <div className="auth-3d-core">
                <svg
                  width="44"
                  height="44"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  <polyline points="9 12 11 14 15 10" />
                </svg>
              </div>
            </div>

            <div className="auth-visual-caption">
              <h3>Stay ahead of auto-renewals</h3>
              <p>
                Visualize your true notice-period deadlines, friction levels, and total annualized
                savings from one sleek command center.
              </p>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};

export default LoginPage;
