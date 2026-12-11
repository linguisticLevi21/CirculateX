import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import BrandLogo from '../components/BrandLogo';

const MARQUEE_ITEMS = [
  'Escrow Vault',
  'Per-Day Pricing',
  'Deposit Refunds',
  'Direct Chat',
  'Digital Receipts',
  'Verified Reviews',
];

const FEATURES = [
  {
    icon: '01',
    title: 'Clear daily rates',
    desc: 'Pick your start and return dates to see the exact daily rental total and deposit before you request.',
  },
  {
    icon: '02',
    title: 'Refundable escrow deposits',
    desc: 'Your security deposit stays held until the lender confirms the item came back in good condition.',
  },
  {
    icon: '03',
    title: 'Direct pickup chat',
    desc: 'Message the owner directly to coordinate pickup location, accessories, and return timing.',
  },
  {
    icon: '04',
    title: 'Itemized receipts',
    desc: 'Every payment generates a transaction record breaking down rental days, deposit held, and fees.',
  },
  {
    icon: '05',
    title: 'Structured dispute handling',
    desc: 'If something is damaged on return, lenders can log a claim and settle partial or full deductions.',
  },
  {
    icon: '06',
    title: 'Live status updates',
    desc: 'Get notified the moment a request is accepted, paid into escrow, or marked returned.',
  },
];

