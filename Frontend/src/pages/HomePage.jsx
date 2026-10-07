import React, { useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';

/* ── Animated counter ──────────────────────────────────────────── */
function AnimCounter({ end, suffix = '', prefix = '' }) {
  const el = useRef(null);
  useEffect(() => {
    let start = 0;
    const duration = 1600;
    const step = Math.ceil(end / (duration / 16));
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
  const availableItems = listings.filter(l => l.available).length;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', overflowX: 'hidden' }}>

      {/* ── Ambient blobs ──────────────────────────────────────── */}
      <div style={{
        position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0, overflow: 'hidden',
      }}>
        {/* Top purple */}
        <div style={{
          position: 'absolute', top: '-15%', left: '15%',
          width: '600px', height: '600px', borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(139,92,246,0.15) 0%, transparent 70%)',
          filter: 'blur(80px)',
        }} />
        {/* Right pink */}
        <div style={{
          position: 'absolute', top: '20%', right: '-5%',
          width: '500px', height: '500px', borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(236,72,153,0.1) 0%, transparent 70%)',
          filter: 'blur(80px)',
        }} />
        {/* Bottom cyan */}
        <div style={{
          position: 'absolute', bottom: '5%', left: '-10%',
          width: '450px', height: '450px', borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(6,182,212,0.08) 0%, transparent 70%)',
          filter: 'blur(80px)',
        }} />
        {/* Subtle grid */}
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.018) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.018) 1px, transparent 1px)',
          backgroundSize: '60px 60px',
        }} />
      </div>

      {/* ── Hero ───────────────────────────────────────────────── */}
      <section style={{
        position: 'relative', zIndex: 1,
        paddingTop: 'clamp(7rem, 15vw, 10rem)',
        paddingBottom: 'clamp(4rem, 8vw, 6rem)',
        textAlign: 'center',
        padding: 'clamp(7rem, 14vw, 10rem) 1.5rem clamp(4rem, 8vw, 6rem)',
      }}>
        {/* Eyebrow badge */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.75rem' }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
            padding: '0.35rem 1rem 0.35rem 0.7rem',
            borderRadius: '9999px',
            background: 'rgba(139,92,246,0.1)',
            border: '1px solid rgba(139,92,246,0.28)',
            color: '#c4b5fd', fontSize: '0.8rem', fontWeight: 600,
            boxShadow: '0 0 20px rgba(139,92,246,0.15)',
            animation: 'fadeIn 0.6s ease forwards',
          }}>
            <span style={{
              width: '7px', height: '7px', borderRadius: '50%',
              background: '#a78bfa',
              boxShadow: '0 0 8px #a78bfa',
              display: 'inline-block',
              animation: 'pulse 1.5s ease-in-out infinite',
            }} />
            Now with AI-powered listing &amp; smart matching
          </div>
        </div>

        {/* Headline */}
        <h1 style={{
          fontFamily: "'Space Grotesk', sans-serif",
          fontSize: 'clamp(2.8rem, 7vw, 5.5rem)',
          fontWeight: 800, lineHeight: 1.08,
          letterSpacing: '-0.04em',
          margin: '0 auto 1.5rem', maxWidth: '820px',
          animation: 'fadeInUp 0.7s cubic-bezier(0.16,1,0.3,1) 0.1s forwards', opacity: 0,
        }}>
          <span style={{ color: '#e8edf5' }}>Borrow anything,</span><br />
          <span style={{
            background: 'linear-gradient(135deg, #c4b5fd 0%, #f472b6 55%, #67e8f9 100%)',
            backgroundSize: '200% auto',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            animation: 'gradient-shift 5s linear infinite',
          }}>
            lend everything
          </span>
        </h1>

        {/* Sub */}
        <p style={{
          color: 'rgba(200,210,230,0.6)', fontSize: 'clamp(1rem, 2vw, 1.2rem)',
          maxWidth: '520px', margin: '0 auto 2.75rem', lineHeight: 1.65,
          animation: 'fadeInUp 0.7s cubic-bezier(0.16,1,0.3,1) 0.2s forwards', opacity: 0,
        }}>
          A peer-to-peer marketplace where you earn from idle gear and borrow at
          a fraction of retail price — protected by smart escrow.
        </p>

        {/* CTA row */}
        <div style={{
          display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap',
          animation: 'fadeInUp 0.7s cubic-bezier(0.16,1,0.3,1) 0.3s forwards', opacity: 0,
        }}>
          {currentUser ? (
            <>
              <button
                onClick={() => onNavigate('main')}
                id="hero-browse-btn"
                style={{
                  padding: '0.9rem 2rem', borderRadius: '14px',
                  background: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
                  backgroundSize: '200% auto',
                  color: '#fff', fontWeight: 700, fontSize: '1rem',
                  border: 'none', cursor: 'pointer',
                  boxShadow: '0 4px 28px rgba(139,92,246,0.45)',
                  fontFamily: 'Inter, sans-serif',
                  transition: 'all 0.3s ease',
                }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 36px rgba(139,92,246,0.6)'; }}
                onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '0 4px 28px rgba(139,92,246,0.45)'; }}
              >
                Browse Marketplace →
              </button>
              <button
                onClick={() => onNavigate('lend')}
                id="hero-lend-btn"
                style={{
                  padding: '0.9rem 2rem', borderRadius: '14px',
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  color: '#e8edf5', fontWeight: 600, fontSize: '1rem',
                  cursor: 'pointer', fontFamily: 'Inter, sans-serif',
                  backdropFilter: 'blur(12px)',
                  transition: 'all 0.25s ease',
                }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.1)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.25)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.12)'; }}
              >
                📤 Start Earning
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => onNavigate('login')}
                id="hero-join-btn"
                style={{
                  padding: '0.9rem 2.25rem', borderRadius: '14px',
                  background: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
                  color: '#fff', fontWeight: 700, fontSize: '1rem',
                  border: 'none', cursor: 'pointer',
                  boxShadow: '0 4px 28px rgba(139,92,246,0.4)',
                  fontFamily: 'Inter, sans-serif', transition: 'all 0.3s ease',
                }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 36px rgba(139,92,246,0.6)'; }}
                onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '0 4px 28px rgba(139,92,246,0.4)'; }}
              >
                Join CirculateX →
              </button>
              <button
                onClick={() => onNavigate('main')}
                id="hero-explore-btn"
                style={{
                  padding: '0.9rem 2rem', borderRadius: '14px',
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  color: '#e8edf5', fontWeight: 600, fontSize: '1rem',
                  cursor: 'pointer', fontFamily: 'Inter, sans-serif',
                  backdropFilter: 'blur(12px)', transition: 'all 0.25s ease',
                }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.1)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; }}
              >
                Explore Listings
              </button>
            </>
          )}
        </div>

        {/* Live stats strip */}
        <div style={{
          display: 'flex', justifyContent: 'center', gap: 'clamp(2rem, 5vw, 4.5rem)',
          marginTop: '3.5rem', flexWrap: 'wrap',
          animation: 'fadeIn 0.8s ease 0.5s forwards', opacity: 0,
        }}>
          {[
            { label: 'Active Listings', end: availableItems || 47 },
            { label: 'Items Borrowed', end: 1280, suffix: '+' },
            { label: 'Money Saved', end: 82, prefix: '₹', suffix: 'K' },
          ].map(({ label, end, suffix, prefix }) => (
            <div key={label} style={{ textAlign: 'center' }}>
              <div style={{
                fontFamily: "'Space Grotesk', sans-serif",
                fontSize: 'clamp(1.8rem, 3.5vw, 2.5rem)', fontWeight: 800, color: '#e8edf5',
                letterSpacing: '-0.03em',
              }}>
                <AnimCounter end={end} suffix={suffix || ''} prefix={prefix || ''} />
              </div>
              <div style={{ color: 'rgba(200,210,230,0.45)', fontSize: '0.82rem', fontWeight: 500, marginTop: '0.2rem' }}>
                {label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── How it works ───────────────────────────────────────── */}
      <section style={{ position: 'relative', zIndex: 1, padding: '5rem 1.5rem' }}>
        <div style={{ maxWidth: '1060px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.45rem',
              padding: '0.3rem 0.85rem', borderRadius: '9999px',
              background: 'rgba(6,182,212,0.1)', border: '1px solid rgba(6,182,212,0.25)',
              color: '#67e8f9', fontSize: '0.78rem', fontWeight: 600, marginBottom: '1rem',
            }}>
              ✦ Simple Steps
            </div>
            <h2 style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontSize: 'clamp(1.8rem, 4vw, 2.8rem)', fontWeight: 800,
              color: '#e8edf5', margin: '0 auto', letterSpacing: '-0.03em',
            }}>
              How CirculateX Works
            </h2>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '1.25rem',
          }}>
            {[
              {
                step: '01', icon: '🔍', title: 'Discover & Request',
                desc: 'Browse the marketplace, find the item you need, and send a borrow request — all with AI-powered search.',
                accent: '#8b5cf6',
              },
              {
                step: '02', icon: '🔒', title: 'Secure Escrow',
                desc: 'Pay the deposit into CirculateX escrow. Funds are locked safely until the item is returned in good condition.',
                accent: '#06b6d4',
              },
              {
                step: '03', icon: '📦', title: 'Use & Return',
                desc: 'Enjoy the item for your rental period. Return it safely — the lender confirms and escrow is released instantly.',
                accent: '#ec4899',
              },
              {
                step: '04', icon: '💰', title: 'Earn Passively',
                desc: 'Got gear collecting dust? List it and earn every time someone borrows it. Your stuff works so you don\'t have to.',
                accent: '#10b981',
              },
            ].map((c, i) => (
              <HowCard key={i} {...c} delay={i * 0.1} />
            ))}
          </div>
        </div>
      </section>

      {/* ── AI Feature Bento ───────────────────────────────────── */}
      <section style={{ position: 'relative', zIndex: 1, padding: '5rem 1.5rem' }}>
        <div style={{ maxWidth: '1060px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.45rem',
              padding: '0.3rem 0.85rem', borderRadius: '9999px',
              background: 'rgba(139,92,246,0.1)', border: '1px solid rgba(139,92,246,0.28)',
              color: '#c4b5fd', fontSize: '0.78rem', fontWeight: 600, marginBottom: '1rem',
            }}>
              ✨ Powered by Gemini AI
            </div>
            <h2 style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontSize: 'clamp(1.8rem, 4vw, 2.8rem)', fontWeight: 800,
              color: '#e8edf5', margin: '0 auto', letterSpacing: '-0.03em',
            }}>
              Intelligence built in
            </h2>
          </div>

          {/* Bento grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(12, 1fr)',
            gridTemplateRows: 'auto auto',
            gap: '1rem',
          }}>
            {/* Big AI auto-fill */}
            <BentoCard
              gridColumn="1 / 8" gridRow="1"
              icon="✨" accent="#8b5cf6"
              title="AI Listing Auto-Fill"
              desc="Describe your item in plain language. Our Gemini-powered AI fills in the title, category, pricing estimate, and compelling description for you — in seconds."
              tag="Gemini Pro"
              bgEmoji="📝"
              onNavigate={onNavigate}
            />
            {/* Vision inspection */}
            <BentoCard
              gridColumn="8 / 13" gridRow="1"
              icon="🔬" accent="#ec4899"
              title="Visual Damage Inspection"
              desc="AI scans photos on return to detect scratches, dents, or damage — protecting both lender and borrower."
              tag="Vision AI"
              bgEmoji="📷"
              compact
            />
            {/* Vector search */}
            <BentoCard
              gridColumn="1 / 6" gridRow="2"
              icon="🧠" accent="#06b6d4"
              title="Semantic Search"
              desc="Search naturally. 'Something to film a wedding' finds cameras, tripods, and lighting — not just keyword matches."
              tag="Vector DB"
              bgEmoji="🔍"
              compact
            />
            {/* Smart pricing */}
            <BentoCard
              gridColumn="6 / 13" gridRow="2"
              icon="💡" accent="#10b981"
              title="Smart Pricing Engine"
              desc="AI suggests optimal rental prices based on category, market rates, and local demand signals — helping you earn more."
              tag="ML Pricing"
              bgEmoji="💰"
              compact
            />
          </div>
        </div>
      </section>

      {/* ── Trust banner ────────────────────────────────────────── */}
      <section style={{
        position: 'relative', zIndex: 1,
        padding: '5rem 1.5rem', textAlign: 'center',
      }}>
        <div style={{
          maxWidth: '680px', margin: '0 auto',
          padding: '3rem 2.5rem',
          background: 'rgba(22,27,39,0.6)',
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
            Your money is always protected
          </h3>
          <p style={{ color: 'rgba(200,210,230,0.55)', fontSize: '1rem', lineHeight: 1.7, marginBottom: '2rem' }}>
            CirculateX escrow holds deposits securely throughout every rental. Lenders get paid,
            borrowers get refunds — with AI-assisted dispute resolution when you need it.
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
              fontFamily: 'Inter, sans-serif', transition: 'all 0.3s ease',
            }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 32px rgba(139,92,246,0.6)'; }}
            onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '0 4px 24px rgba(139,92,246,0.4)'; }}
          >
            {currentUser ? 'Explore the Marketplace →' : 'Start Borrowing for Free →'}
          </button>
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────────────────── */}
      <footer style={{
        position: 'relative', zIndex: 1,
        borderTop: '1px solid rgba(255,255,255,0.06)',
        padding: '2rem 1.5rem',
        textAlign: 'center',
        color: 'rgba(200,210,230,0.3)',
        fontSize: '0.82rem',
        fontFamily: 'Inter, sans-serif',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
          <div style={{
            width: '22px', height: '22px', borderRadius: '7px',
            background: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '0.7rem',
          }}>✦</div>
          <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, color: 'rgba(200,210,230,0.5)' }}>
            CirculateX
          </span>
        </div>
        © {new Date().getFullYear()} CirculateX · The peer-to-peer lending platform
      </footer>
    </div>
  );
};

