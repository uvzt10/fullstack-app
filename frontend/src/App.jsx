import React from 'react';
import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';

import NavBar from './components/NavBar';
import HomePage from './pages/HomePage';
import ChannelsPage from './pages/ChannelsPage';
import SettingsPage from './pages/SettingsPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';

import { useAuth } from './context/AuthContext';

function App() {
  const location = useLocation();
  const { token } = useAuth();

  return (
    <div>
      {/* Always show NavBar except on login/register pages */}
      {!['/login', '/register'].includes(location.pathname) && <NavBar />}
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          {/* Protected routes */}
          <Route
            path="/dashboard"
            element={token ? <DashboardPage /> : <Navigate to="/login" />} />
          <Route
            path="/channels"
            element={token ? <ChannelsPage /> : <Navigate to="/login" />} />
          <Route
            path="/settings"
            element={token ? <SettingsPage /> : <Navigate to="/login" />} />
          {/* Fallback */}
          <Route path="*" element={<HomePage />} />
        </Routes>
      </AnimatePresence>
    </div>
  );
}

export default App;