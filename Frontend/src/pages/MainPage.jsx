import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import ItemModal from '../components/ItemModal';

const CATEGORIES = ['All', 'Electronics', 'Gaming', 'Cameras', 'Tools', 'Music', 'Books', 'Outdoor', 'Other'];

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'price-asc', label: 'Price ↑' },
  { value: 'price-desc', label: 'Price ↓' },
  { value: 'rating', label: 'Highest Rated' },
];

/* ── Colour maps per category ─────────────────────────────────── */
const CAT_COLOURS = {
  Electronics: { bg: 'linear-gradient(135deg, #1e293b, #0f172a)', pill: 'rgba(96,165,250,0.2)', pillText: '#93c5fd' },
  Gaming:      { bg: 'linear-gradient(135deg, #1e1b4b, #312e81)', pill: 'rgba(139,92,246,0.2)', pillText: '#c4b5fd' },
  Cameras:     { bg: 'linear-gradient(135deg, #14202e, #1e3a5f)', pill: 'rgba(6,182,212,0.2)',  pillText: '#67e8f9' },
  Tools:       { bg: 'linear-gradient(135deg, #2d1a0e, #4a2507)', pill: 'rgba(234,88,12,0.2)',  pillText: '#fdba74' },
  Music:       { bg: 'linear-gradient(135deg, #4a1942, #7e1d6b)', pill: 'rgba(236,72,153,0.2)', pillText: '#f9a8d4' },
  Books:       { bg: 'linear-gradient(135deg, #1a2e1a, #14532d)', pill: 'rgba(16,185,129,0.2)', pillText: '#6ee7b7' },
  Outdoor:     { bg: 'linear-gradient(135deg, #164e3b, #065f46)', pill: 'rgba(52,211,153,0.2)', pillText: '#6ee7b7' },
  Other:       { bg: 'linear-gradient(135deg, #1c1c2e, #2a2a3e)', pill: 'rgba(148,163,184,0.2)', pillText: '#cbd5e1' },
};

const ItemCard = ({ item, onClick }) => {
  const [hovered, setHovered] = useState(false);
  const colMap = CAT_COLOURS[item.category] || CAT_COLOURS.Other;

  return (
    <div
      className="item-card"
      onClick={() => onClick(item)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        transform: hovered ? 'translateY(-5px)' : 'translateY(0)',
        boxShadow: hovered
          ? '0 20px 50px rgba(0,0,0,0.55), 0 0 25px rgba(139,92,246,0.12)'
          : '0 4px 16px rgba(0,0,0,0.3)',
        borderColor: hovered ? 'rgba(139,92,246,0.3)' : 'rgba(255,255,255,0.07)',
      }}
    >
      {/* Image banner */}
      <div style={{
        height: '145px',
        background: item.imageBg || colMap.bg,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '3.5rem', position: 'relative', overflow: 'hidden',
      }}>
        <span style={{ filter: 'drop-shadow(0 4px 12px rgba(0,0,0,0.4))' }}>{item.imageEmoji}</span>

        {/* Availability pill */}
        <div style={{
          position: 'absolute', top: '0.7rem', right: '0.7rem',
          padding: '0.2rem 0.6rem', borderRadius: '9999px',
          background: item.available ? 'rgba(16,185,129,0.2)' : 'rgba(244,63,94,0.2)',
          border: `1px solid ${item.available ? 'rgba(16,185,129,0.45)' : 'rgba(244,63,94,0.45)'}`,
          color: item.available ? '#6ee7b7' : '#fca5a5',
          fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.02em',
          backdropFilter: 'blur(8px)',
        }}>
          {item.available ? '● Available' : '● On Loan'}
        </div>

        {/* Shimmer overlay on hover */}
        {hovered && (
          <div style={{
            position: 'absolute', inset: 0,
            background: 'linear-gradient(135deg, transparent 40%, rgba(255,255,255,0.06) 60%, transparent 80%)',
            pointerEvents: 'none',
          }} />
        )}
      </div>

      {/* Card body */}
      <div style={{ padding: '1rem' }}>
        {/* Category badge */}
        <span style={{
          display: 'inline-block',
          padding: '0.18rem 0.65rem', borderRadius: '9999px',
          background: colMap.pill, color: colMap.pillText,
          fontSize: '0.7rem', fontWeight: 700,
          marginBottom: '0.55rem', letterSpacing: '0.02em',
        }}>
          {item.category}
        </span>

        <h3 style={{
          fontFamily: "'Space Grotesk', sans-serif",
          color: '#e8edf5', fontSize: '0.92rem', fontWeight: 700,
          marginBottom: '0.4rem', lineHeight: 1.35,
          display: '-webkit-box', WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical', overflow: 'hidden',
        }}>
          {item.title}
        </h3>

        {/* Lender info */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: '0.4rem',
          marginBottom: '0.85rem', color: 'rgba(200,210,230,0.55)',
          fontSize: '0.76rem',
        }}>
          <div style={{
            width: '18px', height: '18px', borderRadius: '50%',
            background: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '0.55rem', fontWeight: 700, color: '#fff', flexShrink: 0,
          }}>
            {(item.lender || 'U')[0]}
          </div>
          <span style={{ color: 'rgba(200,210,230,0.75)' }}>{item.lender}</span>
          <span>·</span>
          <span style={{ color: item.rating ? '#fbbf24' : 'rgba(200,210,230,0.4)' }}>
            {item.rating ? `${item.rating} ★` : 'New'}
          </span>
          <span>·</span>
          <span>{item.distance}</span>
        </div>

        {/* Price row */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          paddingTop: '0.65rem',
          borderTop: '1px solid rgba(255,255,255,0.05)',
        }}>
          <div>
            <span style={{
              color: '#6ee7b7', fontFamily: "'Space Grotesk', sans-serif",
              fontSize: '1.15rem', fontWeight: 800,
            }}>
              ₹{item.pricePerDay?.toLocaleString()}
            </span>
            <span style={{ color: 'rgba(200,210,230,0.4)', fontSize: '0.73rem' }}>/day</span>
          </div>
          <div style={{
            color: 'rgba(200,210,230,0.4)', fontSize: '0.71rem',
            display: 'flex', alignItems: 'center', gap: '0.25rem',
          }}>
            🔒 ₹{item.deposit?.toLocaleString()}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ── Main Page ────────────────────────────────────────────────── */
