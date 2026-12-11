import React, { useState, useMemo, useEffect } from 'react';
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
  Electronics: { bg: 'linear-gradient(135deg, #e0f2fe, #dbeafe)', pill: '#eff6ff', pillText: '#1d4ed8' },
  Gaming:      { bg: 'linear-gradient(135deg, #ede9fe, #e0e7ff)', pill: '#eef2ff', pillText: '#4338ca' },
  Cameras:     { bg: 'linear-gradient(135deg, #cffafe, #e0f2fe)', pill: '#ecfeff', pillText: '#0e7490' },
  Tools:       { bg: 'linear-gradient(135deg, #ffedd5, #fef3c7)', pill: '#fff7ed', pillText: '#c2410c' },
  Music:       { bg: 'linear-gradient(135deg, #fce7f3, #fae8ff)', pill: '#fdf2f8', pillText: '#be185d' },
  Books:       { bg: 'linear-gradient(135deg, #dcfce7, #d1fae5)', pill: '#ecfdf5', pillText: '#047857' },
  Outdoor:     { bg: 'linear-gradient(135deg, #d1fae5, #cffafe)', pill: '#ecfdf5', pillText: '#0f766e' },
  Other:       { bg: 'linear-gradient(135deg, #f1f5f9, #e2e8f0)', pill: '#f1f5f9', pillText: '#475569' },
};

const ItemCard = ({ item, onClick }) => {
  const colMap = CAT_COLOURS[item.category] || CAT_COLOURS.Other;
  const coverImage = item.images?.[0];

  return (
    <div className="item-card" onClick={() => onClick(item)}>
      <div style={{
        height: '155px',
        background: colMap.bg,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '3.5rem', position: 'relative', overflow: 'hidden',
      }}>
        {coverImage ? (
          <img src={coverImage} alt={item.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          <span style={{ filter: 'drop-shadow(0 6px 14px rgba(15,23,42,0.12))' }}>{item.imageEmoji}</span>
        )}

        <div style={{
          position: 'absolute', top: '0.7rem', right: '0.7rem',
          padding: '0.22rem 0.65rem', borderRadius: '9999px',
          background: item.available ? 'rgba(255,255,255,0.92)' : 'rgba(255,241,242,0.94)',
          border: `1px solid ${item.available ? 'rgba(5,150,105,0.25)' : 'rgba(225,29,72,0.25)'}`,
          color: item.available ? '#059669' : '#e11d48',
          fontSize: '0.68rem', fontWeight: 700,
          boxShadow: '0 2px 8px rgba(15,23,42,0.08)',
        }}>
          {item.available ? '● Available' : '● On Loan'}
        </div>
      </div>

      <div style={{ padding: '1.05rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
          <span style={{
            display: 'inline-block', padding: '0.2rem 0.65rem', borderRadius: '9999px',
            background: colMap.pill, color: colMap.pillText,
            fontSize: '0.7rem', fontWeight: 700,
          }}>{item.category}</span>
          {item.condition && (
            <span style={{ color: '#64748b', fontSize: '0.7rem', fontWeight: 600 }}>{item.condition}</span>
          )}
        </div>

        <h3 style={{
          fontFamily: "'Plus Jakarta Sans', sans-serif",
          color: '#0f172a', fontSize: '0.96rem', fontWeight: 700,
          marginBottom: '0.45rem', lineHeight: 1.35,
          display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
          minHeight: '2.55em',
        }}>
          {item.title}
        </h3>

        <div style={{
          display: 'flex', alignItems: 'center', gap: '0.4rem',
          marginBottom: '0.85rem', color: '#64748b', fontSize: '0.76rem',
          overflow: 'hidden', whiteSpace: 'nowrap',
        }}>
          <div style={{
            width: '18px', height: '18px', borderRadius: '50%',
            background: 'linear-gradient(135deg, #2563eb, #0f172a)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '0.56rem', fontWeight: 700, color: '#fff', flexShrink: 0,
          }}>{(item.lender || 'U')[0]}</div>
          <span style={{ color: '#334155', fontWeight: 600 }}>{item.lender}</span>
          <span>·</span>
          <span style={{ color: item.rating ? '#d97706' : '#64748b', fontWeight: 600 }}>
            {item.rating ? `${item.rating} ★` : 'New'}
          </span>
          <span>·</span>
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.distance}</span>
        </div>

        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          paddingTop: '0.7rem', borderTop: '1px solid rgba(15,23,42,0.06)',
        }}>
          <div>
            <span style={{
              color: '#0f172a', fontFamily: "'Plus Jakarta Sans', sans-serif",
              fontSize: '1.15rem', fontWeight: 800,
            }}>₹{item.pricePerDay?.toLocaleString()}</span>
            <span style={{ color: '#64748b', fontSize: '0.74rem' }}>/day</span>
          </div>
          <div style={{ color: '#2563eb', fontSize: '0.73rem', fontWeight: 600 }}>
            🔒 ₹{item.deposit?.toLocaleString()} dep
          </div>
        </div>
      </div>
    </div>
  );
};

