import React, { useContext, useState, useEffect } from 'react';
import { HashRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { DataContext, DataProvider } from './context/DataContext';
import Dashboard from './pages/Dashboard';
import DailySheet from './pages/DailySheet';
import StockSheet from './pages/StockSheet';
import PartyLedger from './pages/PartyLedger';
import Payments from './pages/Payments';
import { COMPANY_NAME } from './config';
import './styles/global.css';

function AppContent() {
  const { darkMode, setDarkMode, isLoading } = useContext(DataContext);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const location = useLocation();

  useEffect(() => {
    // Close sidebar on mobile
    if (window.innerWidth <= 768) {
      setSidebarOpen(false);
    }
  }, []);

  useEffect(() => {
    // Update body class for dark mode
    if (darkMode) {
      document.body.classList.add('dark-mode');
    } else {
      document.body.classList.remove('dark-mode');
    }
  }, [darkMode]);

  const menuItems = [
    { label: 'Dashboard', path: '/', icon: '📈' },
    { label: 'Daily Sheet', path: '/daily-sheet', icon: '📊' },
    { label: 'Stock Sheet', path: '/stock-sheet', icon: '📦' },
    { label: 'Party Ledger', path: '/party-ledger', icon: '👥' },
    { label: 'Payments', path: '/payments', icon: '💳' }
  ];

  const isActive = (path) => location.pathname === path;

  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: 'linear-gradient(135deg, #1e40af 0%, #4f46e5 60%, #7c3aed 100%)' }}>
        <div style={{ textAlign: 'center', color: 'white' }}>
          <div style={{ fontSize: '52px', marginBottom: '20px', animation: 'spin 1.5s linear infinite', display: 'inline-block' }}>⚙️</div>
          <p style={{ fontSize: '22px', fontWeight: 800, letterSpacing: '-0.02em' }}>StockPro</p>
          <p style={{ opacity: 0.7, marginTop: '6px', fontSize: '14px' }}>Loading your data...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', height: '100vh', backgroundColor: darkMode ? '#0d1117' : '#f0f4ff', color: darkMode ? '#e2e8f0' : '#1e293b', overflow: 'hidden' }}>
      {/* Sidebar */}
      <div className={`sidebar ${darkMode ? 'dark' : ''}`} style={{
        width: sidebarOpen ? '240px' : '0px',
        minWidth: sidebarOpen ? '240px' : '0px',
        padding: sidebarOpen ? '20px 14px' : '0',
        overflow: 'hidden'
      }}>
        {/* Logo */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px', paddingBottom: '16px', borderBottom: '1px solid rgba(255,255,255,0.12)' }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: '18px', letterSpacing: '-0.02em' }}>StockPro</div>
            <div style={{ fontSize: '11px', opacity: 0.6, marginTop: '2px' }}>Trading Management</div>
          </div>
          <button onClick={() => setSidebarOpen(false)} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: 'white', width: '28px', height: '28px', borderRadius: '6px', cursor: 'pointer', fontSize: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          {menuItems.map(item => (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => window.innerWidth <= 768 && setSidebarOpen(false)}
              className={`sidebar-item ${isActive(item.path) ? 'active' : ''}`}
            >
              <span style={{ fontSize: '18px', width: '24px', textAlign: 'center' }}>{item.icon}</span>
              <span style={{ fontSize: '14px' }}>{item.label}</span>
            </Link>
          ))}
        </nav>
      </div>

      {/* Main Content */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
        {/* Header */}
        <div className='header' style={{ position: 'relative' }}>
          {/* Left — menu button + date */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {!sidebarOpen && (
              <button onClick={() => setSidebarOpen(true)} className='btn btn-secondary' style={{ padding: '8px 12px' }}>
                ☰
              </button>
            )}
            <div style={{ fontSize: '11px', color: darkMode ? '#64748b' : '#94a3b8' }}>
              {new Date().toLocaleDateString('en-PK', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </div>
          </div>

          {/* Center — company name */}
          <div style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)', fontSize: '22px', fontWeight: 900, color: darkMode ? '#f1f5f9' : '#1e293b', letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>
            {COMPANY_NAME.toUpperCase()}
          </div>

          {/* Right — dark mode toggle */}
          <button
            onClick={() => setDarkMode(!darkMode)}
            className='btn btn-secondary'
            title={darkMode ? 'Light Mode' : 'Dark Mode'}
            style={{ fontSize: '16px', padding: '8px 14px' }}
          >
            {darkMode ? '☀️' : '🌙'}
          </button>
        </div>

        {/* Page Content */}
        <div style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden' }}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/daily-sheet" element={<DailySheet />} />
            <Route path="/stock-sheet" element={<StockSheet />} />
            <Route path="/party-ledger" element={<PartyLedger />} />
            <Route path="/payments" element={<Payments />} />
          </Routes>
        </div>
      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}

function App() {
  return (
    <Router>
      <DataProvider>
        <AppContent />
      </DataProvider>
    </Router>
  );
}

export default App;