const MainPage = ({ onNavigate }) => {
  const { listings } = useApp();
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [sort, setSort] = useState('newest');
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);

  const filtered = useMemo(() => {
    let items = listings.filter(item => {
      const q = search.toLowerCase();
      const matchSearch = item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q);
      const matchCat = activeCategory === 'All' || item.category === activeCategory;
      return matchSearch && matchCat;
    });
    switch (sort) {
      case 'price-asc':  items = [...items].sort((a, b) => a.pricePerDay - b.pricePerDay); break;
      case 'price-desc': items = [...items].sort((a, b) => b.pricePerDay - a.pricePerDay); break;
      case 'rating':     items = [...items].sort((a, b) => (b.rating || 0) - (a.rating || 0)); break;
      case 'newest':     items = [...items].sort((a, b) => b.postedAt - a.postedAt); break;
      default: break;
    }
    return items;
  }, [listings, search, activeCategory, sort]);

  const availableCount = filtered.filter(i => i.available).length;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', paddingTop: '76px' }}>

      {/* Ambient glow */}
      <div style={{
        position: 'fixed', top: '60px', left: '25%', width: '600px', height: '300px',
        background: 'radial-gradient(circle, rgba(139,92,246,0.12) 0%, transparent 70%)',
        filter: 'blur(80px)', pointerEvents: 'none', zIndex: 0,
      }} />

      {/* Header */}
      <div style={{ position: 'relative', zIndex: 1, padding: '2rem 2rem 0' }}>
        <div style={{ marginBottom: '1.5rem' }}>
          <h1 style={{
            fontFamily: "'Space Grotesk', sans-serif",
            fontSize: 'clamp(1.6rem, 3vw, 2.2rem)',
            fontWeight: 800, color: '#e8edf5', letterSpacing: '-0.03em',
            marginBottom: '0.25rem',
          }}>
            Marketplace
          </h1>
          <p style={{ color: 'rgba(200,210,230,0.5)', fontSize: '0.9rem' }}>
            {availableCount} item{availableCount !== 1 ? 's' : ''} available to borrow right now
          </p>
        </div>

        {/* Search + AI pill */}
        <div style={{ display: 'flex', gap: '0.75rem', maxWidth: '680px', marginBottom: '1.25rem', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <span style={{
              position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)',
              color: 'rgba(200,210,230,0.35)', fontSize: '1rem', pointerEvents: 'none',
            }}>🔍</span>
            <input
              id="marketplace-search"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search cameras, PS5, drills, or 'something to film videos'..."
              style={{
                width: '100%',
                padding: '0.8rem 1rem 0.8rem 2.75rem',
                borderRadius: '14px',
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.1)',
                color: '#e8edf5', fontSize: '0.9rem', outline: 'none',
                fontFamily: 'Inter, sans-serif',
                transition: 'border-color 0.2s, box-shadow 0.2s',
                boxSizing: 'border-box',
                backdropFilter: 'blur(12px)',
              }}
              onFocus={e => {
                e.target.style.borderColor = 'rgba(139,92,246,0.55)';
                e.target.style.boxShadow = '0 0 0 3px rgba(139,92,246,0.12)';
              }}
              onBlur={e => {
                e.target.style.borderColor = 'rgba(255,255,255,0.1)';
                e.target.style.boxShadow = 'none';
              }}
            />
          </div>

          <div style={{
            padding: '0.72rem 1.1rem',
            borderRadius: '14px',
            background: 'linear-gradient(135deg, rgba(139,92,246,0.18), rgba(236,72,153,0.18))',
            border: '1px solid rgba(139,92,246,0.35)',
            color: '#c4b5fd', fontSize: '0.82rem', fontWeight: 700,
            display: 'flex', alignItems: 'center', gap: '0.4rem',
            whiteSpace: 'nowrap', fontFamily: 'Inter, sans-serif',
            cursor: 'default', boxShadow: '0 0 16px rgba(139,92,246,0.15)',
          }}>
            ✨ AI Vector Search
          </div>
        </div>

        {/* Category + Sort row */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.75rem',
        }}>
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                id={`filter-${cat.toLowerCase()}`}
                onClick={() => setActiveCategory(cat)}
                className={`cat-chip ${activeCategory === cat ? 'cat-chip-active' : ''}`}
              >
                {cat}
              </button>
            ))}
          </div>

          <select
            id="marketplace-sort"
            value={sort}
            onChange={e => setSort(e.target.value)}
            style={{
              padding: '0.45rem 0.9rem', borderRadius: '10px',
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.1)',
              color: 'rgba(200,210,230,0.8)', fontSize: '0.8rem',
              outline: 'none', cursor: 'pointer', fontFamily: 'Inter, sans-serif',
            }}
          >
            {SORT_OPTIONS.map(o => (
              <option key={o.value} value={o.value} style={{ background: '#1c2236' }}>{o.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Grid */}
      <div style={{ position: 'relative', zIndex: 1 }}>
        {filtered.length === 0 ? (
          <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            justifyContent: 'center', padding: '6rem 2rem', textAlign: 'center',
          }}>
            <div style={{ fontSize: '3.5rem', marginBottom: '1rem', opacity: 0.6 }}>📦</div>
            <p style={{ fontSize: '1rem', color: 'rgba(200,210,230,0.5)' }}>
              No listings match your search.
            </p>
            <button
              onClick={() => { setSearch(''); setActiveCategory('All'); }}
              style={{
                marginTop: '1rem', background: 'none', border: 'none',
                color: '#a78bfa', cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem',
              }}
            >
              Clear filters →
            </button>
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: '1.25rem',
            padding: '0 2rem 8rem',
          }}>
            {filtered.map(item => (
              <ItemCard key={item.id} item={item} onClick={setSelectedItem} />
            ))}
          </div>
        )}
      </div>

      {/* FAB */}
      <div style={{
        position: 'fixed', bottom: '2rem', right: '2rem',
        display: 'flex', flexDirection: 'column', alignItems: 'flex-end',
        gap: '0.75rem', zIndex: 100,
      }}>
        {menuOpen && (
          <>
            <button
              id="corner-lend-btn"
              onClick={() => { setMenuOpen(false); onNavigate('lend'); }}
              style={{
                display: 'flex', alignItems: 'center', gap: '0.6rem',
                padding: '0.75rem 1.4rem', borderRadius: '9999px',
                background: 'linear-gradient(135deg, #10b981, #059669)',
                color: '#fff', fontWeight: 700, fontSize: '0.92rem',
                border: 'none', cursor: 'pointer',
                boxShadow: '0 4px 24px rgba(16,185,129,0.4)',
                animation: 'fadeInUp 0.2s ease',
                whiteSpace: 'nowrap', fontFamily: 'Inter, sans-serif',
              }}
            >📤 Lend an Item</button>
            <button
              id="corner-borrow-btn"
              onClick={() => { setMenuOpen(false); onNavigate('borrow'); }}
              style={{
                display: 'flex', alignItems: 'center', gap: '0.6rem',
                padding: '0.75rem 1.4rem', borderRadius: '9999px',
                background: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
                color: '#fff', fontWeight: 700, fontSize: '0.92rem',
                border: 'none', cursor: 'pointer',
                boxShadow: '0 4px 24px rgba(139,92,246,0.4)',
                animation: 'fadeInUp 0.25s ease',
                whiteSpace: 'nowrap', fontFamily: 'Inter, sans-serif',
              }}
            >📥 Borrow Item</button>
          </>
        )}
        <button
          id="corner-fab-btn"
          onClick={() => setMenuOpen(o => !o)}
          style={{
            width: '54px', height: '54px', borderRadius: '50%',
            background: menuOpen
              ? 'rgba(22,27,39,0.95)'
              : 'linear-gradient(135deg, #8b5cf6, #ec4899)',
            color: '#fff',
            border: menuOpen ? '1px solid rgba(139,92,246,0.4)' : 'none',
            cursor: 'pointer', fontSize: '1.5rem',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 4px 24px rgba(139,92,246,0.45)',
            transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
            transform: menuOpen ? 'rotate(45deg)' : 'rotate(0deg)',
          }}
        >+</button>
      </div>

      {selectedItem && (
        <ItemModal
          item={selectedItem}
          onClose={() => setSelectedItem(null)}
          onBorrow={(item) => { setSelectedItem(null); onNavigate('borrow', { prefillItem: item }); }}
        />
      )}
    </div>
  );
};

export default MainPage;