/* ── Sub-components ──────────────────────────────────────────────── */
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
        cursor: 'default',
        animation: `fadeInUp 0.6s cubic-bezier(0.16,1,0.3,1) ${delay}s both`,
      }}
    >
      <div style={{
        display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem',
      }}>
        <div style={{
          width: '44px', height: '44px', borderRadius: '12px',
          background: `${accent}18`,
          border: `1px solid ${accent}30`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '1.4rem',
        }}>
          {icon}
        </div>
        <span style={{
          fontFamily: "'Space Grotesk', sans-serif",
          fontSize: '0.72rem', fontWeight: 700, color: accent,
          letterSpacing: '0.08em',
        }}>
          STEP {step}
        </span>
      </div>
      <h3 style={{
        fontFamily: "'Space Grotesk', sans-serif",
        fontSize: '1.08rem', fontWeight: 700, color: '#e8edf5',
        marginBottom: '0.6rem', letterSpacing: '-0.02em',
      }}>
        {title}
      </h3>
      <p style={{ color: 'rgba(200,210,230,0.5)', fontSize: '0.87rem', lineHeight: 1.65 }}>
        {desc}
      </p>
    </div>
  );
};

const BentoCard = ({ gridColumn, gridRow, icon, accent, title, desc, tag, bgEmoji, compact, onNavigate }) => {
  const [hovered, setHovered] = React.useState(false);
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        gridColumn, gridRow,
        padding: compact ? '1.5rem' : '2rem',
        borderRadius: '22px',
        background: 'rgba(22,27,39,0.65)',
        backdropFilter: 'blur(16px)',
        border: hovered ? `1px solid ${accent}44` : '1px solid rgba(255,255,255,0.07)',
        transition: 'all 0.3s cubic-bezier(0.16,1,0.3,1)',
        transform: hovered ? 'translateY(-3px)' : 'translateY(0)',
        boxShadow: hovered ? `0 16px 40px rgba(0,0,0,0.4)` : '0 4px 16px rgba(0,0,0,0.2)',
        position: 'relative', overflow: 'hidden', cursor: 'default',
        minHeight: compact ? '160px' : '220px',
        display: 'flex', flexDirection: 'column',
      }}
    >
      {/* Ghost emoji watermark */}
      <div style={{
        position: 'absolute', right: compact ? '-12px' : '-20px',
        bottom: compact ? '-12px' : '-20px',
        fontSize: compact ? '5rem' : '7rem',
        opacity: hovered ? 0.12 : 0.07,
        transition: 'opacity 0.3s, transform 0.3s',
        transform: hovered ? 'rotate(-8deg) scale(1.06)' : 'rotate(-8deg)',
        userSelect: 'none', pointerEvents: 'none',
      }}>
        {bgEmoji}
      </div>

      {/* Tag */}
      <div style={{
        display: 'inline-flex', alignItems: 'center',
        padding: '0.22rem 0.65rem', borderRadius: '9999px',
        background: `${accent}15`, border: `1px solid ${accent}35`,
        color: accent, fontSize: '0.68rem', fontWeight: 700,
        marginBottom: compact ? '0.85rem' : '1.25rem',
        width: 'fit-content', letterSpacing: '0.03em',
      }}>
        {icon} {tag}
      </div>

      <h3 style={{
        fontFamily: "'Space Grotesk', sans-serif",
        fontSize: compact ? '1rem' : '1.2rem', fontWeight: 700,
        color: '#e8edf5', marginBottom: '0.55rem', letterSpacing: '-0.02em',
      }}>
        {title}
      </h3>
      <p style={{
        color: 'rgba(200,210,230,0.5)', fontSize: '0.85rem', lineHeight: 1.62,
        flex: 1,
      }}>
        {desc}
      </p>
    </div>
  );
};

export default HomePage;
