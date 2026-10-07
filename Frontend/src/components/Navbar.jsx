import React from 'react';
import { useApp } from '../context/AppContext';

const Navbar = ({ onNavigate, currentPage }) => {
  const { currentUser, logout, pendingIncomingCount, myBorrows, listings } = useApp();

  const myListingsCount = listings.filter(l =>
    l.lender === 'You' ||
    (currentUser && (l.lenderId === currentUser._id || l.lenderId?._id === currentUser._id || l.lender === currentUser.name))
  ).length;

  const totalBadges = pendingIncomingCount + myBorrows.length;
  const userInitial = (currentUser?.name || currentUser?.phone || currentUser?.email || 'U').charAt(0).toUpperCase();
  const displayName = currentUser?.name?.split(' ')[0] || 'Account';

  const linkStyle = (page) => ({
    background: currentPage === page ? 'rgba(139, 92, 246, 0.15)' : 'transparent',
    color: currentPage === page ? '#c4b5fd' : 'rgba(200, 210, 230, 0.7)',
    padding: '0.4rem 0.9rem',
    borderRadius: '9999px',
    fontSize: '0.875rem',
    fontWeight: currentPage === page ? 600 : 500,
    cursor: 'pointer',
    border: 'none',
    fontFamily: 'Inter, sans-serif',
    transition: 'all 0.2s ease',
    whiteSpace: 'nowrap',
  });

  return (
    <header style={{
      position: 'fixed',
      top: 0, left: 0, right: 0,
      zIndex: 200,
      display: 'flex',
      justifyContent: 'center',
      padding: '14px 1.25rem',
      pointerEvents: 'none',
    }}>
      <nav style={{
        pointerEvents: 'auto',
        width: '100%',
        maxWidth: '1040px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0.55rem 1.1rem',
        borderRadius: '9999px',
        background: 'rgba(13, 17, 23, 0.78)',
        backdropFilter: 'blur(32px)',
        WebkitBackdropFilter: 'blur(32px)',
        border: '1px solid rgba(255, 255, 255, 0.09)',
        boxShadow: '0 4px 30px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
      }}>

        {/* Logo */}
        <div
          onClick={() => onNavigate('home')}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', flexShrink: 0 }}
        >
          <div style={{
            width: '30px', height: '30px', borderRadius: '9px',
            background: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '0.9rem', fontWeight: 800, color: '#fff',
            boxShadow: '0 0 16px rgba(139,92,246,0.5)',
            flexShrink: 0,
          }}>
            ✦
          </div>
          <span style={{
            fontFamily: "'Space Grotesk', sans-serif",
            fontSize: '1.2rem', fontWeight: 700,
            color: '#e8edf5', letterSpacing: '-0.03em',
          }}>
            Circulate<span style={{ color: '#a78bfa' }}>X</span>
          </span>
        </div>

        {/* Center links pill */}
        <div style={{
          display: 'flex', gap: '0.25rem', alignItems: 'center',
          background: 'rgba(255, 255, 255, 0.03)',
          padding: '0.2rem',
          borderRadius: '9999px',
          border: '1px solid rgba(255, 255, 255, 0.05)',
        }}>
          <button style={linkStyle('home')} onClick={() => onNavigate('home')}
            onMouseEnter={e => { if (currentPage !== 'home') e.currentTarget.style.color = '#e8edf5'; }}
            onMouseLeave={e => { e.currentTarget.style.color = currentPage === 'home' ? '#c4b5fd' : 'rgba(200, 210, 230, 0.7)'; }}
          >Home</button>

          <button style={linkStyle('main')} onClick={() => onNavigate('main')}
            onMouseEnter={e => { if (currentPage !== 'main') e.currentTarget.style.color = '#e8edf5'; }}
            onMouseLeave={e => { e.currentTarget.style.color = currentPage === 'main' ? '#c4b5fd' : 'rgba(200, 210, 230, 0.7)'; }}
          >Marketplace</button>

          <button
            onClick={() => onNavigate('dashboard')}
            style={{ ...linkStyle('dashboard'), position: 'relative' }}
            onMouseEnter={e => { if (currentPage !== 'dashboard') e.currentTarget.style.color = '#e8edf5'; }}
            onMouseLeave={e => { e.currentTarget.style.color = currentPage === 'dashboard' ? '#c4b5fd' : 'rgba(200, 210, 230, 0.7)'; }}
          >
            Dashboard
            {pendingIncomingCount > 0 && (
              <span style={{
                position: 'absolute', top: '-4px', right: '0px',
                minWidth: '18px', height: '18px', borderRadius: '9999px',
                background: 'linear-gradient(135deg, #ec4899, #8b5cf6)',
                fontSize: '0.6rem', fontWeight: 800, color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                padding: '0 4px',
                boxShadow: '0 0 10px rgba(236,72,153,0.6)',
                animation: 'pulse 1.5s infinite',
              }}>
                {pendingIncomingCount}
              </span>
            )}
          </button>
        </div>

        {/* Right side */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexShrink: 0 }}>
          {currentUser ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
              <div
                onClick={() => onNavigate('dashboard')}
                style={{
                  display: 'flex', alignItems: 'center', gap: '0.5rem',
                  padding: '0.28rem 0.7rem 0.28rem 0.35rem',
                  borderRadius: '9999px',
                  background: 'rgba(139, 92, 246, 0.1)',
                  border: '1px solid rgba(139, 92, 246, 0.25)',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(139, 92, 246, 0.18)'; e.currentTarget.style.borderColor = 'rgba(139, 92, 246, 0.5)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(139, 92, 246, 0.1)'; e.currentTarget.style.borderColor = 'rgba(139, 92, 246, 0.25)'; }}
              >
                <div style={{
                  width: '24px', height: '24px', borderRadius: '50%',
                  background: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontFamily: "'Space Grotesk', sans-serif",
                  fontSize: '0.72rem', fontWeight: 700, color: '#fff',
                  flexShrink: 0,
                  boxShadow: '0 0 8px rgba(139, 92, 246, 0.4)',
                }}>
                  {userInitial}
                </div>
                <span style={{ color: '#e8edf5', fontSize: '0.82rem', fontWeight: 600 }}>
                  {displayName}
                </span>
              </div>

              <button
                onClick={logout}
                style={{
                  background: 'transparent', border: 'none',
                  color: 'rgba(200, 210, 230, 0.5)', fontSize: '0.78rem',
                  cursor: 'pointer', fontFamily: 'Inter, sans-serif',
                  padding: '0.3rem 0.5rem', borderRadius: '6px',
                  transition: 'color 0.2s',
                }}
                onMouseEnter={e => e.currentTarget.style.color = '#f87171'}
                onMouseLeave={e => e.currentTarget.style.color = 'rgba(200, 210, 230, 0.5)'}
              >
                Sign out
              </button>
            </div>
          ) : (
            <button
              onClick={() => onNavigate('login')}
              style={{
                padding: '0.5rem 1.2rem',
                borderRadius: '9999px',
                background: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
                color: '#fff',
                fontWeight: 700,
                fontSize: '0.82rem',
                cursor: 'pointer',
                border: 'none',
                transition: 'all 0.25s ease',
                fontFamily: 'Inter, sans-serif',
                boxShadow: '0 4px 16px rgba(139,92,246,0.35)',
              }}
              onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.04)'; e.currentTarget.style.boxShadow = '0 6px 24px rgba(139,92,246,0.55)'; }}
              onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.boxShadow = '0 4px 16px rgba(139,92,246,0.35)'; }}
            >
              Get Started →
            </button>
          )}
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
