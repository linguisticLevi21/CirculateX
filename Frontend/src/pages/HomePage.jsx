import React, { useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';

function AnimCounter({ end, suffix = '', prefix = '' }) {
  const el = useRef(null);
  useEffect(() => {
    if (!end) {
      if (el.current) el.current.textContent = prefix + '0' + suffix;
      return;
    }
    let start = 0;
    const duration = 900;
    const step = Math.max(1, Math.ceil(end / (duration / 16)));
    const timer = setInterval(() => {
      start = Math.min(start + step, end);
      if (el.current) el.current.textContent = prefix + start.toLocaleString() + suffix;
      if (start >= end) clearInterval(timer);
    }, 16);
    return () => clearInterval(timer);
  }, [end, suffix, prefix]);
  return <span ref={el}>{prefix}0{suffix}</span>;
}

const HomePage = ({ onNavigate }) => {
  const { currentUser, listings } = useApp();
  const availableItems = listings.filter((l) => l.available).length;
  const categoriesCount = new Set(listings.map((l) => l.category)).size;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', overflowX: 'hidden' }}>
      {/* Ambient background */}
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0, overflow: 'hidden' }}>
        <div style={{
          position: 'absolute', top: '-15%', left: '15%',
          width: '600px', height: '600px', borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(139,92,246,0.15) 0%, transparent 70%)',
          filter: 'blur(80px)',
        }} />
        <div style={{
          position: 'absolute', top: '20%', right: '-5%',
          width: '500px', height: '500px', borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(236,72,153,0.1) 0%, transparent 70%)',
          filter: 'blur(80px)',
        }} />
        <div style={{
          position: 'absolute', bottom: '5%', left: '-10%',
          width: '450px', height: '450px', borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(6,182,212,0.08) 0%, transparent 70%)',
          filter: 'blur(80px)',
        }} />
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.018) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.018) 1px, transparent 1px)',
          backgroundSize: '60px 60px',
        }} />
      </div>

      {/* Hero */}
      <section style={{
        position: 'relative', zIndex: 1,
        textAlign: 'center',
        padding: 'clamp(7rem, 14vw, 9.5rem) 1.5rem clamp(3.5rem, 7vw, 5.5rem)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.75rem' }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
            padding: '0.35rem 1rem 0.35rem 0.75rem',
            borderRadius: '9999px',
            background: 'rgba(139,92,246,0.1)',
            border: '1px solid rgba(139,92,246,0.28)',
            color: '#c4b5fd', fontSize: '0.8rem', fontWeight: 600,
            boxShadow: '0 0 20px rgba(139,92,246,0.15)',
            animation: 'fadeIn 0.6s ease forwards',
          }}>
            <span style={{
              width: '7px', height: '7px', borderRadius: '50%',
              background: '#10b981',
              boxShadow: '0 0 8px #10b981',
              display: 'inline-block',
              animation: 'pulse 1.5s ease-in-out infinite',
            }} />
            Peer-to-Peer Daily Lending · Escrow Protected
          </div>
        </div>

        <h1 style={{
          fontFamily: "'Space Grotesk', sans-serif",
          fontSize: 'clamp(2.7rem, 7vw, 5.3rem)',
          fontWeight: 800, lineHeight: 1.08,
          letterSpacing: '-0.04em',
          margin: '0 auto 1.5rem', maxWidth: '820px',
          animation: 'fadeInUp 0.7s cubic-bezier(0.16,1,0.3,1) 0.1s forwards', opacity: 0,
        }}>
          <span style={{ color: '#e8edf5' }}>Borrow by the day,</span><br />
          <span style={{
            background: 'linear-gradient(135deg, #c4b5fd 0%, #f472b6 55%, #67e8f9 100%)',
            backgroundSize: '200% auto',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            animation: 'gradient-shift 5s linear infinite',
          }}>
            earn from idle gear
          </span>
        </h1>

        <p style={{
          color: 'rgba(200,210,230,0.65)', fontSize: 'clamp(1rem, 2vw, 1.18rem)',
          maxWidth: '540px', margin: '0 auto 2.75rem', lineHeight: 1.65,
          animation: 'fadeInUp 0.7s cubic-bezier(0.16,1,0.3,1) 0.2s forwards', opacity: 0,
        }}>
          List items you rarely use, set a daily rate and refundable deposit, and let borrowers pay securely per day through CirculateX Escrow.
        </p>

        <div style={{
          display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap',
          animation: 'fadeInUp 0.7s cubic-bezier(0.16,1,0.3,1) 0.3s forwards', opacity: 0,
        }}>
          <button
            onClick={() => onNavigate('main')}
            id="hero-browse-btn"
            style={{
              padding: '0.9rem 2.1rem', borderRadius: '14px',
              background: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
              color: '#fff', fontWeight: 700, fontSize: '1rem',
              border: 'none', cursor: 'pointer',
              boxShadow: '0 4px 28px rgba(139,92,246,0.45)',
              fontFamily: 'Inter, sans-serif', transition: 'all 0.25s ease',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 36px rgba(139,92,246,0.6)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '0 4px 28px rgba(139,92,246,0.45)'; }}
          >
            Browse Marketplace →
          </button>

          <button
            onClick={() => onNavigate(currentUser ? 'lend' : 'login')}
            id="hero-lend-btn"
            style={{
              padding: '0.9rem 2rem', borderRadius: '14px',
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.14)',
              color: '#e8edf5', fontWeight: 600, fontSize: '1rem',
              cursor: 'pointer', fontFamily: 'Inter, sans-serif',
              backdropFilter: 'blur(12px)', transition: 'all 0.25s ease',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.1)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.28)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.14)'; }}
          >
            {currentUser ? '📤 Lend an Item' : 'Join & Start Lending'}
          </button>
        </div>

        {/* Live Marketplace Strip */}
        <div style={{
          display: 'flex', justifyContent: 'center', gap: 'clamp(2rem, 5vw, 4.5rem)',
          marginTop: '3.5rem', flexWrap: 'wrap',
          animation: 'fadeIn 0.8s ease 0.45s forwards', opacity: 0,
        }}>
          {[
            { label: 'Available Now', end: availableItems },
            { label: 'Categories', end: categoriesCount || 8 },
            { label: 'Deposit Protection', staticText: '100%' },
          ].map(({ label, end, staticText }) => (
            <div key={label} style={{ textAlign: 'center' }}>
              <div style={{
                fontFamily: "'Space Grotesk', sans-serif",
                fontSize: 'clamp(1.8rem, 3.5vw, 2.4rem)', fontWeight: 800, color: '#e8edf5',
                letterSpacing: '-0.03em',
              }}>
                {staticText || <AnimCounter end={end} />}
              </div>
              <div style={{ color: 'rgba(200,210,230,0.48)', fontSize: '0.82rem', fontWeight: 500, marginTop: '0.2rem' }}>
                {label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section style={{ position: 'relative', zIndex: 1, padding: '4.5rem 1.5rem' }}>
        <div style={{ maxWidth: '1060px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '3.25rem' }}>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.45rem',
              padding: '0.3rem 0.85rem', borderRadius: '9999px',
              background: 'rgba(6,182,212,0.1)', border: '1px solid rgba(6,182,212,0.25)',
              color: '#67e8f9', fontSize: '0.78rem', fontWeight: 600, marginBottom: '1rem',
            }}>
              ✦ Simple 4-Step Lending
            </div>
            <h2 style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontSize: 'clamp(1.8rem, 4vw, 2.7rem)', fontWeight: 800,
              color: '#e8edf5', margin: '0 auto', letterSpacing: '-0.03em',
            }}>
              How CirculateX Works
            </h2>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: '1.25rem',
          }}>
            {[
              {
                step: '01', icon: '📅', title: 'Pick Item & Days',
                desc: 'Browse listings, pick your start and return dates, and see the exact per-day cost + refundable deposit upfront.',
                accent: '#8b5cf6',
              },
              {
                step: '02', icon: '✅', title: 'Lender Accepts',
                desc: 'The owner reviews your request and accepts in one click, reserving the item for your chosen dates.',
                accent: '#ec4899',
              },
              {
                step: '03', icon: '🔒', title: 'Pay into Escrow',
                desc: 'Pay rental + deposit into CirculateX Escrow Vault. Funds stay safely locked while you use the item.',
                accent: '#06b6d4',
              },
              {
                step: '04', icon: '💸', title: 'Return & Refund',
                desc: 'Return the item safely. Once the lender confirms, your deposit is refunded and the lender receives payout.',
                accent: '#10b981',
              },
            ].map((c, i) => (
              <HowCard key={c.step} {...c} delay={i * 0.08} />
            ))}
          </div>
        </div>
      </section>

      {/* Escrow & Platform Highlights Bento */}
      <section style={{ position: 'relative', zIndex: 1, padding: '4.5rem 1.5rem' }}>
        <div style={{ maxWidth: '1060px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '3.25rem' }}>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.45rem',
              padding: '0.3rem 0.85rem', borderRadius: '9999px',
              background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.28)',
              color: '#6ee7b7', fontSize: '0.78rem', fontWeight: 600, marginBottom: '1rem',
            }}>
              🛡️ Built for Trust
            </div>
            <h2 style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontSize: 'clamp(1.8rem, 4vw, 2.7rem)', fontWeight: 800,
              color: '#e8edf5', margin: '0 auto', letterSpacing: '-0.03em',
            }}>
              Simple, Transparent Escrow
            </h2>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '1rem',
          }}>
            <BentoCard
              icon="⏱️" accent="#8b5cf6"
              title="Day-Based Pricing"
              desc="Pay strictly for the days you borrow. Pricing snapshots are locked when your request is created — zero surprise rate hikes."
              tag="Pay Per Day"
              bgEmoji="📅"
            />
            <BentoCard
              icon="🔒" accent="#06b6d4"
              title="Escrow Vault Protection"
              desc="Security deposits remain locked in escrow until the lender verifies safe return, protecting both sides equally."
              tag="Escrow Vault"
              bgEmoji="🛡️"
            />
            <BentoCard
              icon="💬" accent="#ec4899"
              title="Live Chat & Instant Alerts"
              desc="Coordinate pickup times and return handoffs directly in-app with real-time Socket.io updates."
              tag="Real-Time"
              bgEmoji="⚡"
            />
            <BentoCard
              icon="⭐" accent="#10b981"
              title="Ratings & Dispute Settlement"
              desc="Verified post-return reviews build community trust, with transparent claim & settlement tracking if an item is damaged."
              tag="Verified"
              bgEmoji="🏆"
            />
          </div>
        </div>
      </section>

      {/* Trust CTA */}
      <section style={{ position: 'relative', zIndex: 1, padding: '4.5rem 1.5rem 5.5rem', textAlign: 'center' }}>
        <div style={{
          maxWidth: '680px', margin: '0 auto',
          padding: '3rem 2.5rem',
          background: 'rgba(22,27,39,0.65)',
          backdropFilter: 'blur(24px)',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: '28px',
          boxShadow: '0 8px 40px rgba(0,0,0,0.4)',
        }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>🔒</div>
          <h3 style={{
            fontFamily: "'Space Grotesk', sans-serif",
            fontSize: 'clamp(1.4rem, 3vw, 1.9rem)', fontWeight: 800,
            color: '#e8edf5', marginBottom: '0.85rem', letterSpacing: '-0.02em',
          }}>
            Lend confidently. Borrow affordably.
          </h3>
          <p style={{ color: 'rgba(200,210,230,0.58)', fontSize: '1rem', lineHeight: 1.7, marginBottom: '2rem' }}>
            Every rental is tracked end-to-end with day-wise billing, digital receipts, and refundable escrow protection.
          </p>
          <button
            onClick={() => onNavigate(currentUser ? 'main' : 'login')}
            id="trust-cta-btn"
            style={{
              padding: '0.85rem 2rem', borderRadius: '12px',
              background: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
              color: '#fff', fontWeight: 700, fontSize: '0.95rem',
              border: 'none', cursor: 'pointer',
              boxShadow: '0 4px 24px rgba(139,92,246,0.4)',
              fontFamily: 'Inter, sans-serif', transition: 'all 0.25s ease',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 32px rgba(139,92,246,0.6)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '0 4px 24px rgba(139,92,246,0.4)'; }}
          >
            {currentUser ? 'Explore the Marketplace →' : 'Create Free Account →'}
          </button>
        </div>
      </section>

      <footer style={{
        position: 'relative', zIndex: 1,
        borderTop: '1px solid rgba(255,255,255,0.06)',
        padding: '2rem 1.5rem',
        textAlign: 'center',
        color: 'rgba(200,210,230,0.35)',
        fontSize: '0.82rem',
        fontFamily: 'Inter, sans-serif',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
          <div style={{
            width: '22px', height: '22px', borderRadius: '7px',
            background: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '0.7rem', color: '#fff',
          }}>✦</div>
          <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, color: 'rgba(200,210,230,0.55)' }}>
            CirculateX
          </span>
        </div>
        © {new Date().getFullYear()} CirculateX · Peer-to-peer daily lending with escrow protection
      </footer>
    </div>
  );
};

