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
        background: 'rgba(15, 23, 42, 0.45)',
        backdropFilter: 'blur(8px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '1rem',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#ffffff',
          border: '1px solid rgba(15,23,42,0.08)',
          borderRadius: '24px',
          maxWidth: '550px',
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          animation: 'modalIn 0.28s cubic-bezier(0.22, 1, 0.36, 1) forwards',
          boxShadow: '0 25px 70px rgba(15,23,42,0.22)',
        }}
      >
        <div style={{
          height: '190px',
          background: 'linear-gradient(135deg, #e0f2fe, #dbeafe)',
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
            padding: '0.32rem 0.85rem', borderRadius: '9999px',
            background: item.available ? 'rgba(255,255,255,0.94)' : 'rgba(255,241,242,0.94)',
            border: `1px solid ${item.available ? 'rgba(5,150,105,0.28)' : 'rgba(225,29,72,0.28)'}`,
            color: item.available ? '#059669' : '#e11d48',
            fontSize: '0.76rem', fontWeight: 700,
          }}>
            {item.available ? '● Available Now' : '● On Loan'}
          </div>

          <button
            onClick={onClose}
            style={{
              position: 'absolute', top: '1rem', left: '1rem',
              width: '34px', height: '34px', borderRadius: '50%',
              background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(15,23,42,0.1)',
              color: '#0f172a', cursor: 'pointer', fontSize: '1.1rem',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >×</button>
        </div>

        <div style={{ padding: '1.65rem' }}>
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
            <span style={{
              padding: '0.24rem 0.72rem', borderRadius: '9999px',
              background: '#eff6ff', color: '#1d4ed8', fontSize: '0.74rem', fontWeight: 700,
            }}>{item.category}</span>
            {item.condition && (
              <span style={{
                padding: '0.24rem 0.72rem', borderRadius: '9999px',
                background: '#ecfdf5', color: '#047857', fontSize: '0.74rem', fontWeight: 700,
              }}>{item.condition}</span>
            )}
            <span style={{
              padding: '0.24rem 0.72rem', borderRadius: '9999px',
              background: '#f1f5f9', color: '#475569', fontSize: '0.74rem', fontWeight: 600,
            }}>{item.minDays || 1}–{item.maxDays || 30} days</span>
          </div>

          <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.6rem' }}>
            {item.title}
          </h2>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginBottom: '1.15rem' }}>
            <div style={{
              width: '36px', height: '36px', borderRadius: '50%',
              background: 'linear-gradient(135deg, #2563eb, #0f172a)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '0.85rem', fontWeight: 700, color: '#fff',
            }}>{(item.lender || 'L')[0]}</div>
            <div>
              <div style={{ color: '#0f172a', fontSize: '0.9rem', fontWeight: 700 }}>{item.lender}</div>
              <div style={{ color: '#64748b', fontSize: '0.78rem' }}>
                {item.rating ? `${stars} ${item.rating} · ` : ''}{item.totalLends} lends · {item.distance}
              </div>
            </div>
          </div>

          <p style={{ color: '#475569', fontSize: '0.9rem', lineHeight: 1.68, marginBottom: '1.35rem' }}>
            {item.description}
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1.15rem' }}>
            <div style={{ padding: '1rem', borderRadius: '14px', background: '#f8fafc', border: '1px solid rgba(15,23,42,0.06)' }}>
              <div style={{ color: '#059669', fontSize: '0.72rem', fontWeight: 700, marginBottom: '0.25rem', textTransform: 'uppercase' }}>Price / Day</div>
              <div style={{ color: '#0f172a', fontSize: '1.45rem', fontWeight: 800 }}>₹{item.pricePerDay.toLocaleString()}</div>
            </div>
            <div style={{ padding: '1rem', borderRadius: '14px', background: '#eff6ff', border: '1px solid rgba(37,99,235,0.14)' }}>
              <div style={{ color: '#2563eb', fontSize: '0.72rem', fontWeight: 700, marginBottom: '0.25rem', textTransform: 'uppercase' }}>Refundable Deposit</div>
              <div style={{ color: '#0f172a', fontSize: '1.45rem', fontWeight: 800 }}>₹{item.deposit.toLocaleString()}</div>
            </div>
          </div>

          <div style={{
            padding: '0.75rem 1rem', borderRadius: '12px',
            background: '#f0f9ff', border: '1px solid #bae6fd',
            color: '#0369a1', fontSize: '0.8rem', lineHeight: 1.5, marginBottom: '1.25rem',
          }}>
            🔒 Deposit stays locked in CirculateX Escrow and is refunded when the item is returned safely.
          </div>

          {reviews.length > 0 && (
            <div style={{ marginBottom: '1.2rem' }}>
              <div style={{ color: '#64748b', fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', marginBottom: '0.45rem' }}>
                Recent Reviews ({reviews.length})
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                {reviews.slice(0, 2).map((rev) => (
                  <div key={rev._id} style={{
                    padding: '0.65rem 0.85rem', borderRadius: '10px',
                    background: '#f8fafc', border: '1px solid rgba(15,23,42,0.06)', fontSize: '0.8rem',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.15rem' }}>
                      <strong style={{ color: '#0f172a' }}>{rev.reviewerId?.name || 'Borrower'}</strong>
                      <span style={{ color: '#d97706' }}>{'★'.repeat(rev.rating)}</span>
                    </div>
                    {rev.comment && <div style={{ color: '#475569' }}>{rev.comment}</div>}
                  </div>
                ))}
              </div>
            </div>
          )}

          <button
            id={`modal-borrow-btn-${item.id}`}
            disabled={!item.available || isOwnListing}
            onClick={() => { onClose(); onBorrow(item); }}
            className="btn-primary-dark"
            style={{
              width: '100%', padding: '0.95rem', fontSize: '0.98rem',
              opacity: !item.available || isOwnListing ? 0.45 : 1,
              cursor: !item.available || isOwnListing ? 'not-allowed' : 'pointer',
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
