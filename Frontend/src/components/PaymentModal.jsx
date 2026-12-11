import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

const PaymentModal = ({ request, isOpen, onClose, onSuccess }) => {
  const { processPayment } = useApp();
  const [method, setMethod] = useState('UPI'); // 'UPI' | 'CARD' | 'NETBANKING' | 'WALLET'
  const [upiId, setUpiId] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardName, setCardName] = useState('');
  const [bank, setBank] = useState('HDFC Bank');
  const [step, setStep] = useState('PAYMENT'); // 'PAYMENT' | 'PROCESSING' | 'OTP' | 'RECEIPT'
  const [otp, setOtp] = useState('');
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState('');

  if (!isOpen || !request) return null;

  const itemTitle = request.listingId?.title || request.itemTitle || 'Rental Item';
  const totalDays = request.totalDays || 1;
  const rentalCost = request.totalCost ?? (totalDays * (request.listingId?.pricePerDay || 0));
  const depositAmount = request.depositAmount ?? request.listingId?.deposit ?? 0;
  const platformFee = request.platformFee ?? 49;
  const totalAmount = rentalCost + depositAmount + platformFee;

  const handleStartPayment = (e) => {
    e.preventDefault();
    setError('');

    if (method === 'UPI' && (!upiId.trim() || !upiId.includes('@'))) {
      setError('Please enter a valid UPI ID (e.g. yourname@okhdfcbank)');
      return;
    }
    if (method === 'CARD') {
      const cleanCard = cardNumber.replace(/\D/g, '');
      if (cleanCard.length < 15) {
        setError('Please enter a valid 16-digit card number');
        return;
      }
      if (!cardExpiry || !cardCvv) {
        setError('Please enter card expiry and CVV');
        return;
      }
    }

    setStep('PROCESSING');
    setTimeout(() => {
      if (method === 'CARD' || method === 'NETBANKING') {
        setStep('OTP');
      } else {
        executeCheckout();
      }
    }, 1200);
  };

  const executeCheckout = async () => {
    try {
      const res = await processPayment({
        requestId: request._id || request.id,
        method,
        upiId: upiId || 'circulatex.user@upi',
        cardNumber,
        bankName: bank,
      });

      if (res && res.success) {
        setReceipt(res.data?.receipt || {
          paymentId: `PAY_CX_${Date.now()}`,
          date: new Date(),
          itemTitle,
          rentalCost,
          depositAmount,
          platformFee,
          totalAmount,
          method,
        });
        setStep('RECEIPT');
      } else {
        setError(res?.message || 'Payment processing failed. Please try again.');
        setStep('PAYMENT');
      }
    } catch (err) {
      setError(err.message || 'Payment failed');
      setStep('PAYMENT');
    }
  };

  const handleVerifyOtp = (e) => {
    e.preventDefault();
    if (otp !== '123456' && otp.length < 4) {
      setError('Invalid OTP code. For demo, use 123456');
      return;
    }
    setStep('PROCESSING');
    setTimeout(() => {
      executeCheckout();
    }, 1000);
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        background: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(10px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '1rem',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: '#13131f',
          border: '1px solid rgba(139, 92, 246, 0.3)',
          borderRadius: '24px',
          maxWidth: '540px',
          width: '100%',
          overflow: 'hidden',
          boxShadow: '0 25px 80px rgba(0, 0, 0, 0.8), 0 0 40px rgba(139, 92, 246, 0.2)',
          animation: 'modalIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) forwards',
        }}
      >
        {/* Header */}
        <div style={{
          padding: '1.25rem 1.5rem',
          borderBottom: '1px solid rgba(139, 92, 246, 0.15)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          background: 'linear-gradient(135deg, rgba(139,92,246,0.1), rgba(6,182,212,0.05))',
        }}>
          <div>
            <div style={{ color: '#a78bfa', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              CirculateX Escrow Vault
            </div>
            <h3 style={{ color: '#f1f5f9', margin: 0, fontSize: '1.2rem', fontFamily: "'Space Grotesk', sans-serif" }}>
              Secure Payment & Deposit Checkout
            </h3>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.05)', border: 'none', color: '#94a3b8',
              width: '32px', height: '32px', borderRadius: '50%', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem',
            }}
          >✕</button>
        </div>

        {/* Content Area */}
        <div style={{ padding: '1.5rem', maxHeight: '78vh', overflowY: 'auto' }}>
          {error && (
            <div style={{
              background: 'rgba(244,63,94,0.15)', border: '1px solid rgba(244,63,94,0.3)',
              color: '#f43f5e', padding: '0.75rem 1rem', borderRadius: '10px',
              fontSize: '0.85rem', marginBottom: '1.25rem',
            }}>
              ⚠️ {error}
            </div>
          )}

          {/* ── STEP 1: PAYMENT METHOD SELECTION & INPUT ────────────────────────── */}
          {step === 'PAYMENT' && (
            <div>
              {/* Order Summary Box */}
              <div style={{
                background: 'rgba(19, 19, 31, 0.8)',
                border: '1px solid rgba(139, 92, 246, 0.15)',
                borderRadius: '16px', padding: '1.2rem', marginBottom: '1.5rem',
              }}>
                <div style={{ color: '#f1f5f9', fontWeight: 700, fontSize: '1rem', marginBottom: '0.6rem' }}>
                  {itemTitle}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8', fontSize: '0.85rem', marginBottom: '0.4rem' }}>
                  <span>Rental Fee ({totalDays} day{totalDays > 1 ? 's' : ''})</span>
                  <span>₹{rentalCost.toLocaleString()}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#06b6d4', fontSize: '0.85rem', marginBottom: '0.4rem' }}>
                  <span>🔒 Refundable Security Deposit</span>
                  <span>₹{depositAmount.toLocaleString()}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8', fontSize: '0.85rem', marginBottom: '0.75rem' }}>
                  <span>🛡️ CirculateX Shield Protection</span>
                  <span>₹{platformFee}</span>
                </div>
                <div style={{
                  borderTop: '1px solid rgba(255,255,255,0.08)',
                  paddingTop: '0.75rem', display: 'flex', justifyContent: 'space-between',
                  color: '#10b981', fontWeight: 800, fontSize: '1.15rem', fontFamily: "'Space Grotesk', sans-serif",
                }}>
                  <span>Total Payable:</span>
                  <span>₹{totalAmount.toLocaleString()}</span>
                </div>
                <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '0.4rem' }}>
                  * Security deposit (₹{depositAmount.toLocaleString()}) is held in Escrow and automatically refunded when item is returned safely.
                </div>
              </div>

              {/* Payment Methods Tabs */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem', marginBottom: '1.25rem' }}>
                {[
                  { id: 'UPI', icon: '📱', label: 'UPI' },
                  { id: 'CARD', icon: '💳', label: 'Cards' },
                  { id: 'NETBANKING', icon: '🏦', label: 'NetBank' },
                  { id: 'WALLET', icon: '⚡', label: 'Wallet' },
                ].map(m => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => { setMethod(m.id); setError(''); }}
                    style={{
                      padding: '0.65rem 0.25rem',
                      borderRadius: '12px',
                      border: method === m.id ? '1.5px solid #8b5cf6' : '1px solid rgba(255,255,255,0.08)',
                      background: method === m.id ? 'rgba(139,92,246,0.18)' : 'rgba(255,255,255,0.03)',
                      color: method === m.id ? '#c084fc' : '#94a3b8',
                      fontWeight: 600, fontSize: '0.8rem',
                      cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px',
                      transition: 'all 0.2s',
                    }}
                  >
                    <span style={{ fontSize: '1.2rem' }}>{m.icon}</span>
                    <span>{m.label}</span>
                  </button>
                ))}
              </div>

              <form onSubmit={handleStartPayment}>
                {/* Method Specific Form */}
                {method === 'UPI' && (
                  <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                      Enter UPI ID / VPA
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. mobile@paytm or name@okhdfcbank"
                      value={upiId}
                      onChange={e => setUpiId(e.target.value)}
                      style={inputStyle}
                    />
                    <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.6rem', flexWrap: 'wrap' }}>
                      {['@okhdfcbank', '@okaxis', '@paytm', '@ybl'].map(vpa => (
                        <button
                          key={vpa}
                          type="button"
                          onClick={() => setUpiId(prev => prev.split('@')[0] + vpa)}
                          style={{
                            background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)',
                            color: '#a78bfa', borderRadius: '6px', padding: '0.2rem 0.5rem', fontSize: '0.72rem', cursor: 'pointer',
                          }}
                        >
                          {vpa}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {method === 'CARD' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', marginBottom: '1.5rem' }}>
                    <div>
                      <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem' }}>Card Number</label>
                      <input
                        type="text"
                        placeholder="4532 •••• •••• 8921"
                        maxLength={19}
                        value={cardNumber}
                        onChange={e => {
                          const v = e.target.value.replace(/\D/g, '').replace(/(.{4})/g, '$1 ').trim();
                          setCardNumber(v);
                        }}
                        style={inputStyle}
                      />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                      <div>
                        <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem' }}>Expiry (MM/YY)</label>
                        <input
                          type="text"
                          placeholder="12/28"
                          maxLength={5}
                          value={cardExpiry}
                          onChange={e => setCardExpiry(e.target.value)}
                          style={inputStyle}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem' }}>CVV</label>
                        <input
                          type="password"
                          placeholder="•••"
                          maxLength={4}
                          value={cardCvv}
                          onChange={e => setCardCvv(e.target.value)}
                          style={inputStyle}
                        />
                      </div>
                    </div>
                    <div>
                      <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem' }}>Cardholder Name</label>
                      <input
                        type="text"
                        placeholder="Name on Card"
                        value={cardName}
                        onChange={e => setCardName(e.target.value)}
                        style={inputStyle}
                      />
                    </div>
                  </div>
                )}

                {method === 'NETBANKING' && (
                  <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.4rem' }}>Select Bank</label>
                    <select
                      value={bank}
                      onChange={e => setBank(e.target.value)}
                      style={{ ...inputStyle, cursor: 'pointer' }}
                    >
                      <option value="HDFC Bank" style={{ background: '#13131f' }}>HDFC Bank</option>
                      <option value="State Bank of India (SBI)" style={{ background: '#13131f' }}>State Bank of India (SBI)</option>
                      <option value="ICICI Bank" style={{ background: '#13131f' }}>ICICI Bank</option>
                      <option value="Axis Bank" style={{ background: '#13131f' }}>Axis Bank</option>
                      <option value="Kotak Mahindra" style={{ background: '#13131f' }}>Kotak Mahindra</option>
                    </select>
                  </div>
                )}

                {method === 'WALLET' && (
                  <div style={{
                    padding: '1.25rem', borderRadius: '12px', background: 'rgba(16,185,129,0.06)',
                    border: '1px solid rgba(16,185,129,0.2)', marginBottom: '1.5rem', textAlign: 'center',
                  }}>
                    <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>⚡</div>
                    <div style={{ color: '#f1f5f9', fontWeight: 700, fontSize: '0.95rem' }}>CirculateX 1-Click Vault Pay</div>
                    <div style={{ color: '#94a3b8', fontSize: '0.8rem', marginTop: '0.2rem' }}>
                      Deposit will be reserved and locked automatically from your verified account.
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  style={{
                    width: '100%', padding: '0.95rem',
                    borderRadius: '12px',
                    background: 'linear-gradient(135deg, #8b5cf6, #06b6d4)',
                    border: 'none', color: '#fff', fontWeight: 700, fontSize: '1rem',
                    cursor: 'pointer', boxShadow: '0 4px 20px rgba(139,92,246,0.4)',
                    fontFamily: 'Inter, sans-serif',
                  }}
                >
                  Pay ₹{totalAmount.toLocaleString()} & Lock Escrow
                </button>
              </form>
            </div>
          )}

          {/* ── STEP 2: PROCESSING ANIMATION ────────────────────────────────────── */}
          {step === 'PROCESSING' && (
            <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
              <div style={{ fontSize: '3.5rem', marginBottom: '1.5rem', animation: 'spin 2s linear infinite' }}>⚙️</div>
              <h3 style={{ color: '#f1f5f9', margin: '0 0 0.5rem', fontFamily: "'Space Grotesk', sans-serif" }}>
                Contacting Bank Gateway...
              </h3>
              <p style={{ color: '#94a3b8', fontSize: '0.85rem' }}>
                Securing ₹{depositAmount.toLocaleString()} in CirculateX Escrow Vault. Please do not refresh.
              </p>
            </div>
          )}

          {/* ── STEP 3: 3D SECURE OTP SIMULATION ─────────────────────────────────── */}
          {step === 'OTP' && (
            <div style={{ textAlign: 'center', padding: '1rem 0' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>🛡️</div>
              <h3 style={{ color: '#f1f5f9', margin: '0 0 0.5rem' }}>Bank 3D-Secure Verification</h3>
              <p style={{ color: '#94a3b8', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
                We sent a 6-digit authentication code to your registered mobile number. For demo, enter <strong>123456</strong>.
              </p>

              <form onSubmit={handleVerifyOtp}>
                <input
                  type="text"
                  placeholder="123456"
                  maxLength={6}
                  value={otp}
                  onChange={e => setOtp(e.target.value)}
                  required
                  style={{
                    ...inputStyle,
                    width: '200px', margin: '0 auto 1.5rem', textAlign: 'center',
                    fontSize: '1.5rem', letterSpacing: '6px', fontWeight: 700,
                  }}
                />
                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
                  <button
                    type="button"
                    onClick={() => setStep('PAYMENT')}
                    style={{
                      padding: '0.75rem 1.5rem', borderRadius: '10px',
                      background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)',
                      color: '#94a3b8', cursor: 'pointer',
                    }}
                  >Cancel</button>
                  <button
                    type="submit"
                    style={{
                      padding: '0.75rem 1.75rem', borderRadius: '10px',
                      background: 'linear-gradient(135deg, #10b981, #059669)',
                      border: 'none', color: '#fff', fontWeight: 700, cursor: 'pointer',
                    }}
                  >Confirm & Authorize</button>
                </div>
              </form>
            </div>
          )}

          {/* ── STEP 4: DIGITAL RECEIPT & CONFIRMATION ──────────────────────────── */}
          {step === 'RECEIPT' && receipt && (
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '3.5rem', marginBottom: '1rem', animation: 'float 2s ease-in-out infinite' }}>🎉</div>
              <h2 style={{ color: '#10b981', margin: '0 0 0.5rem', fontFamily: "'Space Grotesk', sans-serif" }}>
                Payment & Escrow Secured!
              </h2>
              <p style={{ color: '#94a3b8', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
                Your rental is now active. Security deposit is safely held in Escrow Vault.
              </p>

              {/* Receipt Card */}
              <div style={{
                background: '#0d0d16',
                border: '1px solid rgba(16,185,129,0.3)',
                borderRadius: '16px', padding: '1.25rem', textAlign: 'left', marginBottom: '1.5rem',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '0.6rem', marginBottom: '0.75rem' }}>
                  <span style={{ color: '#64748b', fontSize: '0.75rem' }}>TRANSACTION ID</span>
                  <span style={{ color: '#22d3ee', fontSize: '0.78rem', fontWeight: 700, fontFamily: 'monospace' }}>{receipt.paymentId}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem', fontSize: '0.85rem', color: '#cbd5e1' }}>
                  <span>Item:</span>
                  <span style={{ fontWeight: 600 }}>{receipt.itemTitle}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem', fontSize: '0.85rem', color: '#cbd5e1' }}>
                  <span>Rental Charge:</span>
                  <span>₹{rentalCost.toLocaleString()}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem', fontSize: '0.85rem', color: '#06b6d4' }}>
                  <span>Escrow Deposit (Held):</span>
                  <span>🔒 ₹{depositAmount.toLocaleString()}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem', fontSize: '0.85rem', color: '#cbd5e1' }}>
                  <span>Shield Fee:</span>
                  <span>₹{platformFee}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px dashed rgba(255,255,255,0.12)', paddingTop: '0.6rem', marginTop: '0.6rem', fontSize: '1.05rem', fontWeight: 800, color: '#10b981' }}>
                  <span>Total Paid:</span>
                  <span>₹{totalAmount.toLocaleString()}</span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
                <button
                  onClick={() => window.print()}
                  style={{
                    padding: '0.75rem 1.25rem', borderRadius: '10px',
                    background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.15)',
                    color: '#cbd5e1', cursor: 'pointer', fontSize: '0.85rem',
                  }}
                >
                  🖨️ Print Receipt
                </button>
                <button
                  onClick={() => {
                    if (onSuccess) onSuccess(receipt);
                    else onClose();
                  }}
                  style={{
                    padding: '0.75rem 1.75rem', borderRadius: '10px',
                    background: 'linear-gradient(135deg, #8b5cf6, #06b6d4)',
                    border: 'none', color: '#fff', fontWeight: 700, cursor: 'pointer', fontSize: '0.85rem',
                  }}
                >
                  Done · View Escrow Ledger
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const inputStyle = {
  width: '100%',
  padding: '0.8rem 1rem',
  background: 'rgba(255, 255, 255, 0.04)',
  border: '1px solid rgba(139, 92, 246, 0.25)',
  borderRadius: '10px',
  color: '#fff',
  fontSize: '0.9rem',
  fontFamily: 'Inter, sans-serif',
  outline: 'none',
  boxSizing: 'border-box',
};

export default PaymentModal;
