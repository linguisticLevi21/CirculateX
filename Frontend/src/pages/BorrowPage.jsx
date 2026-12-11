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

  const [form, setForm] = useState({ startDate: '', endDate: '', message: '' });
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
    if (Object.keys(e).length > 0) { setErrors(e); return; }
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
    width: '100%', padding: '0.75rem 1rem', borderRadius: '12px',
    background: '#f8fafc', border: `1px solid ${errors[field] ? '#e11d48' : 'rgba(15,23,42,0.1)'}`,
    color: '#0f172a', fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box',
  });

  const labelStyle = {
    color: '#475569', fontSize: '0.76rem', fontWeight: 700,
    display: 'block', marginBottom: '0.4rem', textTransform: 'uppercase', letterSpacing: '0.04em',
  };

  if (!currentUser) {
    return (
      <div style={{ minHeight: '100vh', background: '#f6f8fc', paddingTop: '84px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
        <div className="fintech-card" style={{ maxWidth: '440px', width: '100%', textAlign: 'center', padding: '2.5rem 2rem' }}>
          <div style={{ fontSize: '3rem', marginBottom: '0.85rem' }}>🔐</div>
          <h2 style={{ color: '#0f172a', marginBottom: '0.5rem' }}>Sign in to request this item</h2>
          <p style={{ color: '#64748b', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '1.75rem' }}>
            Sign in or create an account so the lender can accept your request and lock your deposit in Escrow.
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
            <button onClick={() => onNavigate('login')} className="btn-primary-dark">Sign In / Register →</button>
            <button
              onClick={() => onNavigate('main')}
              style={{
                padding: '0.72rem 1.25rem', borderRadius: '12px',
                background: '#f1f5f9', border: 'none', color: '#475569', fontWeight: 600, cursor: 'pointer',
              }}
            >Back</button>
          </div>
        </div>
      </div>
    );
  }

  if (confirmed) {
    return (
      <div style={{ minHeight: '100vh', background: '#f6f8fc', paddingTop: '84px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem 1rem' }}>
        <div className="fintech-card" style={{ textAlign: 'center', padding: '2.5rem 2rem', maxWidth: '520px', width: '100%' }}>
          <div style={{ fontSize: '3.75rem', marginBottom: '0.85rem' }}>📩</div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.6rem' }}>
            Request Sent to Lender!
          </h1>
          <p style={{ color: '#475569', fontSize: '0.92rem', lineHeight: 1.65, marginBottom: '1.5rem' }}>
            Your request for <strong style={{ color: '#2563eb' }}>"{selectedItemObj?.title}"</strong> ({days} day{days > 1 ? 's' : ''}) is pending approval. Once accepted, pay from your Dashboard to lock escrow.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.4rem', marginBottom: '1.5rem', fontSize: '0.72rem' }}>
            {[
              { label: '1. Requested', done: true },
              { label: '2. Lender Accepts', done: false },
              { label: '3. Escrow Pay', done: false },
              { label: '4. Refund', done: false },
            ].map((s) => (
              <div key={s.label} style={{
                padding: '0.5rem 0.3rem', borderRadius: '10px',
                background: s.done ? '#ecfdf5' : '#f8fafc',
                border: `1px solid ${s.done ? 'rgba(5,150,105,0.3)' : 'rgba(15,23,42,0.08)'}`,
                color: s.done ? '#059669' : '#64748b',
                fontWeight: s.done ? 700 : 500,
              }}>{s.label}</div>
            ))}
          </div>

          <div style={{
            background: '#f8fafc', border: '1px solid rgba(15,23,42,0.08)',
            borderRadius: '14px', padding: '1rem 1.2rem', textAlign: 'left', marginBottom: '1.5rem',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569', fontSize: '0.84rem', marginBottom: '0.35rem' }}>
              <span>Rental ({days} days × ₹{dailyRate.toLocaleString()}/day)</span>
              <span style={{ fontWeight: 600 }}>₹{estimatedCost.toLocaleString()}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#2563eb', fontSize: '0.84rem', marginBottom: '0.35rem' }}>
              <span>🔒 Refundable Escrow Deposit</span>
              <span style={{ fontWeight: 600 }}>₹{depositAmount.toLocaleString()}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', fontSize: '0.84rem', marginBottom: '0.55rem' }}>
              <span>🛡️ Shield Fee</span>
              <span>₹{PLATFORM_FEE}</span>
            </div>
            <div style={{
              borderTop: '1px solid rgba(15,23,42,0.08)', paddingTop: '0.55rem',
              display: 'flex', justifyContent: 'space-between', color: '#0f172a', fontWeight: 800, fontSize: '1.05rem',
            }}>
              <span>Payable After Approval</span>
              <span>₹{totalPayable.toLocaleString()}</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button onClick={() => onNavigate('dashboard')} className="btn-primary-blue" style={{ flex: 1 }}>
              Track in Dashboard →
            </button>
            <button
              onClick={() => onNavigate('main')}
              style={{
                flex: 1, padding: '0.75rem', borderRadius: '12px',
                background: '#f1f5f9', border: 'none', color: '#334155', fontWeight: 600, cursor: 'pointer',
              }}
            >Marketplace</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f6f8fc', paddingTop: '84px', paddingBottom: '5rem' }}>
      <div style={{ maxWidth: '580px', margin: '0 auto', padding: '1.5rem' }}>
        <button
          id="borrow-back-btn"
          onClick={() => onNavigate('main')}
          style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', marginBottom: '1.25rem', fontSize: '0.88rem', fontWeight: 600 }}
        >← Back to Marketplace</button>

        <div className="fintech-card" style={{ padding: '2rem' }}>
          <h1 style={{ fontSize: '1.7rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.3rem' }}>
            📥 Borrow by the Day
          </h1>
          <p style={{ color: '#64748b', fontSize: '0.9rem', marginBottom: '1.75rem' }}>
            Pick your start and return dates. Pricing is calculated per day and secured by Escrow.
          </p>

          <div style={{ marginBottom: '1.25rem' }}>
            <label style={labelStyle}>Selected Item *</label>
            {selectedItemObj ? (
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem',
                padding: '0.95rem 1rem', borderRadius: '14px',
                background: '#eff6ff', border: '1px solid rgba(37,99,235,0.2)',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', minWidth: 0 }}>
                  <div style={{
                    width: '46px', height: '46px', borderRadius: '12px', flexShrink: 0,
                    background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.45rem',
                    boxShadow: '0 2px 8px rgba(15,23,42,0.06)',
                  }}>{selectedItemObj.imageEmoji}</div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ color: '#0f172a', fontWeight: 700, fontSize: '0.96rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {selectedItemObj.title}
                    </div>
                    <div style={{ color: '#475569', fontSize: '0.78rem' }}>
                      ₹{dailyRate.toLocaleString()}/day · 🔒 ₹{depositAmount.toLocaleString()} deposit · {minDays}–{maxDays} days
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedItemObj(null)}
                  style={{
                    background: '#ffffff', border: '1px solid rgba(15,23,42,0.1)',
                    color: '#334155', borderRadius: '8px', padding: '0.35rem 0.7rem',
                    fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', flexShrink: 0,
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
                <option value="">Select an available item...</option>
                {availableListings.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.imageEmoji} {l.title} — ₹{l.pricePerDay}/day (Deposit ₹{l.deposit})
                  </option>
                ))}
              </select>
            )}
            {errors.item && <p style={{ color: '#e11d48', fontSize: '0.76rem', marginTop: '0.3rem' }}>{errors.item}</p>}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
            <div>
              <label style={labelStyle}>From Date *</label>
              <input
                id="borrow-startDate" type="date"
                value={form.startDate}
                min={new Date().toISOString().split('T')[0]}
                onChange={(e) => set('startDate', e.target.value)}
                style={inputStyle('startDate')}
              />
              {errors.startDate && <p style={{ color: '#e11d48', fontSize: '0.74rem', marginTop: '0.25rem' }}>{errors.startDate}</p>}
            </div>
            <div>
              <label style={labelStyle}>Return Date *</label>
              <input
                id="borrow-endDate" type="date"
                value={form.endDate}
                min={form.startDate || new Date().toISOString().split('T')[0]}
                onChange={(e) => set('endDate', e.target.value)}
                style={inputStyle('endDate')}
              />
              {errors.endDate && <p style={{ color: '#e11d48', fontSize: '0.74rem', marginTop: '0.25rem' }}>{errors.endDate}</p>}
            </div>
          </div>

          {selectedItemObj && days > 0 && (
            <div style={{
              padding: '1.1rem', borderRadius: '14px', marginBottom: '1.2rem',
              background: '#f8fafc', border: '1px solid rgba(15,23,42,0.08)',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569', fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                <span>Rental ({days} day{days > 1 ? 's' : ''} × ₹{dailyRate.toLocaleString()}/day)</span>
                <span style={{ fontWeight: 700, color: '#0f172a' }}>₹{estimatedCost.toLocaleString()}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#2563eb', fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                <span>🔒 Refundable Escrow Deposit</span>
                <span style={{ fontWeight: 700 }}>₹{depositAmount.toLocaleString()}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', fontSize: '0.84rem', marginBottom: '0.55rem' }}>
                <span>🛡️ CirculateX Shield Fee</span>
                <span>₹{PLATFORM_FEE}</span>
              </div>
              <div style={{
                borderTop: '1px solid rgba(15,23,42,0.08)', paddingTop: '0.55rem',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              }}>
                <span style={{ color: '#64748b', fontSize: '0.82rem' }}>Total Checkout (after approval)</span>
                <span style={{ color: '#059669', fontWeight: 800, fontSize: '1.15rem' }}>
                  ₹{totalPayable.toLocaleString()}
                </span>
              </div>
            </div>
          )}

          <div style={{ marginBottom: '1.5rem' }}>
            <label style={labelStyle}>Message to Lender <span style={{ color: '#94a3b8', textTransform: 'none', fontWeight: 500 }}>(optional)</span></label>
            <textarea
              id="borrow-message"
              value={form.message}
              onChange={(e) => set('message', e.target.value)}
              placeholder="Share pickup time or what you need the item for..."
              rows={3}
              style={{ ...inputStyle('message'), resize: 'vertical' }}
            />
          </div>

          <button
            id="borrow-submit-btn"
            onClick={handleSubmit}
            disabled={submitting}
            className="btn-primary-dark"
            style={{ width: '100%', padding: '0.95rem', fontSize: '0.98rem' }}
          >
            {submitting ? 'Sending request...' : '📩 Send Borrow Request'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default BorrowPage;
