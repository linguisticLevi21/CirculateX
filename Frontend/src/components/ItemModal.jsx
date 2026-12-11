import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { reviewsApi } from '../services/api';

const ItemModal = ({ item, onClose, onBorrow }) => {
  const { currentUser } = useApp();
  const [reviews, setReviews] = useState([]);

  useEffect(() => {
    const handleKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  useEffect(() => {
    if (!item?._id) return;
    reviewsApi.getListingReviews(item._id)
      .then((res) => setReviews(res.data?.reviews || []))
      .catch(() => setReviews([]));
  }, [item?._id]);

  if (!item) return null;

  const isOwnListing = currentUser && item.lenderId && String(item.lenderId) === String(currentUser._id);
  const stars = item.rating ? '★'.repeat(Math.round(item.rating)) : '';
  const coverImage = item.images?.[0];

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 500,
        background: 'rgba(0,0,0,0.72)',
        backdropFilter: 'blur(8px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '1rem',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: 'var(--bg-card)',
          border: '1px solid rgba(139,92,246,0.25)',
          borderRadius: '24px',
          maxWidth: '560px',
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          animation: 'modalIn 0.35s cubic-bezier(0.34, 1.56, 0.64, 1) forwards',
          boxShadow: '0 25px 80px rgba(0,0,0,0.6)',
        }}
      >
        {/* Banner */}
        <div style={{
          height: '190px',
          background: item.imageBg,
          borderRadius: '24px 24px 0 0',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '5rem', position: 'relative', overflow: 'hidden',
        }}>
          {coverImage ? (
            <img src={coverImage} alt={item.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            item.imageEmoji
          )}

          <div style={{
            position: 'absolute', top: '1rem', right: '1rem',
            padding: '0.35rem 0.85rem', borderRadius: '100px',
            background: item.available ? 'rgba(16,185,129,0.25)' : 'rgba(244,63,94,0.25)',
            border: `1px solid ${item.available ? 'rgba(16,185,129,0.5)' : 'rgba(244,63,94,0.5)'}`,
            color: item.available ? '#6ee7b7' : '#fca5a5',
            fontSize: '0.78rem', fontWeight: 700, backdropFilter: 'blur(8px)',
          }}>
            {item.available ? '● Available Now' : '● On Loan'}
          </div>

          <button
            onClick={onClose}
            style={{
              position: 'absolute', top: '1rem', left: '1rem',
              width: '36px', height: '36px', borderRadius: '50%',
              background: 'rgba(0,0,0,0.55)', border: '1px solid rgba(255,255,255,0.12)',
              color: '#fff', cursor: 'pointer', fontSize: '1.1rem',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              backdropFilter: 'blur(8px)',
            }}
          >×</button>
        </div>

        <div style={{ padding: '1.75rem' }}>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
            <span style={{
              padding: '0.25rem 0.75rem', borderRadius: '100px',
              background: 'rgba(139,92,246,0.15)', border: '1px solid rgba(139,92,246,0.3)',
              color: '#a78bfa', fontSize: '0.75rem', fontWeight: 600,
            }}>{item.category}</span>
            {item.condition && (
              <span style={{
                padding: '0.25rem 0.75rem', borderRadius: '100px',
                background: 'rgba(6,182,212,0.12)', border: '1px solid rgba(6,182,212,0.25)',
                color: '#67e8f9', fontSize: '0.75rem', fontWeight: 600,
              }}>{item.condition}</span>
            )}
            <span style={{
              padding: '0.25rem 0.75rem', borderRadius: '100px',
              background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)',
              color: '#cbd5e1', fontSize: '0.75rem', fontWeight: 600,
            }}>{item.minDays || 1}–{item.maxDays || 30} days</span>
          </div>

          <h2 style={{
            fontFamily: "'Space Grotesk', sans-serif",
            fontSize: '1.45rem', fontWeight: 700, color: '#f1f5f9', marginBottom: '0.6rem',
          }}>{item.title}</h2>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', marginBottom: '1.25rem' }}>
            <div style={{
              width: '36px', height: '36px', borderRadius: '50%',
              background: 'linear-gradient(135deg, #8b5cf6, #06b6d4)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '0.85rem', fontWeight: 700, color: '#fff',
            }}>{(item.lender || 'L')[0]}</div>
            <div>
              <div style={{ color: '#f1f5f9', fontSize: '0.9rem', fontWeight: 600 }}>{item.lender}</div>
              <div style={{ color: '#94a3b8', fontSize: '0.78rem' }}>
                {item.rating ? `${stars} ${item.rating} · ` : ''}{item.totalLends} lends · {item.distance}
              </div>
            </div>
          </div>

          <p style={{ color: '#cbd5e1', fontSize: '0.9rem', lineHeight: 1.7, marginBottom: '1.5rem' }}>
            {item.description}
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1.25rem' }}>
            <div style={{
              padding: '1rem', borderRadius: '12px',
              background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)',
            }}>
              <div style={{ color: '#10b981', fontSize: '0.74rem', fontWeight: 600, marginBottom: '0.25rem', textTransform: 'uppercase' }}>Price / Day</div>
              <div style={{ color: '#f1f5f9', fontSize: '1.45rem', fontWeight: 800, fontFamily: "'Space Grotesk', sans-serif" }}>
                ₹{item.pricePerDay.toLocaleString()}
              </div>
            </div>
            <div style={{
              padding: '1rem', borderRadius: '12px',
              background: 'rgba(139,92,246,0.08)', border: '1px solid rgba(139,92,246,0.2)',
            }}>
              <div style={{ color: '#a78bfa', fontSize: '0.74rem', fontWeight: 600, marginBottom: '0.25rem', textTransform: 'uppercase' }}>Refundable Deposit</div>
              <div style={{ color: '#f1f5f9', fontSize: '1.45rem', fontWeight: 800, fontFamily: "'Space Grotesk', sans-serif" }}>
                ₹{item.deposit.toLocaleString()}
              </div>
            </div>
          </div>

          <div style={{
            padding: '0.75rem 1rem', borderRadius: '10px',
            background: 'rgba(6,182,212,0.08)', border: '1px solid rgba(6,182,212,0.18)',
            color: '#67e8f9', fontSize: '0.8rem', lineHeight: 1.5, marginBottom: '1.25rem',
          }}>
            🔒 Deposit stays locked in CirculateX Escrow and is refunded when the item is returned safely.
          </div>

          {reviews.length > 0 && (
            <div style={{ marginBottom: '1.25rem' }}>
              <div style={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', marginBottom: '0.5rem' }}>
                Recent Reviews ({reviews.length})
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {reviews.slice(0, 2).map((rev) => (
                  <div key={rev._id} style={{
                    padding: '0.65rem 0.85rem', borderRadius: '10px',
                    background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)',
                    fontSize: '0.8rem',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.2rem' }}>
                      <strong style={{ color: '#f1f5f9' }}>{rev.reviewerId?.name || 'Borrower'}</strong>
                      <span style={{ color: '#fbbf24' }}>{'★'.repeat(rev.rating)}</span>
                    </div>
                    {rev.comment && <div style={{ color: '#94a3b8' }}>{rev.comment}</div>}
                  </div>
                ))}
              </div>
            </div>
          )}

          <button
            id={`modal-borrow-btn-${item.id}`}
            disabled={!item.available || isOwnListing}
            onClick={() => { onClose(); onBorrow(item); }}
            style={{
              width: '100%', padding: '1rem', borderRadius: '12px',
              background: !item.available || isOwnListing
                ? 'rgba(30,30,50,0.8)'
                : 'linear-gradient(135deg, #8b5cf6, #6366f1)',
              color: !item.available || isOwnListing ? '#64748b' : '#fff',
              fontWeight: 700, fontSize: '1rem',
              border: !item.available || isOwnListing ? '1px solid rgba(255,255,255,0.06)' : 'none',
              cursor: !item.available || isOwnListing ? 'not-allowed' : 'pointer',
              boxShadow: item.available && !isOwnListing ? '0 0 28px rgba(139,92,246,0.35)' : 'none',
            }}
          >
            {isOwnListing
              ? 'This is Your Listing'
              : item.available
                ? '📅 Select Days & Request to Borrow'
                : '⏳ Currently Reserved / On Loan'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ItemModal;
