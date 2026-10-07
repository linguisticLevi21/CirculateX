import React from 'react';

const ReceiptModal = ({ payment, isOpen, onClose }) => {
  if (!isOpen || !payment) return null;

  const paymentId = payment.paymentId || `PAY_CX_${Date.now()}`;
  const date = payment.createdAt ? new Date(payment.createdAt).toLocaleString('en-IN') : new Date().toLocaleString('en-IN');
  const itemTitle = payment.listingId?.title || payment.itemTitle || 'Rental Item';
  const rentalCost = payment.rentalCost || 0;
  const depositAmount = payment.depositAmount || 0;
  const platformFee = payment.platformFee || 49;
  const totalAmount = payment.totalAmount || (rentalCost + depositAmount + platformFee);
  const method = payment.method || 'UPI';
  const escrowStatus = payment.escrowStatus || 'HELD';

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 1100,
        background: 'rgba(0, 0, 0, 0.8)',
        backdropFilter: 'blur(8px)',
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
          maxWidth: '480px',
          width: '100%',
          padding: '2rem',
          boxShadow: '0 25px 80px rgba(0, 0, 0, 0.8), 0 0 30px rgba(139, 92, 246, 0.15)',
          animation: 'modalIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) forwards',
        }}
      >
        {/* Top Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '1rem' }}>
          <div>
            <div style={{
              fontFamily: "'Space Grotesk', sans-serif", fontSize: '1.3rem', fontWeight: 800,
              background: 'linear-gradient(135deg, #8b5cf6, #06b6d4)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            }}>
              CirculateX Receipt
            </div>
            <div style={{ color: '#64748b', fontSize: '0.75rem', marginTop: '2px' }}>
              Official Escrow Payment Voucher
            </div>
          </div>

          <div style={{
            padding: '0.25rem 0.65rem', borderRadius: '100px',
            background: escrowStatus === 'RELEASED' ? 'rgba(16,185,129,0.15)' : 'rgba(6,182,212,0.15)',
            border: `1px solid ${escrowStatus === 'RELEASED' ? 'rgba(16,185,129,0.4)' : 'rgba(6,182,212,0.4)'}`,
            color: escrowStatus === 'RELEASED' ? '#10b981' : '#22d3ee',
            fontSize: '0.72rem', fontWeight: 700,
          }}>
            {escrowStatus === 'RELEASED' ? '✅ Deposit Refunded' : '🔒 Escrow Held'}
          </div>
        </div>

        {/* Transaction Meta */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.8rem', color: '#94a3b8' }}>
          <span>Transaction Ref:</span>
          <span style={{ color: '#f1f5f9', fontFamily: 'monospace', fontWeight: 600 }}>{paymentId}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem', fontSize: '0.8rem', color: '#94a3b8' }}>
          <span>Timestamp:</span>
          <span style={{ color: '#f1f5f9' }}>{date}</span>
        </div>

        {/* Breakdown Card */}
        <div style={{
          background: 'rgba(255,255,255,0.02)',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: '14px', padding: '1rem', marginBottom: '1.5rem',
        }}>
          <div style={{ color: '#f1f5f9', fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.75rem' }}>
            {itemTitle}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#cbd5e1', fontSize: '0.85rem', marginBottom: '0.4rem' }}>
            <span>Rental Amount</span>
            <span>₹{rentalCost.toLocaleString()}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#06b6d4', fontSize: '0.85rem', marginBottom: '0.4rem' }}>
            <span>Escrow Security Deposit</span>
            <span>₹{depositAmount.toLocaleString()}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#cbd5e1', fontSize: '0.85rem', marginBottom: '0.6rem' }}>
            <span>CirculateX Protection Shield</span>
            <span>₹{platformFee}</span>
          </div>
          <div style={{
            borderTop: '1px dashed rgba(255,255,255,0.12)', paddingTop: '0.6rem',
            display: 'flex', justifyContent: 'space-between',
            color: '#10b981', fontWeight: 800, fontSize: '1.1rem', fontFamily: "'Space Grotesk', sans-serif",
          }}>
            <span>Total Paid ({method}):</span>
            <span>₹{totalAmount.toLocaleString()}</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
          <button
            onClick={() => window.print()}
            style={{
              flex: 1, padding: '0.75rem', borderRadius: '10px',
              background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.15)',
              color: '#cbd5e1', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600,
            }}
          >
            🖨️ Print Voucher
          </button>
          <button
            onClick={onClose}
            style={{
              flex: 1, padding: '0.75rem', borderRadius: '10px',
              background: 'linear-gradient(135deg, #8b5cf6, #06b6d4)',
              border: 'none', color: '#fff', fontWeight: 700, cursor: 'pointer', fontSize: '0.85rem',
            }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReceiptModal;
