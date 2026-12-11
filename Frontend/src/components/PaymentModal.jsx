import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

const PaymentModal = ({ request, isOpen, onClose, onSuccess }) => {
  const { processPayment } = useApp();
  const [method, setMethod] = useState('UPI');
  const [upiId, setUpiId] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardName, setCardName] = useState('');
  const [bank, setBank] = useState('HDFC Bank');
  const [step, setStep] = useState('PAYMENT');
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
    }, 900);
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
      setError('Invalid OTP code. For demo, enter 123456');
      return;
    }
    setStep('PROCESSING');
    setTimeout(() => executeCheckout(), 800);
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        background: 'rgba(15, 23, 42, 0.5)',
        backdropFilter: 'blur(8px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#ffffff',
          border: '1px solid rgba(15, 23, 42, 0.08)',
          borderRadius: '24px',
          maxWidth: '520px',
          width: '100%',
          overflow: 'hidden',
          boxShadow: '0 25px 75px rgba(15, 23, 42, 0.25)',
          animation: 'modalIn 0.25s cubic-bezier(0.22, 1, 0.36, 1) forwards',
        }}
      >
        {/* Header */}
        <div style={{
          padding: '1.2rem 1.5rem',
          borderBottom: '1px solid rgba(15, 23, 42, 0.07)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          background: '#f8fafc',
        }}>
          <div>
            <div style={{ color: '#2563eb', fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              CirculateX Escrow Vault
            </div>
            <h3 style={{ color: '#0f172a', margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>
              Secure Deposit & Rental Checkout
            </h3>
          </div>
          <button
            onClick={onClose}
            style={{
              background: '#ffffff', border: '1px solid rgba(15,23,42,0.1)', color: '#475569',
              width: '32px', height: '32px', borderRadius: '50%', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.95rem',
            }}
          >✕</button>
        </div>

        <div style={{ padding: '1.5rem', maxHeight: '78vh', overflowY: 'auto' }}>
          {error && (
            <div style={{
              background: '#fff1f2', border: '1px solid #fecdd3', color: '#be123c',
              padding: '0.75rem 1rem', borderRadius: '10px', fontSize: '0.85rem', marginBottom: '1.15rem',
            }}>⚠️ {error}</div>
          )}

          {step === 'PAYMENT' && (
            <div>
              <div style={{
                background: '#f8fafc', border: '1px solid rgba(15, 23, 42, 0.08)',
                borderRadius: '16px', padding: '1.15rem', marginBottom: '1.35rem',
              }}>
                <div style={{ color: '#0f172a', fontWeight: 700, fontSize: '0.98rem', marginBottom: '0.6rem' }}>
                  {itemTitle}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569', fontSize: '0.84rem', marginBottom: '0.35rem' }}>
                  <span>Rental ({totalDays} day{totalDays > 1 ? 's' : ''})</span>
                  <span style={{ fontWeight: 600 }}>₹{rentalCost.toLocaleString()}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#2563eb', fontSize: '0.84rem', marginBottom: '0.35rem' }}>
                  <span>🔒 Refundable Security Deposit</span>
                  <span style={{ fontWeight: 600 }}>₹{depositAmount.toLocaleString()}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', fontSize: '0.84rem', marginBottom: '0.7rem' }}>
                  <span>🛡️ Shield Protection</span>
                  <span>₹{platformFee}</span>
                </div>
                <div style={{
                  borderTop: '1px solid rgba(15,23,42,0.08)', paddingTop: '0.7rem',
                  display: 'flex', justifyContent: 'space-between', color: '#0f172a', fontWeight: 800, fontSize: '1.12rem',
                }}>
                  <span>Total Payable</span>
                  <span>₹{totalAmount.toLocaleString()}</span>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem', marginBottom: '1.25rem' }}>
                {[
                  { id: 'UPI', icon: '📱', label: 'UPI' },
                  { id: 'CARD', icon: '💳', label: 'Cards' },
                  { id: 'NETBANKING', icon: '🏦', label: 'NetBank' },
                  { id: 'WALLET', icon: '⚡', label: 'Wallet' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => { setMethod(m.id); setError(''); }}
                    style={{
                      padding: '0.65rem 0.25rem', borderRadius: '12px', cursor: 'pointer',
                      border: method === m.id ? '1.5px solid #2563eb' : '1px solid rgba(15,23,42,0.1)',
                      background: method === m.id ? '#eff6ff' : '#ffffff',
                      color: method === m.id ? '#1d4ed8' : '#64748b',
                      fontWeight: 600, fontSize: '0.8rem',
                      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px',
                    }}
                  >
                    <span style={{ fontSize: '1.15rem' }}>{m.icon}</span>
                    <span>{m.label}</span>
                  </button>
                ))}
              </div>

              <form onSubmit={handleStartPayment}>
                {method === 'UPI' && (
                  <div style={{ marginBottom: '1.35rem' }}>
                    <label style={labelStyle}>Enter UPI ID / VPA</label>
                    <input
                      type="text"
                      placeholder="e.g. mobile@paytm or name@okhdfcbank"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      style={inputStyle}
                    />
                    <div style={{ display: 'flex', gap: '0.45rem', marginTop: '0.55rem', flexWrap: 'wrap' }}>
                      {['@okhdfcbank', '@okaxis', '@paytm', '@ybl'].map((vpa) => (
                        <button
                          key={vpa} type="button"
                          onClick={() => setUpiId((prev) => (prev.split('@')[0] || 'user') + vpa)}
                          style={{
                            background: '#f1f5f9', border: 'none', color: '#2563eb',
                            borderRadius: '6px', padding: '0.24rem 0.55rem', fontSize: '0.72rem', fontWeight: 600, cursor: 'pointer',
                          }}
                        >{vpa}</button>
                      ))}
                    </div>
                  </div>
                )}

                {method === 'CARD' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', marginBottom: '1.35rem' }}>
                    <div>
                      <label style={labelStyle}>Card Number</label>
                      <input
                        type="text" placeholder="4532 •••• •••• 8921" maxLength={19}
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value.replace(/\D/g, '').replace(/(.{4})/g, '$1 ').trim())}
                        style={inputStyle}
                      />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                      <div>
                        <label style={labelStyle}>Expiry (MM/YY)</label>
                        <input type="text" placeholder="12/28" maxLength={5} value={cardExpiry} onChange={(e) => setCardExpiry(e.target.value)} style={inputStyle} />
                      </div>
                      <div>
                        <label style={labelStyle}>CVV</label>
                        <input type="password" placeholder="•••" maxLength={4} value={cardCvv} onChange={(e) => setCardCvv(e.target.value)} style={inputStyle} />
                      </div>
                    </div>
                    <div>
                      <label style={labelStyle}>Cardholder Name</label>
                      <input type="text" placeholder="Name on Card" value={cardName} onChange={(e) => setCardName(e.target.value)} style={inputStyle} />
                    </div>
                  </div>
                )}

                {method === 'NETBANKING' && (
                  <div style={{ marginBottom: '1.35rem' }}>
                    <label style={labelStyle}>Select Bank</label>
                    <select value={bank} onChange={(e) => setBank(e.target.value)} style={{ ...inputStyle, cursor: 'pointer' }}>
                      <option value="HDFC Bank">HDFC Bank</option>
                      <option value="State Bank of India (SBI)">State Bank of India (SBI)</option>
                      <option value="ICICI Bank">ICICI Bank</option>
                      <option value="Axis Bank">Axis Bank</option>
                      <option value="Kotak Mahindra">Kotak Mahindra</option>
                    </select>
                  </div>
                )}

                {method === 'WALLET' && (
                  <div style={{
                    padding: '1.15rem', borderRadius: '14px', background: '#ecfdf5',
                    border: '1px solid #a7f3d0', marginBottom: '1.35rem', textAlign: 'center',
                  }}>
                    <div style={{ fontSize: '1.8rem', marginBottom: '0.35rem' }}>⚡</div>
                    <div style={{ color: '#065f46', fontWeight: 700, fontSize: '0.94rem' }}>CirculateX 1-Click Escrow Pay</div>
                    <div style={{ color: '#047857', fontSize: '0.8rem', marginTop: '0.2rem' }}>
                      Demo checkout locks deposit immediately in Escrow Vault.
                    </div>
                  </div>
                )}

                <button type="submit" className="btn-primary-dark" style={{ width: '100%', padding: '0.95rem', fontSize: '0.96rem' }}>
                  Pay ₹{totalAmount.toLocaleString()} & Lock Escrow
                </button>
              </form>
            </div>
          )}

          {step === 'PROCESSING' && (
            <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
              <div style={{ fontSize: '3rem', marginBottom: '1.2rem', animation: 'spin 2s linear infinite', display: 'inline-block' }}>⚙️</div>
              <h3 style={{ color: '#0f172a', margin: '0 0 0.45rem' }}>Securing Escrow Deposit...</h3>
              <p style={{ color: '#64748b', fontSize: '0.86rem' }}>
                Locking ₹{depositAmount.toLocaleString()} in CirculateX Escrow Vault.
              </p>
            </div>
          )}

          {step === 'OTP' && (
            <div style={{ textAlign: 'center', padding: '1rem 0' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '0.8rem' }}>🛡️</div>
              <h3 style={{ color: '#0f172a', margin: '0 0 0.45rem' }}>3D-Secure Verification</h3>
              <p style={{ color: '#64748b', fontSize: '0.85rem', marginBottom: '1.4rem' }}>
                Demo verification code: <strong>123456</strong>
              </p>
              <form onSubmit={handleVerifyOtp}>
                <input
                  type="text" placeholder="123456" maxLength={6}
                  value={otp} onChange={(e) => setOtp(e.target.value)} required
                  style={{ ...inputStyle, width: '190px', margin: '0 auto 1.4rem', textAlign: 'center', fontSize: '1.4rem', letterSpacing: '6px', fontWeight: 700 }}
                />
                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
                  <button
                    type="button" onClick={() => setStep('PAYMENT')}
                    style={{ padding: '0.72rem 1.35rem', borderRadius: '10px', background: '#f1f5f9', border: 'none', color: '#475569', fontWeight: 600, cursor: 'pointer' }}
                  >Back</button>
                  <button type="submit" className="btn-primary-blue">Confirm & Authorize</button>
                </div>
              </form>
            </div>
          )}

          {step === 'RECEIPT' && receipt && (
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '3.25rem', marginBottom: '0.75rem' }}>🎉</div>
              <h2 style={{ color: '#059669', margin: '0 0 0.35rem', fontSize: '1.45rem' }}>Payment & Escrow Secured!</h2>
              <p style={{ color: '#64748b', fontSize: '0.85rem', marginBottom: '1.35rem' }}>
                Your rental is now active and deposit is protected in Escrow Vault.
              </p>

              <div style={{
                background: '#f8fafc', border: '1px solid rgba(15,23,42,0.08)',
                borderRadius: '16px', padding: '1.15rem', textAlign: 'left', marginBottom: '1.35rem',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(15,23,42,0.08)', paddingBottom: '0.55rem', marginBottom: '0.7rem' }}>
                  <span style={{ color: '#64748b', fontSize: '0.74rem', fontWeight: 600 }}>TRANSACTION ID</span>
                  <span style={{ color: '#2563eb', fontSize: '0.78rem', fontWeight: 700, fontFamily: 'monospace' }}>{receipt.paymentId}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem', fontSize: '0.84rem', color: '#334155' }}>
                  <span>Item</span><span style={{ fontWeight: 700 }}>{receipt.itemTitle}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem', fontSize: '0.84rem', color: '#334155' }}>
                  <span>Rental Charge</span><span>₹{rentalCost.toLocaleString()}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem', fontSize: '0.84rem', color: '#2563eb' }}>
                  <span>Escrow Deposit (Held)</span><span>🔒 ₹{depositAmount.toLocaleString()}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem', fontSize: '0.84rem', color: '#64748b' }}>
                  <span>Shield Fee</span><span>₹{platformFee}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px dashed rgba(15,23,42,0.14)', paddingTop: '0.6rem', marginTop: '0.55rem', fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>
                  <span>Total Paid</span><span>₹{totalAmount.toLocaleString()}</span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
                <button
                  onClick={() => window.print()}
                  style={{ padding: '0.72rem 1.2rem', borderRadius: '10px', background: '#f1f5f9', border: 'none', color: '#334155', fontWeight: 600, cursor: 'pointer', fontSize: '0.84rem' }}
                >🖨️ Print</button>
                <button
                  onClick={() => { if (onSuccess) onSuccess(receipt); else onClose(); }}
                  className="btn-primary-dark"
                >Done · View Escrow Ledger</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const labelStyle = { display: 'block', color: '#475569', fontSize: '0.78rem', fontWeight: 600, marginBottom: '0.35rem' };
const inputStyle = {
  width: '100%', padding: '0.78rem 1rem',
  background: '#f8fafc', border: '1px solid rgba(15, 23, 42, 0.12)',
  borderRadius: '12px', color: '#0f172a', fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box',
};

export default PaymentModal;