const HomePage = ({ onNavigate }) => {
  const { currentUser, listings, escrowBalance } = useApp();
  const [heroQuery, setHeroQuery] = useState('');
  const [scrollProgress, setScrollProgress] = useState(0);
  const targetProgress = useRef(0);
  const currentProgress = useRef(0);

  // Buttery 60fps interpolated scroll progress for 3D dashboard showcase
  useEffect(() => {
    let rafId;
    const onScroll = () => {
      const p = Math.min(1, Math.max(0, window.scrollY / 520));
      targetProgress.current = p;
    };
    const tick = () => {
      currentProgress.current += (targetProgress.current - currentProgress.current) * 0.12;
      setScrollProgress(currentProgress.current);
      rafId = requestAnimationFrame(tick);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    rafId = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(rafId);
    };
  }, []);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    onNavigate('main', { search: heroQuery.trim() });
  };

  const availableItems = listings.filter((l) => l.available).length;
  const tiltY = -6 * scrollProgress;
  const tiltX = 4 - 4 * scrollProgress;
  const liftY = -12 * scrollProgress;

  return (
    <div style={{ minHeight: '100vh', background: '#f6f8fc', overflowX: 'hidden' }}>
      {/* ── Sky Atmospheric Hero ──────────────────────────────────────────────── */}
      <section style={{
        position: 'relative',
        background: 'linear-gradient(180deg, #0b2447 0%, #1d4e89 34%, #6ba3d6 68%, #d7e7f7 88%, #f6f8fc 100%)',
        paddingTop: 'clamp(6.8rem, 12vw, 8.5rem)',
        paddingBottom: '2rem',
        paddingLeft: '1.25rem',
        paddingRight: '1.25rem',
        textAlign: 'center',
      }}>
        {/* Soft cloud radial highlights */}
        <div style={{
          position: 'absolute', top: '12%', left: '8%', width: '420px', height: '240px',
          background: 'radial-gradient(circle, rgba(255,255,255,0.22) 0%, transparent 70%)',
          filter: 'blur(50px)', pointerEvents: 'none',
        }} />
        <div style={{
          position: 'absolute', top: '18%', right: '6%', width: '460px', height: '260px',
          background: 'radial-gradient(circle, rgba(186,230,253,0.28) 0%, transparent 70%)',
          filter: 'blur(55px)', pointerEvents: 'none',
        }} />

        <div style={{ position: 'relative', zIndex: 2, maxWidth: '820px', margin: '0 auto' }}>
          <h1 style={{
            fontFamily: "'Plus Jakarta Sans', sans-serif",
            fontSize: 'clamp(2.5rem, 6.2vw, 4.4rem)',
            fontWeight: 800,
            lineHeight: 1.08,
            letterSpacing: '-0.035em',
            color: '#ffffff',
            textShadow: '0 8px 30px rgba(11, 36, 71, 0.25)',
            marginBottom: '1.25rem',
            animation: 'fadeInUp 0.6s cubic-bezier(0.22, 1, 0.36, 1) forwards',
          }}>
            Rent gear by the day.<br />
            Earn from what you own.
          </h1>

          <p style={{
            color: 'rgba(241, 245, 249, 0.92)',
            fontSize: 'clamp(0.98rem, 1.8vw, 1.12rem)',
            maxWidth: '520px',
            margin: '0 auto 2rem',
            lineHeight: 1.6,
            fontWeight: 500,
          }}>
            Borrow cameras, consoles, tools, and electronics from people nearby—with refundable deposits held in escrow.
          </p>

          {/* Frosted Pill Search + Action Bar (Credix Hero Bar) */}
          <form
            onSubmit={handleHeroSearch}
            style={{
              maxWidth: '480px',
              margin: '0 auto 2.75rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.4rem 0.45rem 0.4rem 1.15rem',
              borderRadius: '16px',
              background: 'rgba(255, 255, 255, 0.48)',
              backdropFilter: 'blur(18px)',
              WebkitBackdropFilter: 'blur(18px)',
              border: '1px solid rgba(255, 255, 255, 0.65)',
              boxShadow: '0 14px 40px rgba(15, 23, 42, 0.14)',
            }}
          >
            <input
              type="text"
              value={heroQuery}
              onChange={(e) => setHeroQuery(e.target.value)}
              placeholder="Search cameras, PS5, tools..."
              style={{
                flex: 1,
                background: 'transparent',
                border: 'none',
                outline: 'none',
                color: '#0f172a',
                fontSize: '0.92rem',
                fontWeight: 500,
              }}
            />
            <button
              type="submit"
              className="btn-primary-dark"
              style={{ borderRadius: '12px', padding: '0.68rem 1.2rem', fontSize: '0.86rem', whiteSpace: 'nowrap' }}
            >
              Explore Items
            </button>
          </form>
        </div>

        {/* ── Floating Interactive App Showcase Frame ───────────────────────── */}
        <div style={{
          position: 'relative', zIndex: 2,
          maxWidth: '980px', margin: '0 auto',
          transform: `perspective(1400px) translateY(${liftY}px) rotateX(${tiltX}deg) rotateY(${tiltY}deg)`,
          transition: 'transform 0.08s linear',
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '24px',
            border: '1px solid rgba(255,255,255,0.85)',
            boxShadow: '0 30px 90px rgba(15, 23, 42, 0.16), 0 4px 16px rgba(15, 23, 42, 0.06)',
            overflow: 'hidden',
            display: 'grid',
            gridTemplateColumns: 'minmax(175px, 210px) 1fr',
            textAlign: 'left',
          }}>
            {/* Mock Left Sidebar inside Preview */}
            <div style={{
              background: '#f8fafc',
              borderRight: '1px solid rgba(15,23,42,0.06)',
              padding: '1.25rem 1rem',
              display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
            }}>
              <div>
                <div style={{ marginBottom: '1.5rem', paddingLeft: '0.25rem' }}>
                  <BrandLogo variant="dark" size="sm" />
                </div>

                {[
                  { label: 'Overview', icon: '◫', active: true },
                  { label: 'Marketplace', icon: '🛍️', action: () => onNavigate('main') },
                  { label: 'Escrow Vault', icon: '🔒', action: () => onNavigate('dashboard') },
                  { label: 'Lend Item', icon: '📤', action: () => onNavigate('lend') },
                  { label: 'Messages', icon: '💬', badge: '2', action: () => onNavigate('dashboard') },
                ].map((nav) => (
                  <div
                    key={nav.label}
                    onClick={nav.action}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '0.52rem 0.7rem', borderRadius: '10px', marginBottom: '0.2rem',
                      background: nav.active ? '#ffffff' : 'transparent',
                      color: nav.active ? '#0f172a' : '#64748b',
                      fontWeight: nav.active ? 700 : 500, fontSize: '0.8rem',
                      boxShadow: nav.active ? '0 2px 8px rgba(15,23,42,0.06)' : 'none',
                      cursor: nav.action ? 'pointer' : 'default',
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span>{nav.icon}</span>{nav.label}
                    </span>
                    {nav.badge && (
                      <span style={{
                        background: '#2563eb', color: '#fff', fontSize: '0.62rem',
                        fontWeight: 700, padding: '1px 6px', borderRadius: '9999px',
                      }}>{nav.badge}</span>
                    )}
                  </div>
                ))}
              </div>

              <div style={{ fontSize: '0.72rem', color: '#94a3b8', paddingLeft: '0.5rem' }}>
                {availableItems} active items
              </div>
            </div>

            {/* Main Preview Canvas */}
            <div style={{ padding: '1.35rem 1.5rem', background: '#ffffff' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div style={{
                  padding: '0.4rem 0.85rem', borderRadius: '10px', background: '#f1f5f9',
                  color: '#64748b', fontSize: '0.78rem', width: '220px',
                }}>
                  🔍 Search rentals or receipts...
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{
                    padding: '0.3rem 0.7rem', borderRadius: '9999px',
                    background: '#eff6ff', color: '#2563eb', fontSize: '0.72rem', fontWeight: 700,
                  }}>● Escrow Active</span>
                </div>
              </div>

              {/* Top 3 Widgets matching Credix layout */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.9rem', marginBottom: '1rem' }}>
                {/* Blue Escrow Vault Card */}
                <div style={{
                  borderRadius: '16px', padding: '1.15rem', color: '#ffffff',
                  background: 'linear-gradient(135deg, #2563eb 0%, #3b82f6 55%, #60a5fa 100%)',
                  boxShadow: '0 12px 28px rgba(37, 99, 235, 0.28)',
                  display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: '132px',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.74rem', opacity: 0.9, fontWeight: 600 }}>Escrow Vault</span>
                    <span style={{ fontSize: '0.72rem', background: 'rgba(255,255,255,0.2)', padding: '2px 8px', borderRadius: '9999px' }}>Protected</span>
                  </div>
                  <div>
                    <div style={{ fontSize: '1.55rem', fontWeight: 800, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                      ₹{(escrowBalance || 15000).toLocaleString()}
                    </div>
                    <div style={{ fontSize: '0.72rem', opacity: 0.85, marginTop: '0.15rem' }}>
                      Refundable security deposits held
                    </div>
                  </div>
                </div>

                {/* Day-Rate Summary Card */}
                <div style={{
                  borderRadius: '16px', padding: '1.15rem',
                  background: '#f8fafc', border: '1px solid rgba(15,23,42,0.06)',
                  display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
                }}>
                  <div style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: 600 }}>Upcoming Settlements</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem', marginTop: '0.5rem' }}>
                    <div style={{ background: '#fff', padding: '0.6rem', borderRadius: '12px', border: '1px solid rgba(15,23,42,0.05)' }}>
                      <div style={{ fontSize: '0.68rem', color: '#64748b' }}>3-Day Camera</div>
                      <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '0.95rem' }}>₹2,400</div>
                    </div>
                    <div style={{ background: '#fff', padding: '0.6rem', borderRadius: '12px', border: '1px solid rgba(15,23,42,0.05)' }}>
                      <div style={{ fontSize: '0.68rem', color: '#64748b' }}>5-Day PS5</div>
                      <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '0.95rem' }}>₹1,750</div>
                    </div>
                  </div>
                </div>

                {/* Sparkline Trend Card */}
                <div style={{
                  borderRadius: '16px', padding: '1.15rem',
                  background: '#f8fafc', border: '1px solid rgba(15,23,42,0.06)',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.35rem' }}>
                    <span style={{ fontSize: '0.74rem', color: '#64748b', fontWeight: 600 }}>Weekly Lending</span>
                    <span style={{ fontSize: '0.7rem', color: '#059669', fontWeight: 700 }}>+18%</span>
                  </div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.35rem' }}>₹4,150</div>
                  <svg viewBox="0 0 180 46" style={{ width: '100%', height: '42px' }}>
                    <path
                      d="M 2 36 Q 28 10, 56 26 T 112 18 T 176 8"
                      fill="none" stroke="#2563eb" strokeWidth="2.5" strokeLinecap="round"
                    />
                  </svg>
                </div>
              </div>

              {/* Bottom preview ledger rows */}
              <div style={{ borderTop: '1px solid rgba(15,23,42,0.06)', paddingTop: '0.75rem' }}>
                <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748b', marginBottom: '0.5rem' }}>Recent Escrow Activity</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  {[
                    { icon: '📷', title: 'Sony A7 IV · 3 Days', date: 'Active Escrow', amount: '₹2,400', badge: 'Held' },
                    { icon: '🎮', title: 'PS5 Console · 4 Days', date: 'Safe Return Verified', amount: '₹1,400', badge: 'Released' },
                  ].map((row) => (
                    <div key={row.title} style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '0.48rem 0.65rem', borderRadius: '10px', background: '#f8fafc', fontSize: '0.78rem',
                    }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', fontWeight: 600, color: '#0f172a' }}>
                        <span>{row.icon}</span>{row.title}
                      </span>
                      <span style={{ color: '#64748b' }}>{row.date}</span>
                      <span style={{ fontWeight: 700, color: '#0f172a' }}>{row.amount}</span>
                      <span style={{
                        padding: '0.15rem 0.55rem', borderRadius: '9999px', fontSize: '0.68rem', fontWeight: 700,
                        background: row.badge === 'Released' ? '#ecfdf5' : '#eff6ff',
                        color: row.badge === 'Released' ? '#059669' : '#2563eb',
                      }}>{row.badge}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Split Showcase Section ("Lending, Anytime. Wherever You Are.") ─────── */}
      <section style={{ maxWidth: '1120px', margin: '0 auto', padding: '5.5rem 1.5rem 4rem' }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '3rem',
          alignItems: 'center',
        }}>
          <div>
            <span style={{
              display: 'inline-block', padding: '0.28rem 0.8rem', borderRadius: '9999px',
              background: '#eff6ff', color: '#2563eb', fontSize: '0.72rem', fontWeight: 700,
              letterSpacing: '0.05em', marginBottom: '1rem',
            }}>HOW IT WORKS</span>
            <h2 style={{
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              fontSize: 'clamp(1.9rem, 3.8vw, 2.6rem)',
              fontWeight: 800, color: '#0f172a', lineHeight: 1.15,
              letterSpacing: '-0.03em', marginBottom: '1rem',
            }}>
              Clear terms from<br />request to return.
            </h2>
            <p style={{ color: '#475569', fontSize: '1rem', lineHeight: 1.7, marginBottom: '1.75rem' }}>
              Set your daily rate and deposit once. Borrowers pick their dates, pay into escrow after you accept, and get their deposit back when the item returns safely.
            </p>
            <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap' }}>
              <button onClick={() => onNavigate('main')} className="btn-primary-dark">
                Browse Marketplace →
              </button>
              <button
                onClick={() => onNavigate(currentUser ? 'lend' : 'login')}
                style={{
                  padding: '0.72rem 1.35rem', borderRadius: '12px',
                  background: '#ffffff', border: '1px solid rgba(15,23,42,0.12)',
                  color: '#0f172a', fontWeight: 600, fontSize: '0.9rem', cursor: 'pointer',
                }}
              >
                Lend an Item
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.9rem' }}>
            {[
              { step: '01', title: 'Choose dates', text: 'Pick exact rental dates with daily pricing shown upfront.' },
              { step: '02', title: 'Owner accepts', text: 'The lender approves your request and reserves the item.' },
              { step: '03', title: 'Pay into escrow', text: 'Rental fee and deposit stay locked while you use the item.' },
              { step: '04', title: 'Return & refund', text: 'Safe return releases the deposit back to the borrower.' },
            ].map((item) => (
              <div key={item.step} className="fintech-card" style={{ padding: '1.35rem' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#2563eb', marginBottom: '0.45rem', letterSpacing: '0.04em' }}>
                  STEP {item.step}
                </div>
                <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.98rem', marginBottom: '0.3rem' }}>
                  {item.title}
                </div>
                <div style={{ color: '#64748b', fontSize: '0.82rem', lineHeight: 1.5 }}>{item.text}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Marquee Strip ─────────────────────────────────────────────────────── */}
      <div style={{
        overflow: 'hidden',
        borderTop: '1px solid rgba(15,23,42,0.06)',
        borderBottom: '1px solid rgba(15,23,42,0.06)',
        background: '#ffffff',
        padding: '1.25rem 0',
      }}>
        <div className="marquee-track">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((label, idx) => (
            <div key={idx} style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
              margin: '0 2.25rem', color: '#64748b', fontWeight: 700, fontSize: '0.92rem',
              whiteSpace: 'nowrap',
            }}>
              <span style={{ color: '#2563eb' }}>•</span>
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── 6-Card Features Grid ──────────────────────────────────────────────── */}
      <section style={{ maxWidth: '1120px', margin: '0 auto', padding: '5rem 1.5rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '3.25rem' }}>
          <span style={{
            display: 'inline-block', padding: '0.28rem 0.85rem', borderRadius: '9999px',
            background: '#eff6ff', border: '1px solid rgba(37,99,235,0.18)',
            color: '#2563eb', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.06em',
            marginBottom: '0.9rem',
          }}>PLATFORM</span>
          <h2 style={{
            fontFamily: "'Plus Jakarta Sans', sans-serif",
            fontSize: 'clamp(1.85rem, 3.8vw, 2.55rem)',
            fontWeight: 800, color: '#0f172a', letterSpacing: '-0.03em', marginBottom: '0.65rem',
          }}>
            Built for everyday peer rentals
          </h2>
          <p style={{ color: '#64748b', fontSize: '0.98rem', maxWidth: '520px', margin: '0 auto' }}>
            Every booking follows a clear workflow from request to deposit release.
          </p>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
          gap: '1.25rem',
        }}>
          {FEATURES.map((f) => (
            <div key={f.title} className="fintech-card" style={{ padding: '2rem 1.65rem', textAlign: 'left' }}>
              <div style={{
                width: '40px', height: '40px', borderRadius: '11px',
                background: '#eff6ff', border: '1px solid rgba(37,99,235,0.14)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '0.82rem', fontWeight: 800, color: '#2563eb', marginBottom: '1rem',
              }}>{f.icon}</div>
              <h3 style={{
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                fontSize: '1.05rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.45rem',
              }}>{f.title}</h3>
              <p style={{ color: '#64748b', fontSize: '0.88rem', lineHeight: 1.6 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Footer ────────────────────────────────────────────────────────────── */}
      <footer style={{
        borderTop: '1px solid rgba(15,23,42,0.07)',
        padding: '2.25rem 1.5rem',
        textAlign: 'center',
        color: '#64748b',
        fontSize: '0.84rem',
        background: '#ffffff',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.5rem' }}>
          <BrandLogo variant="dark" size="sm" />
        </div>
        © {new Date().getFullYear()} CirculateX · Peer-to-peer daily lending with escrow protection
      </footer>
    </div>
  );
};

export default HomePage;
