import React from 'react';

const ReceiptModal = ({ payment, isOpen, onClose }) => {
  if (!isOpen || !payment) return null;

  const paymentId = payment.paymentId || `PAY_CX_${Date.now()}`;
  const date = payment.createdAt ? new Date(payment.createdAt).toLocaleString('en-IN') : new Date().toLocaleString('en-IN');
  const itemTitle = payment.listingId?.title || payment.itemTitle || 'Rental Item';
  const rentalCost = payment.rentalCost || 0;
  const depositAmount = payment.depositAmount || 0;
  const platformFee = payment.platformFee ?? 49;
  const totalAmount = payment.totalAmount || (rentalCost + depositAmount + platformFee);
  const method = payment.method || 'UPI';
  const escrowStatus = payment.escrowStatus || 'HELD';
  const isReleased = escrowStatus === 'RELEASED' || escrowStatus === 'REFUNDED';

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 1100,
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
          maxWidth: '460px',
          width: '100%',
          padding: '2rem',
          boxShadow: '0 25px 75px rgba(15, 23, 42, 0.22)',
          animation: 'modalIn 0.25s cubic-bezier(0.22, 1, 0.36, 1) forwards',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.35rem', borderBottom: '1px solid rgba(15,23,42,0.08)', paddingBottom: '1rem' }}>
          <div>
            <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
              Circulate<span style={{ color: '#2563eb' }}>X</span> Receipt
            </div>
            <div style={{ color: '#64748b', fontSize: '0.75rem', marginTop: '2px' }}>Official Escrow Payment Voucher</div>
          </div>

          <div style={{
            padding: '0.26rem 0.68rem', borderRadius: '9999px',
            background: isReleased ? '#ecfdf5' : '#eff6ff',
            color: isReleased ? '#059669' : '#2563eb',
            fontSize: '0.72rem', fontWeight: 700,
          }}>
            {isReleased ? '✓ Deposit Refunded' : '🔒 Escrow Held'}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.45rem', fontSize: '0.8rem', color: '#64748b' }}>
          <span>Transaction Ref</span>
          <span style={{ color: '#0f172a', fontFamily: 'monospace', fontWeight: 700 }}>{paymentId}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.2rem', fontSize: '0.8rem', color: '#64748b' }}>
          <span>Timestamp</span>
          <span style={{ color: '#0f172a', fontWeight: 500 }}>{date}</span>
        </div>

        <div style={{
          background: '#f8fafc', border: '1px solid rgba(15,23,42,0.07)',
          borderRadius: '14px', padding: '1rem', marginBottom: '1.4rem',
        }}>
          <div style={{ color: '#0f172a', fontWeight: 700, fontSize: '0.96rem', marginBottom: '0.75rem' }}>{itemTitle}</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569', fontSize: '0.84rem', marginBottom: '0.35rem' }}>
            <span>Rental Amount</span><span>₹{rentalCost.toLocaleString()}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#2563eb', fontSize: '0.84rem', marginBottom: '0.35rem' }}>
            <span>Escrow Security Deposit</span><span>₹{depositAmount.toLocaleString()}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', fontSize: '0.84rem', marginBottom: '0.6rem' }}>
            <span>Protection Shield</span><span>₹{platformFee}</span>
          </div>
          <div style={{
            borderTop: '1px dashed rgba(15,23,42,0.14)', paddingTop: '0.6rem',
            display: 'flex', justifyContent: 'space-between', color: '#0f172a', fontWeight: 800, fontSize: '1.08rem',
          }}>
            <span>Total Paid ({method})</span>
            <span>₹{totalAmount.toLocaleString()}</span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button
            onClick={() => window.print()}
            style={{
              flex: 1, padding: '0.72rem', borderRadius: '10px',
              background: '#f1f5f9', border: 'none', color: '#334155',
              cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600,
            }}
          >🖨️ Print Voucher</button>
          <button onClick={onClose} className="btn-primary-dark" style={{ flex: 1 }}>Close</button>
        </div>
      </div>
    </div>
  );
};

export default ReceiptModal;