const HowCard = ({ step, icon, title, desc, accent, delay }) => {
  const [hovered, setHovered] = React.useState(false);
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        padding: '1.75rem',
        borderRadius: '22px',
        background: 'rgba(22,27,39,0.65)',
        backdropFilter: 'blur(16px)',
        border: hovered ? `1px solid ${accent}55` : '1px solid rgba(255,255,255,0.07)',
        transition: 'all 0.3s cubic-bezier(0.16,1,0.3,1)',
        transform: hovered ? 'translateY(-4px)' : 'translateY(0)',
        boxShadow: hovered ? `0 16px 40px rgba(0,0,0,0.4), 0 0 20px ${accent}18` : '0 4px 16px rgba(0,0,0,0.2)',
        animation: `fadeInUp 0.6s cubic-bezier(0.16,1,0.3,1) ${delay}s both`,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
        <div style={{
          width: '44px', height: '44px', borderRadius: '12px',
          background: `${accent}18`,
          border: `1px solid ${accent}30`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '1.4rem',
        }}>{icon}</div>
        <span style={{
          fontFamily: "'Space Grotesk', sans-serif",
          fontSize: '0.72rem', fontWeight: 700, color: accent,
          letterSpacing: '0.08em',
        }}>STEP {step}</span>
      </div>
      <h3 style={{
        fontFamily: "'Space Grotesk', sans-serif",
        fontSize: '1.08rem', fontWeight: 700, color: '#e8edf5',
        marginBottom: '0.6rem', letterSpacing: '-0.02em',
      }}>{title}</h3>
      <p style={{ color: 'rgba(200,210,230,0.55)', fontSize: '0.87rem', lineHeight: 1.65 }}>{desc}</p>
    </div>
  );
};

