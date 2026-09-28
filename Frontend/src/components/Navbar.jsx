import React from 'react';
import { useApp } from '../context/AppContext';

const Navbar = ({ onNavigate, currentPage }) => {
  const { currentUser, logout, incomingRequests, pendingIncomingCount, myBorrows, listings } = useApp();
  
  const myListingsCount = listings.filter(l => 
    l.lender === 'You' || 
    (currentUser && (l.lenderId === currentUser._id || l.lenderId?._id === currentUser._id || l.lender === currentUser.name))
  ).length;

  const totalBadges = pendingIncomingCount + myBorrows.length;
  const userInitial = (currentUser?.name || 'Shahadat').charAt(0).toUpperCase();

  const navStyle = {
    position: 'fixed',
    top: 0, left: 0, right: 0,
    zIndex: 50,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 2rem',
    height: '64px',
    background: 'rgba(10, 10, 15, 0.88)',
    backdropFilter: 'blur(20px)',
    borderBottom: '1px solid rgba(139, 92, 246, 0.12)',
  };

  const linkStyle = (page) => ({
    color: currentPage === page ? '#a78bfa' : '#94a3b8',
    textDecoration: 'none',
    fontSize: '0.9rem',
    fontWeight: currentPage === page ? 600 : 500,
    cursor: 'pointer',
    transition: 'color 0.2s',
    background: 'none',
    border: 'none',
    fontFamily: 'Inter, sans-serif',
  });

  return (
    <nav style={navStyle}>
      {/* Logo */}
      <span
        style={{
          fontFamily: "'Space Grotesk', sans-serif",
          fontSize: '1.5rem',
          fontWeight: 700,
          background: 'linear-gradient(135deg, #8b5cf6, #06b6d4)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          cursor: 'pointer',
          letterSpacing: '-0.02em',
        }}
        onClick={() => onNavigate('home')}
      >CirculateX</span>

      {/* Nav Links */}
      <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
        <button style={linkStyle('home')} onClick={() => onNavigate('home')}
          onMouseEnter={e => e.target.style.color = '#f1f5f9'}
          onMouseLeave={e => e.target.style.color = currentPage === 'home' ? '#a78bfa' : '#94a3b8'}
        >Home</button>

        <button style={linkStyle('main')} onClick={() => onNavigate('main')}
          onMouseEnter={e => e.target.style.color = '#f1f5f9'}
          onMouseLeave={e => e.target.style.color = currentPage === 'main' ? '#a78bfa' : '#94a3b8'}
        >Marketplace</button>

        {/* Dashboard with real-time notification indicator */}
        <button
          onClick={() => onNavigate('dashboard')}
          style={{ ...linkStyle('dashboard'), position: 'relative' }}
          onMouseEnter={e => e.target.style.color = '#f1f5f9'}
          onMouseLeave={e => e.target.style.color = currentPage === 'dashboard' ? '#a78bfa' : '#94a3b8'}
        >
          Dashboard
          {pendingIncomingCount > 0 ? (
            <span style={{
              position: 'absolute', top: '-6px', right: '-12px',
              background: '#ec4899',
              borderRadius: '100px',
              fontSize: '0.62rem', fontWeight: 800, color: '#fff',
              padding: '1px 6px',
              animation: 'pulse 1.5s infinite',
            }}>
              {pendingIncomingCount}
            </span>
          ) : totalBadges > 0 ? (
            <span style={{
              position: 'absolute', top: '-5px', right: '-10px',
              width: '16px', height: '16px',
              background: '#8b5cf6',
              borderRadius: '50%',
              fontSize: '0.6rem', fontWeight: 700, color: '#fff',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              pointerEvents: 'none',
            }}>
              {totalBadges}
            </span>
          ) : null}
        </button>

        {/* Auth CTA or User Avatar */}
        {currentUser ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div
              onClick={() => onNavigate('dashboard')}
              title={`${currentUser.name} (${currentUser.phone || currentUser.email})`}
              style={{
                width: '36px', height: '36px', borderRadius: '50%',
                background: 'linear-gradient(135deg, #8b5cf6, #06b6d4)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontFamily: "'Space Grotesk', sans-serif",
                fontSize: '0.9rem', fontWeight: 700, color: '#fff',
                cursor: 'pointer',
                flexShrink: 0,
                transition: 'transform 0.2s, box-shadow 0.2s',
                boxShadow: currentPage === 'dashboard' ? '0 0 16px rgba(139,92,246,0.5)' : 'none',
              }}
            >
              {userInitial}
            </div>
            <button
              onClick={logout}
              style={{
                background: 'transparent',
                border: '1px solid rgba(255,255,255,0.1)',
                color: '#94a3b8',
                borderRadius: '6px',
                padding: '0.3rem 0.6rem',
                fontSize: '0.75rem',
                cursor: 'pointer',
                fontFamily: 'Inter, sans-serif',
              }}
            >
              Logout
            </button>
          </div>
        ) : (
          <button
            onClick={() => onNavigate('login')}
            style={{
              padding: '0.5rem 1.25rem',
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #8b5cf6, #7c3aed)',
              color: '#fff',
              fontWeight: 600,
              fontSize: '0.85rem',
              cursor: 'pointer',
              border: 'none',
              transition: 'all 0.2s',
              fontFamily: 'Inter, sans-serif',
            }}
            onMouseEnter={e => { e.target.style.transform = 'scale(1.04)'; e.target.style.boxShadow = '0 0 24px rgba(139,92,246,0.5)'; }}
            onMouseLeave={e => { e.target.style.transform = 'scale(1)'; e.target.style.boxShadow = 'none'; }}
          >
            Login / Register
          </button>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
