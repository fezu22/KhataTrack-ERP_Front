import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { AuthProvider, useAuth } from './auth/AuthContext.jsx';
import LoginView from './auth/LoginView.jsx';
import OneTab from './auth/OneTab.jsx';
import './style.css';

function Gate() {
  const { status } = useAuth();
  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-slate-400">
        Loading…
      </div>
    );
  }
  // 'offline' = logged in but the server did not answer. Keep working on this
  // device's copy; it is saved once the server is back.
  if (status === 'authed' || status === 'offline') return <OneTab><App /></OneTab>;
  return <LoginView />;
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthProvider>
      <Gate />
    </AuthProvider>
  </React.StrictMode>
);