const BentoCard = ({ icon, accent, title, desc, tag, bgEmoji }) => {
  const [hovered, setHovered] = React.useState(false);
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        padding: '1.75rem',
        borderRadius: '22px',
        background: 'rgba(22,27,39,0.65)',
        backdropFilter: 'blur(16px)',
        border: hovered ? `1px solid ${accent}44` : '1px solid rgba(255,255,255,0.07)',
        transition: 'all 0.3s cubic-bezier(0.16,1,0.3,1)',
        transform: hovered ? 'translateY(-3px)' : 'translateY(0)',
        boxShadow: hovered ? '0 16px 40px rgba(0,0,0,0.4)' : '0 4px 16px rgba(0,0,0,0.2)',
        position: 'relative', overflow: 'hidden',
        minHeight: '180px',
        display: 'flex', flexDirection: 'column',
      }}
    >
      <div style={{
        position: 'absolute', right: '-14px', bottom: '-14px',
        fontSize: '5.5rem',
        opacity: hovered ? 0.12 : 0.06,
        transition: 'opacity 0.3s, transform 0.3s',
        transform: hovered ? 'rotate(-8deg) scale(1.06)' : 'rotate(-8deg)',
        userSelect: 'none', pointerEvents: 'none',
      }}>{bgEmoji}</div>

      <div style={{
        display: 'inline-flex', alignItems: 'center', gap: '0.35rem',
        padding: '0.24rem 0.7rem', borderRadius: '9999px',
        background: `${accent}15`, border: `1px solid ${accent}35`,
        color: accent, fontSize: '0.7rem', fontWeight: 700,
        marginBottom: '1rem', width: 'fit-content', letterSpacing: '0.03em',
      }}>
        {icon} {tag}
      </div>

      <h3 style={{
        fontFamily: "'Space Grotesk', sans-serif",
        fontSize: '1.12rem', fontWeight: 700,
        color: '#e8edf5', marginBottom: '0.55rem', letterSpacing: '-0.02em',
      }}>{title}</h3>
      <p style={{ color: 'rgba(200,210,230,0.55)', fontSize: '0.87rem', lineHeight: 1.65, flex: 1 }}>{desc}</p>
    </div>
  );
};

export default HomePage;
