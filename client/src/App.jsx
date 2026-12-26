import { useCallback, useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';

import { checkHealth } from './api/subscriptionsApi';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import DashboardPage from './pages/DashboardPage';
import AnalyticsPage from './pages/AnalyticsPage';
import GuidesPage from './pages/GuidesPage';
import HelpPage from './pages/HelpPage';
import LoginPage from './pages/LoginPage';

const SESSION_KEY = 'silentkill_demo_user';

const loadSavedUser = () => {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

function App() {
  const [apiStatus, setApiStatus] = useState('checking');
  const [user, setUser] = useState(loadSavedUser);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current));
    }, 3200);
  }, []);

  useEffect(() => {
    let active = true;
    checkHealth()
      .then((res) => {
        if (active) setApiStatus(res?.database === 'connected' ? 'online' : 'offline');
      })
      .catch(() => {
        if (active) setApiStatus('offline');
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSignIn = useCallback((sessionUser) => {
    setUser(sessionUser);
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleSignOut = useCallback(() => {
    setUser(null);
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore storage errors
    }
    showToast('Signed out of demo session');
  }, [showToast]);

  return (
    <div className="app-shell">
      <Navbar apiStatus={apiStatus} user={user} onSignOut={handleSignOut} />

      <main>
        <Routes>
          <Route path="/" element={<HomePage user={user} />} />
          <Route
            path="/dashboard"
            element={
              <DashboardPage onApiStatusChange={setApiStatus} showToast={showToast} />
            }
          />
          <Route
            path="/analytics"
            element={<AnalyticsPage onApiStatusChange={setApiStatus} />}
          />
          <Route
            path="/guides"
            element={
              <GuidesPage
                user={user}
                onApiStatusChange={setApiStatus}
                showToast={showToast}
              />
            }
          />
          <Route path="/help" element={<HelpPage />} />
          <Route
            path="/login"
            element={
              <LoginPage user={user} onSignIn={handleSignIn} showToast={showToast} />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {toast && (
        <div
          className={`toast ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`}
          role="status"
          aria-live="polite"
        >
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}

export default App;
