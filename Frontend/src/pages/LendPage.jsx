import React, { useState } from 'react';
import { useApp, CATEGORY_EMOJI } from '../context/AppContext';
import { uploadApi } from '../services/api';

const CATEGORIES = ['Electronics', 'Gaming', 'Cameras', 'Tools', 'Music', 'Books', 'Outdoor', 'Other'];
const CONDITIONS = ['Like New', 'Excellent', 'Good', 'Fair'];

const LendPage = ({ onNavigate }) => {
  const { currentUser, addListing, addToast } = useApp();
  const [form, setForm] = useState({
    title: '',
    category: '',
    condition: 'Good',
    description: '',
    pricePerDay: '',
    deposit: '',
    minDays: '1',
    maxDays: '30',
    location: currentUser?.location || '',
    images: [],
  });
  const [errors, setErrors] = useState({});
  const [uploadingImage, setUploadingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const set = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: '' }));
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const res = await uploadApi.uploadImage(file);
      const url = res.data?.url;
      if (url) {
        setForm((f) => ({ ...f, images: [url] }));
        addToast('Item photo uploaded!', 'success');
      }
    } catch (err) {
      addToast(err.message || 'Image upload failed', 'error');
    } finally {
      setUploadingImage(false);
    }
  };

  const validate = () => {
    const e = {};
    if (form.title.trim().length < 3) e.title = 'Item name must be at least 3 characters';
    if (!form.category) e.category = 'Please select a category';
    if (form.description.trim().length < 10) e.description = 'Description must be at least 10 characters';
    if (!form.pricePerDay || Number.isNaN(+form.pricePerDay) || +form.pricePerDay < 1) {
      e.pricePerDay = 'Enter a valid daily price (min ₹1)';
    }
    if (form.deposit === '' || Number.isNaN(+form.deposit) || +form.deposit < 0) {
      e.deposit = 'Enter a valid security deposit (₹0 or more)';
    }
    if (+form.minDays < 1) e.minDays = 'Min days must be at least 1';
    if (+form.maxDays < +form.minDays) e.maxDays = 'Max days must be ≥ min days';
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
      await addListing({
        title: form.title.trim(),
        category: form.category,
        condition: form.condition,
        description: form.description.trim(),
        pricePerDay: Number(form.pricePerDay),
        deposit: Number(form.deposit),
        minDays: Number(form.minDays) || 1,
        maxDays: Number(form.maxDays) || 30,
        location: form.location.trim() || undefined,
        images: form.images,
      });
      addToast(`"${form.title}" is now live on the marketplace!`, 'success');
      setSuccess(true);
    } catch (err) {
      addToast(err.message || 'Could not create listing', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const inputStyle = (field) => ({
    width: '100%',
    padding: '0.75rem 1rem',
    borderRadius: '10px',
    background: 'rgba(19,19,31,0.9)',
    border: `1px solid ${errors[field] ? 'rgba(244,63,94,0.5)' : 'rgba(16,185,129,0.2)'}`,
    color: '#f1f5f9',
    fontSize: '0.9rem',
    outline: 'none',
    fontFamily: 'Inter, sans-serif',
    transition: 'border-color 0.2s',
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
            Sign in to lend an item
          </h2>
          <p style={{ color: '#94a3b8', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '1.75rem' }}>
            Create a free account or sign in so borrowers can send requests and escrow payouts go to your account.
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

  if (success) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', paddingTop: '64px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{
          textAlign: 'center', padding: '3rem 2rem', maxWidth: '460px',
          animation: 'modalIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) forwards',
        }}>
          <div style={{ fontSize: '4.5rem', marginBottom: '1.25rem', animation: 'float 2s ease-in-out infinite' }}>🎉</div>
          <h1 style={{
            fontFamily: "'Space Grotesk', sans-serif",
            fontSize: '2rem', fontWeight: 800, color: '#f1f5f9', marginBottom: '0.75rem',
          }}>Item Listed!</h1>
          <p style={{ color: '#94a3b8', fontSize: '0.95rem', lineHeight: 1.7, marginBottom: '0.5rem' }}>
            <strong style={{ color: '#10b981' }}>"{form.title}"</strong> is now live on the marketplace.
          </p>
          <p style={{ color: '#64748b', fontSize: '0.85rem', marginBottom: '2rem' }}>
            Rate: ₹{Number(form.pricePerDay).toLocaleString()}/day · Refundable Deposit: ₹{Number(form.deposit).toLocaleString()}
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              onClick={() => onNavigate('main')}
              style={{
                padding: '0.85rem 1.75rem', borderRadius: '12px',
                background: 'linear-gradient(135deg, #10b981, #059669)',
                color: '#fff', fontWeight: 700, fontSize: '0.95rem',
                border: 'none', cursor: 'pointer',
                boxShadow: '0 0 28px rgba(16,185,129,0.35)',
              }}
            >View Marketplace →</button>
            <button
              onClick={() => {
                setSuccess(false);
                setForm({
                  title: '', category: '', condition: 'Good', description: '',
                  pricePerDay: '', deposit: '', minDays: '1', maxDays: '30',
                  location: currentUser?.location || '', images: [],
                });
              }}
              style={{
                padding: '0.85rem 1.75rem', borderRadius: '12px',
                background: 'rgba(19,19,31,0.9)',
                border: '1px solid rgba(139,92,246,0.25)',
                color: '#94a3b8', fontWeight: 600, fontSize: '0.95rem', cursor: 'pointer',
              }}
            >List Another</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', paddingTop: '68px' }}>
      <div style={{ maxWidth: '600px', margin: '0 auto', padding: '2.5rem 1.5rem 5rem' }}>
        <button
          id="lend-back-btn"
          onClick={() => onNavigate('main')}
          style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', marginBottom: '1.5rem', fontSize: '0.9rem' }}
        >← Back to Marketplace</button>

        <h1 style={{
          fontFamily: "'Space Grotesk', sans-serif",
          fontSize: '1.85rem', fontWeight: 700, color: '#f1f5f9', marginBottom: '0.35rem',
        }}>📤 Lend an Item</h1>
        <p style={{ color: '#64748b', fontSize: '0.9rem', marginBottom: '2rem' }}>
          Set your daily price and refundable security deposit. Borrowers pay per day through escrow.
        </p>

        {/* Item Name */}
        <div style={{ marginBottom: '1.2rem' }}>
          <label style={labelStyle}>Item Name *</label>
          <input
            id="lend-title"
            value={form.title}
            onChange={(e) => set('title', e.target.value)}
            placeholder="e.g. Sony A7 Camera, PlayStation 5, Bosch Drill Kit..."
            style={inputStyle('title')}
          />
          {errors.title && <p style={{ color: '#f43f5e', fontSize: '0.78rem', marginTop: '0.3rem' }}>{errors.title}</p>}
        </div>

        {/* Category + Condition */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.2rem' }}>
          <div>
            <label style={labelStyle}>Category *</label>
            <select
              id="lend-category"
              value={form.category}
              onChange={(e) => set('category', e.target.value)}
              style={{ ...inputStyle('category'), color: form.category ? '#f1f5f9' : '#64748b', cursor: 'pointer' }}
            >
              <option value="" style={{ background: '#1c2236' }}>Select category</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c} style={{ background: '#1c2236', color: '#f1f5f9' }}>
                  {CATEGORY_EMOJI[c]} {c}
                </option>
              ))}
            </select>
            {errors.category && <p style={{ color: '#f43f5e', fontSize: '0.75rem', marginTop: '0.3rem' }}>{errors.category}</p>}
          </div>

          <div>
            <label style={labelStyle}>Condition</label>
            <select
              id="lend-condition"
              value={form.condition}
              onChange={(e) => set('condition', e.target.value)}
              style={{ ...inputStyle('condition'), cursor: 'pointer' }}
            >
              {CONDITIONS.map((c) => (
                <option key={c} value={c} style={{ background: '#1c2236', color: '#f1f5f9' }}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Description */}
        <div style={{ marginBottom: '1.2rem' }}>
          <label style={labelStyle}>Description *</label>
          <textarea
            id="lend-description"
            value={form.description}
            onChange={(e) => set('description', e.target.value)}
            placeholder="Describe condition, included accessories, and pickup instructions..."
            rows={3}
            style={{ ...inputStyle('description'), resize: 'vertical' }}
          />
          {errors.description && <p style={{ color: '#f43f5e', fontSize: '0.78rem', marginTop: '0.3rem' }}>{errors.description}</p>}
        </div>

        {/* Daily Price + Deposit */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.2rem' }}>
          <div>
            <label style={labelStyle}>Price / Day (₹) *</label>
            <input
              id="lend-pricePerDay"
              type="number"
              min="1"
              value={form.pricePerDay}
              onChange={(e) => set('pricePerDay', e.target.value)}
              placeholder="e.g. 250"
              style={inputStyle('pricePerDay')}
            />
            {errors.pricePerDay && <p style={{ color: '#f43f5e', fontSize: '0.75rem', marginTop: '0.3rem' }}>{errors.pricePerDay}</p>}
          </div>

          <div>
            <label style={labelStyle}>Security Deposit (₹) *</label>
            <input
              id="lend-deposit"
              type="number"
              min="0"
              value={form.deposit}
              onChange={(e) => set('deposit', e.target.value)}
              placeholder="e.g. 3000"
              style={inputStyle('deposit')}
            />
            {errors.deposit && <p style={{ color: '#f43f5e', fontSize: '0.75rem', marginTop: '0.3rem' }}>{errors.deposit}</p>}
          </div>
        </div>

        {/* Min / Max Days + Location */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1.6fr', gap: '0.85rem', marginBottom: '1.25rem' }}>
          <div>
            <label style={labelStyle}>Min Days</label>
            <input
              type="number"
              min="1"
              value={form.minDays}
              onChange={(e) => set('minDays', e.target.value)}
              style={inputStyle('minDays')}
            />
            {errors.minDays && <p style={{ color: '#f43f5e', fontSize: '0.72rem', marginTop: '0.25rem' }}>{errors.minDays}</p>}
          </div>
          <div>
            <label style={labelStyle}>Max Days</label>
            <input
              type="number"
              min="1"
              value={form.maxDays}
              onChange={(e) => set('maxDays', e.target.value)}
              style={inputStyle('maxDays')}
            />
            {errors.maxDays && <p style={{ color: '#f43f5e', fontSize: '0.72rem', marginTop: '0.25rem' }}>{errors.maxDays}</p>}
          </div>
          <div>
            <label style={labelStyle}>Pickup Location</label>
            <input
              type="text"
              value={form.location}
              onChange={(e) => set('location', e.target.value)}
              placeholder="e.g. Koramangala, BLR"
              style={inputStyle('location')}
            />
          </div>
        </div>

        {/* Optional Photo Upload */}
        <div style={{ marginBottom: '1.5rem' }}>
          <label style={labelStyle}>Item Photo <span style={{ color: '#475569', textTransform: 'none', fontWeight: 400 }}>(optional)</span></label>
          <div style={{
            display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap',
            padding: '0.85rem 1rem', borderRadius: '12px',
            background: 'rgba(19,19,31,0.75)', border: '1px dashed rgba(255,255,255,0.14)',
          }}>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleImageUpload}
              disabled={uploadingImage}
              style={{ color: '#94a3b8', fontSize: '0.82rem', maxWidth: '240px' }}
            />
            {uploadingImage && <span style={{ color: '#a78bfa', fontSize: '0.8rem' }}>Uploading...</span>}
            {form.images[0] && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <img src={form.images[0]} alt="Preview" style={{ width: '44px', height: '44px', borderRadius: '8px', objectFit: 'cover' }} />
                <button
                  type="button"
                  onClick={() => set('images', [])}
                  style={{ background: 'none', border: 'none', color: '#f87171', fontSize: '0.78rem', cursor: 'pointer' }}
                >Remove</button>
              </div>
            )}
          </div>
        </div>

        {/* Earnings Preview */}
        {form.pricePerDay && form.deposit !== '' && !Number.isNaN(+form.pricePerDay) && !Number.isNaN(+form.deposit) && (
          <div style={{
            padding: '1rem 1.2rem', borderRadius: '14px', marginBottom: '1.5rem',
            background: 'rgba(16,185,129,0.08)',
            border: '1px solid rgba(16,185,129,0.22)',
            display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem',
            animation: 'fadeIn 0.3s ease',
          }}>
            <div>
              <div style={{ color: '#64748b', fontSize: '0.72rem', fontWeight: 600, textTransform: 'uppercase' }}>3-Day Rental</div>
              <div style={{ color: '#10b981', fontWeight: 800, fontFamily: "'Space Grotesk', sans-serif", fontSize: '1.1rem' }}>
                ₹{(+form.pricePerDay * 3).toLocaleString()}
              </div>
            </div>
            <div>
              <div style={{ color: '#64748b', fontSize: '0.72rem', fontWeight: 600, textTransform: 'uppercase' }}>7-Day Rental</div>
              <div style={{ color: '#10b981', fontWeight: 800, fontFamily: "'Space Grotesk', sans-serif", fontSize: '1.1rem' }}>
                ₹{(+form.pricePerDay * 7).toLocaleString()}
              </div>
            </div>
            <div>
              <div style={{ color: '#64748b', fontSize: '0.72rem', fontWeight: 600, textTransform: 'uppercase' }}>Escrow Deposit Held</div>
              <div style={{ color: '#a78bfa', fontWeight: 800, fontFamily: "'Space Grotesk', sans-serif", fontSize: '1.1rem' }}>
                ₹{(+form.deposit).toLocaleString()}
              </div>
            </div>
          </div>
        )}

        <button
          id="lend-submit-btn"
          onClick={handleSubmit}
          disabled={submitting || uploadingImage}
          style={{
            width: '100%', padding: '1rem', borderRadius: '12px',
            background: submitting ? 'rgba(30,30,50,0.9)' : 'linear-gradient(135deg, #10b981, #059669)',
            color: '#fff', fontWeight: 700, fontSize: '1rem',
            border: 'none', cursor: submitting ? 'not-allowed' : 'pointer',
            boxShadow: submitting ? 'none' : '0 0 28px rgba(16,185,129,0.35)',
            fontFamily: 'Inter, sans-serif',
          }}
        >
          {submitting ? 'Posting listing...' : '🚀 Publish Listing'}
        </button>
      </div>
    </div>
  );
};

export default LendPage;
