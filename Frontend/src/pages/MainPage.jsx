import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import ItemModal from '../components/ItemModal';

const CATEGORIES = ['All', 'Electronics', 'Gaming', 'Cameras', 'Tools', 'Music', 'Books', 'Outdoor', 'Other'];

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Highest Rated' },
];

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
  const coverImage = item.images?.[0];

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
      {/* Image or gradient banner */}
      <div style={{
        height: '150px',
        background: item.imageBg || colMap.bg,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '3.5rem', position: 'relative', overflow: 'hidden',
      }}>
        {coverImage ? (
          <img
            src={coverImage}
            alt={item.title}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <span style={{ filter: 'drop-shadow(0 4px 12px rgba(0,0,0,0.4))' }}>{item.imageEmoji}</span>
        )}

        <div style={{
          position: 'absolute', top: '0.7rem', right: '0.7rem',
          padding: '0.2rem 0.6rem', borderRadius: '9999px',
          background: item.available ? 'rgba(16,185,129,0.25)' : 'rgba(244,63,94,0.25)',
          border: `1px solid ${item.available ? 'rgba(16,185,129,0.5)' : 'rgba(244,63,94,0.5)'}`,
          color: item.available ? '#6ee7b7' : '#fca5a5',
          fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.02em',
          backdropFilter: 'blur(8px)',
        }}>
          {item.available ? '● Available' : '● On Loan'}
        </div>
      </div>

      {/* Card body */}
      <div style={{ padding: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.55rem' }}>
          <span style={{
            display: 'inline-block',
            padding: '0.18rem 0.65rem', borderRadius: '9999px',
            background: colMap.pill, color: colMap.pillText,
            fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.02em',
          }}>
            {item.category}
          </span>
          {item.condition && (
            <span style={{ color: 'rgba(200,210,230,0.45)', fontSize: '0.68rem', fontWeight: 600 }}>
              {item.condition}
            </span>
          )}
        </div>

        <h3 style={{
          fontFamily: "'Space Grotesk', sans-serif",
          color: '#e8edf5', fontSize: '0.94rem', fontWeight: 700,
          marginBottom: '0.45rem', lineHeight: 1.35,
          display: '-webkit-box', WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical', overflow: 'hidden',
          minHeight: '2.5em',
        }}>
          {item.title}
        </h3>

        <div style={{
          display: 'flex', alignItems: 'center', gap: '0.4rem',
          marginBottom: '0.85rem', color: 'rgba(200,210,230,0.55)',
          fontSize: '0.76rem', overflow: 'hidden', whiteSpace: 'nowrap',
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
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.distance}</span>
        </div>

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
            <span style={{ color: 'rgba(200,210,230,0.45)', fontSize: '0.73rem' }}>/day</span>
          </div>
          <div style={{
            color: 'rgba(200,210,230,0.45)', fontSize: '0.72rem',
            display: 'flex', alignItems: 'center', gap: '0.25rem',
          }}>
            🔒 ₹{item.deposit?.toLocaleString()} dep
          </div>
        </div>
      </div>
    </div>
  );
};

const MainPage = ({ onNavigate }) => {
  const { listings, loadingListings } = useApp();
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [sort, setSort] = useState('newest');
  const [selectedItem, setSelectedItem] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let items = listings.filter((item) => {
      const matchSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q) ||
        (item.location || '').toLowerCase().includes(q);
      const matchCat = activeCategory === 'All' || item.category === activeCategory;
      const matchAvail = !onlyAvailable || item.available;
      return matchSearch && matchCat && matchAvail;
    });

    switch (sort) {
      case 'price-asc':  items = [...items].sort((a, b) => a.pricePerDay - b.pricePerDay); break;
      case 'price-desc': items = [...items].sort((a, b) => b.pricePerDay - a.pricePerDay); break;
      case 'rating':     items = [...items].sort((a, b) => (b.rating || 0) - (a.rating || 0)); break;
      case 'newest':     items = [...items].sort((a, b) => b.postedAt - a.postedAt); break;
      default: break;
    }
    return items;
  }, [listings, search, activeCategory, onlyAvailable, sort]);

  const availableCount = filtered.filter((i) => i.available).length;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', paddingTop: '76px' }}>
      <div style={{
        position: 'fixed', top: '60px', left: '25%', width: '600px', height: '300px',
        background: 'radial-gradient(circle, rgba(139,92,246,0.12) 0%, transparent 70%)',
        filter: 'blur(80px)', pointerEvents: 'none', zIndex: 0,
      }} />

      <div style={{ position: 'relative', zIndex: 1, maxWidth: '1240px', margin: '0 auto', padding: '2rem 1.5rem 0' }}>
        {/* Header Row */}
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end',
          flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem',
        }}>
          <div>
            <h1 style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontSize: 'clamp(1.6rem, 3vw, 2.2rem)',
              fontWeight: 800, color: '#e8edf5', letterSpacing: '-0.03em',
              marginBottom: '0.25rem',
            }}>
              Marketplace
            </h1>
            <p style={{ color: 'rgba(200,210,230,0.55)', fontSize: '0.9rem' }}>
              {loadingListings
                ? 'Loading listings...'
                : `${availableCount} item${availableCount !== 1 ? 's' : ''} available to borrow by the day`}
            </p>
          </div>

          <button
            id="marketplace-lend-btn"
            onClick={() => onNavigate('lend')}
            style={{
              padding: '0.7rem 1.35rem', borderRadius: '12px',
              background: 'linear-gradient(135deg, #10b981, #059669)',
              color: '#fff', fontWeight: 700, fontSize: '0.88rem',
              border: 'none', cursor: 'pointer',
              boxShadow: '0 4px 20px rgba(16,185,129,0.35)',
              fontFamily: 'Inter, sans-serif',
            }}
          >
            + Lend an Item
          </button>
        </div>

        {/* Search Bar */}
        <div style={{ display: 'flex', gap: '0.75rem', maxWidth: '680px', marginBottom: '1.25rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: '1 1 280px' }}>
            <span style={{
              position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)',
              color: 'rgba(200,210,230,0.35)', fontSize: '1rem', pointerEvents: 'none',
            }}>🔍</span>
            <input
              id="marketplace-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search cameras, PS5, tools, or city..."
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
              onFocus={(e) => {
                e.target.style.borderColor = 'rgba(139,92,246,0.55)';
                e.target.style.boxShadow = '0 0 0 3px rgba(139,92,246,0.12)';
              }}
              onBlur={(e) => {
                e.target.style.borderColor = 'rgba(255,255,255,0.1)';
                e.target.style.boxShadow = 'none';
              }}
            />
          </div>

          <button
            type="button"
            onClick={() => setOnlyAvailable((v) => !v)}
            className={`cat-chip ${onlyAvailable ? 'cat-chip-active' : ''}`}
            style={{ padding: '0.75rem 1.05rem', borderRadius: '14px' }}
          >
            {onlyAvailable ? '● Available Only' : 'All Statuses'}
          </button>
        </div>

        {/* Category + Sort row */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.75rem',
        }}>
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            {CATEGORIES.map((cat) => (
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
            onChange={(e) => setSort(e.target.value)}
            style={{
              padding: '0.5rem 0.9rem', borderRadius: '10px',
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.1)',
              color: 'rgba(200,210,230,0.85)', fontSize: '0.82rem',
              outline: 'none', cursor: 'pointer', fontFamily: 'Inter, sans-serif',
            }}
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value} style={{ background: '#1c2236' }}>{o.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Grid */}
      <div style={{ position: 'relative', zIndex: 1, maxWidth: '1240px', margin: '0 auto' }}>
        {loadingListings ? (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: '1.25rem',
            padding: '0 1.5rem 6rem',
          }}>
            {[1, 2, 3, 4].map((n) => (
              <div key={n} style={{
                height: '280px', borderRadius: '20px',
                background: 'rgba(28,34,54,0.6)',
                border: '1px solid rgba(255,255,255,0.06)',
              }} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            justifyContent: 'center', padding: '5rem 2rem', textAlign: 'center',
          }}>
            <div style={{ fontSize: '3.5rem', marginBottom: '1rem', opacity: 0.6 }}>📦</div>
            <p style={{ fontSize: '1rem', color: 'rgba(200,210,230,0.55)', marginBottom: '1rem' }}>
              {listings.length === 0
                ? 'No listings posted yet. Be the first to lend an item!'
                : 'No listings match your current filters.'}
            </p>
            {listings.length === 0 ? (
              <button
                onClick={() => onNavigate('lend')}
                style={{
                  padding: '0.75rem 1.5rem', borderRadius: '12px',
                  background: 'linear-gradient(135deg, #10b981, #059669)',
                  border: 'none', color: '#fff', fontWeight: 700, cursor: 'pointer',
                }}
              >
                + Post First Listing
              </button>
            ) : (
              <button
                onClick={() => { setSearch(''); setActiveCategory('All'); setOnlyAvailable(false); }}
                style={{
                  background: 'none', border: 'none',
                  color: '#a78bfa', cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem',
                }}
              >
                Clear filters →
              </button>
            )}
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: '1.25rem',
            padding: '0 1.5rem 6rem',
          }}>
            {filtered.map((item) => (
              <ItemCard key={item.id} item={item} onClick={setSelectedItem} />
            ))}
          </div>
        )}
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
