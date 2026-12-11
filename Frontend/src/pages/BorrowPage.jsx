import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';

const PLATFORM_FEE = 49;

const BorrowPage = ({ onNavigate, prefillItem }) => {
  const { currentUser, listings, createBorrowRequest, addToast } = useApp();

  const availableListings = listings.filter(
    (l) => l.available && (!currentUser || l.lenderId !== currentUser._id)
  );

  const [selectedItemObj, setSelectedItemObj] = useState(
    typeof prefillItem === 'object' && prefillItem !== null ? prefillItem : null
  );

  const [form, setForm] = useState({
    startDate: '',
    endDate: '',
    message: '',
  });

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    if (prefillItem && typeof prefillItem === 'object') {
      setSelectedItemObj(prefillItem);
    }
  }, [prefillItem]);

  const set = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: '' }));
  };

  const days = (() => {
    if (!form.startDate || !form.endDate) return 0;
    const diff = new Date(form.endDate) - new Date(form.startDate);
    return Math.max(0, Math.ceil(diff / 86400000));
  })();

  const dailyRate = selectedItemObj?.pricePerDay || 0;
  const depositAmount = selectedItemObj?.deposit ?? 0;
  const minDays = selectedItemObj?.minDays || 1;
  const maxDays = selectedItemObj?.maxDays || 30;
  const estimatedCost = days * dailyRate;
  const totalPayable = estimatedCost + depositAmount + PLATFORM_FEE;

  const validate = () => {
    const e = {};
    if (!selectedItemObj) e.item = 'Please select an item to borrow';
    if (!form.startDate) e.startDate = 'Pick a start date';
    if (!form.endDate) e.endDate = 'Pick a return date';
    if (form.startDate && form.endDate && days <= 0) {
      e.endDate = 'Return date must be after start date';
    } else if (selectedItemObj && days > 0) {
      if (days < minDays) e.endDate = `Minimum rental duration is ${minDays} day(s)`;
      if (days > maxDays) e.endDate = `Maximum rental duration is ${maxDays} day(s)`;
    }
    return e;
  };

  const handleSubmit = async () => {
    const e = validate();
    if (Object.keys(e).length > 0) {
      setErrors(e);
      return;
    }
    setSubmitting(true);
    try {
      await createBorrowRequest({
        listingId: selectedItemObj._id || selectedItemObj.id,
        startDate: form.startDate,
        endDate: form.endDate,
        message: form.message.trim(),
      });
      setConfirmed(true);
    } catch (err) {
      addToast(err.message || 'Could not send borrow request', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const inputStyle = (field) => ({
    width: '100%',
    padding: '0.75rem 1rem',
    borderRadius: '10px',
    background: 'rgba(19,19,31,0.9)',
    border: `1px solid ${errors[field] ? 'rgba(244,63,94,0.5)' : 'rgba(139,92,246,0.2)'}`,
    color: '#f1f5f9',
    fontSize: '0.9rem',
    outline: 'none',
    fontFamily: 'Inter, sans-serif',
    boxSizing: 'border-box',
  });

  const labelStyle = {
    color: '#94a3b8',
    fontSize: '0.76rem',
    fontWeight: 600,
    display: 'block',
    marginBottom: '0.4rem',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  };

  if (!currentUser) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', paddingTop: '80px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
        <div style={{
          maxWidth: '440px', width: '100%', textAlign: 'center', padding: '2.5rem 2rem',
          background: 'var(--bg-card)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '22px',
        }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🔐</div>
          <h2 style={{ fontFamily: "'Space Grotesk', sans-serif", color: '#f1f5f9', marginBottom: '0.6rem' }}>
            Sign in to request this item
          </h2>
          <p style={{ color: '#94a3b8', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '1.75rem' }}>
            Sign in or create an account so the lender can accept your request and protect your deposit in escrow.
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
            <button
              onClick={() => onNavigate('login')}
              style={{
                padding: '0.85rem 1.75rem', borderRadius: '12px',
                background: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
                color: '#fff', fontWeight: 700, border: 'none', cursor: 'pointer',
              }}
            >Sign In / Register →</button>
            <button
              onClick={() => onNavigate('main')}
              style={{
                padding: '0.85rem 1.25rem', borderRadius: '12px',
                background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)',
                color: '#cbd5e1', fontWeight: 600, cursor: 'pointer',
              }}
            >Back</button>
          </div>
        </div>
      </div>
    );
  }

  if (confirmed) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', paddingTop: '72px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem 1rem' }}>
        <div style={{
          textAlign: 'center', padding: '2.5rem 2rem', maxWidth: '520px', width: '100%',
          background: 'var(--bg-card)', border: '1px solid rgba(139,92,246,0.22)', borderRadius: '24px',
          animation: 'modalIn 0.35s cubic-bezier(0.34, 1.56, 0.64, 1) forwards',
        }}>
          <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>📩</div>
          <h1 style={{
            fontFamily: "'Space Grotesk', sans-serif",
            fontSize: '1.85rem', fontWeight: 800, color: '#f1f5f9', marginBottom: '0.6rem',
          }}>Request Sent to Lender!</h1>
          <p style={{ color: '#94a3b8', fontSize: '0.92rem', lineHeight: 1.65, marginBottom: '1.5rem' }}>
            Your request for <strong style={{ color: '#c4b5fd' }}>"{selectedItemObj?.title}"</strong> ({days} day{days > 1 ? 's' : ''}) is pending approval. Once the lender accepts, pay from your Dashboard to lock escrow and begin the rental.
          </p>

          {/* Escrow flow steps */}
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.4rem',
            marginBottom: '1.5rem', textAlign: 'center', fontSize: '0.72rem',
          }}>
            {[
              { label: '1. Requested', done: true },
              { label: '2. Lender Accepts', done: false },
              { label: '3. Escrow Pay', done: false },
              { label: '4. Return & Refund', done: false },
            ].map((s) => (
              <div key={s.label} style={{
                padding: '0.5rem 0.35rem', borderRadius: '10px',
                background: s.done ? 'rgba(16,185,129,0.15)' : 'rgba(255,255,255,0.03)',
                border: `1px solid ${s.done ? 'rgba(16,185,129,0.4)' : 'rgba(255,255,255,0.08)'}`,
                color: s.done ? '#6ee7b7' : '#94a3b8',
                fontWeight: s.done ? 700 : 500,
              }}>{s.label}</div>
            ))}
          </div>

          <div style={{
            background: 'rgba(13,17,23,0.7)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '14px', padding: '1rem 1.2rem', textAlign: 'left', marginBottom: '1.5rem',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8', fontSize: '0.84rem', marginBottom: '0.35rem' }}>
              <span>Rental ({days} days × ₹{dailyRate.toLocaleString()}/day)</span>
              <span>₹{estimatedCost.toLocaleString()}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#22d3ee', fontSize: '0.84rem', marginBottom: '0.35rem' }}>
              <span>🔒 Refundable Escrow Deposit</span>
              <span>₹{depositAmount.toLocaleString()}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8', fontSize: '0.84rem', marginBottom: '0.55rem' }}>
              <span>🛡️ Shield Fee</span>
              <span>₹{PLATFORM_FEE}</span>
            </div>
            <div style={{
              borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '0.55rem',
              display: 'flex', justifyContent: 'space-between', color: '#10b981', fontWeight: 800, fontSize: '1.05rem',
            }}>
              <span>Payable After Approval</span>
              <span>₹{totalPayable.toLocaleString()}</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button
              onClick={() => onNavigate('dashboard')}
              style={{
                flex: 1, padding: '0.9rem', borderRadius: '12px',
                background: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
                border: 'none', color: '#fff', fontWeight: 700, fontSize: '0.92rem', cursor: 'pointer',
              }}
            >Track in Dashboard →</button>
            <button
              onClick={() => onNavigate('main')}
              style={{
                flex: 1, padding: '0.9rem', borderRadius: '12px',
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.1)',
                color: '#cbd5e1', fontWeight: 600, fontSize: '0.92rem', cursor: 'pointer',
              }}
            >Marketplace</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', paddingTop: '68px' }}>
      <div style={{ maxWidth: '580px', margin: '0 auto', padding: '2.5rem 1.5rem 5rem' }}>
        <button
          id="borrow-back-btn"
          onClick={() => onNavigate('main')}
          style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', marginBottom: '1.5rem', fontSize: '0.9rem' }}
        >← Back to Marketplace</button>

        <h1 style={{
          fontFamily: "'Space Grotesk', sans-serif",
          fontSize: '1.85rem', fontWeight: 700, color: '#f1f5f9', marginBottom: '0.35rem',
        }}>📥 Borrow by the Day</h1>
        <p style={{ color: '#64748b', fontSize: '0.9rem', marginBottom: '2rem' }}>
          Choose your rental dates. Pricing is calculated per day and protected by escrow.
        </p>

        {/* Item Picker or Selected Summary */}
        <div style={{ marginBottom: '1.35rem' }}>
          <label style={labelStyle}>Selected Item *</label>
          {selectedItemObj ? (
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem',
              padding: '1rem', borderRadius: '14px',
              background: 'rgba(28,34,54,0.8)', border: '1px solid rgba(139,92,246,0.3)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', minWidth: 0 }}>
                <div style={{
                  width: '48px', height: '48px', borderRadius: '12px', flexShrink: 0,
                  background: selectedItemObj.imageBg,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem',
                }}>
                  {selectedItemObj.imageEmoji}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ color: '#f1f5f9', fontWeight: 700, fontSize: '0.98rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {selectedItemObj.title}
                  </div>
                  <div style={{ color: '#94a3b8', fontSize: '0.78rem' }}>
                    ₹{dailyRate.toLocaleString()}/day · 🔒 ₹{depositAmount.toLocaleString()} deposit · {minDays}–{maxDays} days
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItemObj(null)}
                style={{
                  background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)',
                  color: '#cbd5e1', borderRadius: '8px', padding: '0.35rem 0.7rem',
                  fontSize: '0.75rem', cursor: 'pointer', flexShrink: 0,
                }}
              >Change</button>
            </div>
          ) : (
            <select
              id="borrow-item-select"
              value=""
              onChange={(e) => {
                const found = availableListings.find((l) => l.id === e.target.value);
                if (found) {
                  setSelectedItemObj(found);
                  setErrors((prev) => ({ ...prev, item: '' }));
                }
              }}
              style={{ ...inputStyle('item'), cursor: 'pointer' }}
            >
              <option value="" style={{ background: '#1c2236' }}>Select an available item...</option>
              {availableListings.map((l) => (
                <option key={l.id} value={l.id} style={{ background: '#1c2236' }}>
                  {l.imageEmoji} {l.title} — ₹{l.pricePerDay}/day (Deposit ₹{l.deposit})
                </option>
              ))}
            </select>
          )}
          {errors.item && <p style={{ color: '#f43f5e', fontSize: '0.78rem', marginTop: '0.3rem' }}>{errors.item}</p>}
        </div>

        {/* Dates */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
          <div>
            <label style={labelStyle}>From Date *</label>
            <input
              id="borrow-startDate"
              type="date"
              value={form.startDate}
              min={new Date().toISOString().split('T')[0]}
              onChange={(e) => set('startDate', e.target.value)}
              style={{ ...inputStyle('startDate'), colorScheme: 'dark' }}
            />
            {errors.startDate && <p style={{ color: '#f43f5e', fontSize: '0.74rem', marginTop: '0.25rem' }}>{errors.startDate}</p>}
          </div>
          <div>
            <label style={labelStyle}>Return Date *</label>
            <input
              id="borrow-endDate"
              type="date"
              value={form.endDate}
              min={form.startDate || new Date().toISOString().split('T')[0]}
              onChange={(e) => set('endDate', e.target.value)}
              style={{ ...inputStyle('endDate'), colorScheme: 'dark' }}
            />
            {errors.endDate && <p style={{ color: '#f43f5e', fontSize: '0.74rem', marginTop: '0.25rem' }}>{errors.endDate}</p>}
          </div>
        </div>

        {/* Live Cost & Escrow Breakdown */}
        {selectedItemObj && days > 0 && (
          <div style={{
            padding: '1.15rem', borderRadius: '14px', marginBottom: '1.25rem',
            background: 'rgba(139,92,246,0.08)',
            border: '1px solid rgba(139,92,246,0.22)',
            animation: 'fadeIn 0.25s ease',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#cbd5e1', fontSize: '0.86rem', marginBottom: '0.4rem' }}>
              <span>Rental ({days} day{days > 1 ? 's' : ''} × ₹{dailyRate.toLocaleString()}/day)</span>
              <span style={{ fontWeight: 700 }}>₹{estimatedCost.toLocaleString()}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#22d3ee', fontSize: '0.86rem', marginBottom: '0.4rem' }}>
              <span>🔒 Refundable Escrow Deposit</span>
              <span style={{ fontWeight: 700 }}>₹{depositAmount.toLocaleString()}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8', fontSize: '0.84rem', marginBottom: '0.6rem' }}>
              <span>🛡️ CirculateX Shield Fee</span>
              <span>₹{PLATFORM_FEE}</span>
            </div>
            <div style={{
              borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '0.6rem',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            }}>
              <span style={{ color: '#94a3b8', fontSize: '0.82rem' }}>Total Escrow Checkout (on approval)</span>
              <span style={{ color: '#10b981', fontWeight: 800, fontFamily: "'Space Grotesk', sans-serif", fontSize: '1.2rem' }}>
                ₹{totalPayable.toLocaleString()}
              </span>
            </div>
          </div>
        )}

        {/* Message */}
        <div style={{ marginBottom: '1.75rem' }}>
          <label style={labelStyle}>Message to Lender <span style={{ color: '#475569', textTransform: 'none', fontWeight: 400 }}>(optional)</span></label>
          <textarea
            id="borrow-message"
            value={form.message}
            onChange={(e) => set('message', e.target.value)}
            placeholder="Share pickup timing or what you need the item for..."
            rows={3}
            style={{ ...inputStyle('message'), resize: 'vertical' }}
          />
        </div>

        <button
          id="borrow-submit-btn"
          onClick={handleSubmit}
          disabled={submitting}
          style={{
            width: '100%', padding: '1rem', borderRadius: '12px',
            background: submitting ? 'rgba(30,30,50,0.9)' : 'linear-gradient(135deg, #8b5cf6, #6366f1)',
            color: '#fff', fontWeight: 700, fontSize: '1rem',
            border: 'none', cursor: submitting ? 'not-allowed' : 'pointer',
            boxShadow: submitting ? 'none' : '0 0 28px rgba(139,92,246,0.35)',
            fontFamily: 'Inter, sans-serif',
          }}
        >
          {submitting ? 'Sending request...' : '📩 Send Borrow Request'}
        </button>
      </div>
    </div>
  );
};

export default BorrowPage;