const MainPage = ({ onNavigate, initialSearch = '' }) => {
  const { listings, loadingListings } = useApp();
  const [search, setSearch] = useState(initialSearch);
  const [activeCategory, setActiveCategory] = useState('All');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [sort, setSort] = useState('newest');
  const [selectedItem, setSelectedItem] = useState(null);

  useEffect(() => {
    if (initialSearch !== undefined && initialSearch !== '') {
      setSearch(initialSearch);
    }
  }, [initialSearch]);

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
    <div style={{ minHeight: '100vh', background: '#f6f8fc', paddingTop: '82px' }}>
      {/* Soft top sky glow */}
      <div style={{
        position: 'fixed', top: 0, left: 0, right: 0, height: '240px',
        background: 'linear-gradient(180deg, rgba(186,230,253,0.35) 0%, rgba(246,248,252,0) 100%)',
        pointerEvents: 'none', zIndex: 0,
      }} />

      <div style={{ position: 'relative', zIndex: 1, maxWidth: '1240px', margin: '0 auto', padding: '1.75rem 1.5rem 0' }}>
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end',
          flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem',
        }}>
          <div>
            <h1 style={{
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              fontSize: 'clamp(1.7rem, 3vw, 2.25rem)',
              fontWeight: 800, color: '#0f172a', letterSpacing: '-0.03em', marginBottom: '0.2rem',
            }}>Marketplace</h1>
            <p style={{ color: '#64748b', fontSize: '0.92rem' }}>
              {loadingListings
                ? 'Loading listings...'
                : `${availableCount} item${availableCount !== 1 ? 's' : ''} ready to borrow by the day`}
            </p>
          </div>

          <button id="marketplace-lend-btn" onClick={() => onNavigate('lend')} className="btn-primary-blue">
            + Lend an Item
          </button>
        </div>

        {/* Search & Status Bar */}
        <div style={{ display: 'flex', gap: '0.75rem', maxWidth: '700px', marginBottom: '1.25rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: '1 1 280px' }}>
            <span style={{
              position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)',
              color: '#94a3b8', fontSize: '0.95rem', pointerEvents: 'none',
            }}>🔍</span>
            <input
              id="marketplace-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search cameras, PS5, tools, or city..."
              style={{
                width: '100%', padding: '0.8rem 1rem 0.8rem 2.65rem',
                borderRadius: '14px', background: '#ffffff',
                border: '1px solid rgba(15,23,42,0.1)',
                color: '#0f172a', fontSize: '0.9rem', outline: 'none',
                boxShadow: '0 2px 10px rgba(15,23,42,0.03)',
                transition: 'border-color 0.2s, box-shadow 0.2s', boxSizing: 'border-box',
              }}
              onFocus={(e) => {
                e.target.style.borderColor = '#2563eb';
                e.target.style.boxShadow = '0 0 0 3px rgba(37,99,235,0.12)';
              }}
              onBlur={(e) => {
                e.target.style.borderColor = 'rgba(15,23,42,0.1)';
                e.target.style.boxShadow = '0 2px 10px rgba(15,23,42,0.03)';
              }}
            />
          </div>

          <button
            type="button"
            onClick={() => setOnlyAvailable((v) => !v)}
            className={`cat-chip ${onlyAvailable ? 'cat-chip-active' : ''}`}
            style={{ padding: '0.78rem 1.1rem', borderRadius: '14px' }}
          >
            {onlyAvailable ? '● Available Only' : 'All Statuses'}
          </button>
        </div>

        {/* Category & Sort Row */}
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
              >{cat}</button>
            ))}
          </div>

          <select
            id="marketplace-sort"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            style={{
              padding: '0.52rem 0.95rem', borderRadius: '10px',
              background: '#ffffff', border: '1px solid rgba(15,23,42,0.1)',
              color: '#334155', fontSize: '0.82rem', fontWeight: 600,
              outline: 'none', cursor: 'pointer',
            }}
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Grid */}
      <div style={{ position: 'relative', zIndex: 1, maxWidth: '1240px', margin: '0 auto' }}>
        {loadingListings ? (
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: '1.25rem', padding: '0 1.5rem 6rem',
          }}>
            {[1, 2, 3, 4].map((n) => (
              <div key={n} style={{
                height: '290px', borderRadius: '20px',
                background: '#ffffff', border: '1px solid rgba(15,23,42,0.06)',
              }} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '5rem 2rem' }}>
            <div style={{ fontSize: '3.2rem', marginBottom: '0.85rem' }}>📦</div>
            <p style={{ fontSize: '1rem', color: '#64748b', marginBottom: '1rem' }}>
              {listings.length === 0 ? 'No listings posted yet. Be the first to lend!' : 'No listings match your filters.'}
            </p>
            {listings.length === 0 ? (
              <button onClick={() => onNavigate('lend')} className="btn-primary-blue">+ Post First Listing</button>
            ) : (
              <button
                onClick={() => { setSearch(''); setActiveCategory('All'); setOnlyAvailable(false); }}
                style={{ background: 'none', border: 'none', color: '#2563eb', cursor: 'pointer', fontWeight: 700, fontSize: '0.9rem' }}
              >Clear filters →</button>
            )}
          </div>
        ) : (
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: '1.25rem', padding: '0 1.5rem 6rem',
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
