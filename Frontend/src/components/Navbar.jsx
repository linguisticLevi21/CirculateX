import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';

const Navbar = ({ onNavigate, currentPage }) => {
  const { currentUser, logout, pendingIncomingCount, approvedAwaitingPayCount } = useApp();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const totalActionAlerts = pendingIncomingCount + approvedAwaitingPayCount;
  const userInitial = (currentUser?.name || currentUser?.phone || currentUser?.email || 'U').charAt(0).toUpperCase();
  const displayName = currentUser?.name?.split(' ')[0] || 'Account';

  const isHeroTop = currentPage === 'home' && !scrolled;

  const linkStyle = (page) => ({
    background: currentPage === page
      ? (isHeroTop ? 'rgba(255, 255, 255, 0.22)' : 'rgba(15, 23, 42, 0.07)')
      : 'transparent',
    color: currentPage === page
      ? (isHeroTop ? '#ffffff' : '#0f172a')
      : (isHeroTop ? 'rgba(255, 255, 255, 0.85)' : '#475569'),
    padding: '0.45rem 0.95rem',
    borderRadius: '9999px',
    fontSize: '0.86rem',
    fontWeight: currentPage === page ? 700 : 500,
    cursor: 'pointer',
    border: 'none',
    fontFamily: 'Inter, sans-serif',
    transition: 'all 0.2s cubic-bezier(0.22, 1, 0.36, 1)',
    whiteSpace: 'nowrap',
  });

  return (
    <header style={{
      position: 'fixed',
      top: 0, left: 0, right: 0,
      zIndex: 200,
      display: 'flex',
      justifyContent: 'center',
      padding: scrolled ? '10px 1.25rem' : '14px 1.25rem',
      pointerEvents: 'none',
      transition: 'padding 0.25s ease',
    }}>
      <nav style={{
        pointerEvents: 'auto',
        width: '100%',
        maxWidth: '1080px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0.55rem 1rem',
        borderRadius: '9999px',
        background: isHeroTop ? 'rgba(15, 45, 86, 0.32)' : 'rgba(255, 255, 255, 0.86)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        border: isHeroTop ? '1px solid rgba(255, 255, 255, 0.22)' : '1px solid rgba(15, 23, 42, 0.08)',
        boxShadow: isHeroTop
          ? '0 8px 32px rgba(10, 30, 65, 0.18)'
          : '0 8px 30px rgba(15, 23, 42, 0.08)',
        transition: 'all 0.3s cubic-bezier(0.22, 1, 0.36, 1)',
      }}>
        {/* Brand */}
        <div
          onClick={() => onNavigate('home')}
          style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', cursor: 'pointer', flexShrink: 0 }}
        >
          <div style={{
            width: '30px', height: '30px', borderRadius: '9px',
            background: isHeroTop
              ? 'rgba(255,255,255,0.2)'
              : 'linear-gradient(135deg, #0f172a, #2563eb)',
            border: isHeroTop ? '1px solid rgba(255,255,255,0.35)' : 'none',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '0.85rem', fontWeight: 800, color: '#fff',
            flexShrink: 0,
            transition: 'all 0.25s ease',
          }}>
            ✦
          </div>
          <span style={{
            fontFamily: "'Plus Jakarta Sans', sans-serif",
            fontSize: '1.15rem', fontWeight: 800,
            color: isHeroTop ? '#ffffff' : '#0f172a',
            letterSpacing: '-0.03em',
            transition: 'color 0.25s ease',
          }}>
            Circulate<span style={{ color: isHeroTop ? '#bae6fd' : '#2563eb' }}>X</span>
          </span>
        </div>

        {/* Center Navigation */}
        <div style={{
          display: 'flex', gap: '0.2rem', alignItems: 'center',
          padding: '0.15rem',
          borderRadius: '9999px',
        }}>
          <button style={linkStyle('home')} onClick={() => onNavigate('home')}>Home</button>
          <button style={linkStyle('main')} onClick={() => onNavigate('main')}>Marketplace</button>
          <button style={linkStyle('lend')} onClick={() => onNavigate('lend')}>Lend</button>
          <button
            onClick={() => onNavigate('dashboard')}
            style={{ ...linkStyle('dashboard'), position: 'relative' }}
          >
            Dashboard
            {totalActionAlerts > 0 && (
              <span style={{
                position: 'absolute', top: '-2px', right: '-2px',
                minWidth: '17px', height: '17px', borderRadius: '9999px',
                background: '#2563eb',
                fontSize: '0.62rem', fontWeight: 800, color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                padding: '0 4px',
                boxShadow: '0 2px 8px rgba(37,99,235,0.4)',
              }}>
                {totalActionAlerts}
              </span>
            )}
          </button>
        </div>

        {/* Right Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexShrink: 0 }}>
          {currentUser ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div
                onClick={() => onNavigate('dashboard')}
                style={{
                  display: 'flex', alignItems: 'center', gap: '0.5rem',
                  padding: '0.26rem 0.75rem 0.26rem 0.3rem',
                  borderRadius: '9999px',
                  background: isHeroTop ? 'rgba(255,255,255,0.18)' : '#f1f5f9',
                  border: isHeroTop ? '1px solid rgba(255,255,255,0.3)' : '1px solid rgba(15,23,42,0.08)',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
              >
                <div style={{
                  width: '24px', height: '24px', borderRadius: '50%',
                  background: 'linear-gradient(135deg, #2563eb, #0f172a)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '0.72rem', fontWeight: 700, color: '#fff', flexShrink: 0,
                }}>
                  {userInitial}
                </div>
                <span style={{ color: isHeroTop ? '#ffffff' : '#0f172a', fontSize: '0.82rem', fontWeight: 600 }}>
                  {displayName}
                </span>
              </div>

              <button
                onClick={logout}
                style={{
                  background: 'transparent', border: 'none',
                  color: isHeroTop ? 'rgba(255,255,255,0.8)' : '#64748b',
                  fontSize: '0.78rem', fontWeight: 600,
                  cursor: 'pointer', padding: '0.35rem 0.55rem', borderRadius: '8px',
                }}
              >
                Sign out
              </button>
            </div>
          ) : (
            <button
              onClick={() => onNavigate('login')}
              style={{
                padding: '0.52rem 1.25rem',
                borderRadius: '9999px',
                background: isHeroTop ? '#ffffff' : '#0f172a',
                color: isHeroTop ? '#0f172a' : '#ffffff',
                fontWeight: 700,
                fontSize: '0.82rem',
                cursor: 'pointer',
                border: 'none',
                transition: 'all 0.22s cubic-bezier(0.22, 1, 0.36, 1)',
                boxShadow: '0 4px 14px rgba(15,23,42,0.16)',
              }}
            >
              Get Started
            </button>
          )}
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
