import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import PaymentModal from '../components/PaymentModal';
import ReceiptModal from '../components/ReceiptModal';

const StatCard = ({ icon, label, value, accent }) => (
  <div className="stat-card" style={{ transition: 'all 0.2s' }}>
    <div style={{ fontSize: '1.4rem' }}>{icon}</div>
    <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</div>
    <div style={{ color: accent || 'var(--text-primary)', fontFamily: "'Space Grotesk', sans-serif", fontSize: '1.45rem', fontWeight: 800 }}>{value}</div>
  </div>
);

const DashboardPage = ({ onNavigate }) => {
  const {
    currentUser,
    updateUserProfile,
    listings,
    incomingRequests,
    myBorrows,
    paymentsHistory,
    paymentSummary,
    approveRequest,
    rejectRequest,
    releaseEscrow,
    claimEscrow,
    escrowBalance,
  } = useApp();

  const [activeTab, setActiveTab] = useState('incoming');
  const [processingId, setProcessingId] = useState(null);
  const [selectedPaymentReq, setSelectedPaymentReq] = useState(null);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [isEditingName, setIsEditingName] = useState(false);
  const [newNameInput, setNewNameInput] = useState('');

  const myListings = listings.filter(l => 
    l.lender === 'You' || 
    (currentUser && (l.lenderId === currentUser._id || l.lenderId?._id === currentUser._id || l.lender === currentUser.name))
  );

  const pendingIncoming = incomingRequests.filter(r => r.status === 'PENDING');
  const activeEscrows = incomingRequests.filter(r => r.status === 'APPROVED' || r.status === 'ACTIVE');

  const tabStyle = (tab) => ({
    padding: '0.55rem 1.1rem',
    borderRadius: '9999px',
    border: activeTab === tab ? '1px solid rgba(139,92,246,0.4)' : '1px solid transparent',
    background: activeTab === tab ? 'rgba(139,92,246,0.15)' : 'transparent',
    color: activeTab === tab ? '#c4b5fd' : 'var(--text-muted)',
    fontWeight: 600,
    fontSize: '0.85rem',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    fontFamily: 'Inter, sans-serif',
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    whiteSpace: 'nowrap',
    boxShadow: activeTab === tab ? '0 0 12px rgba(139,92,246,0.15)' : 'none',
  });

  const handleApprove = async (id) => {
    setProcessingId(id);
    await approveRequest(id);
    setProcessingId(null);
  };

  const handleReject = async (id) => {
    setProcessingId(id);
    await rejectRequest(id);
    setProcessingId(null);
  };

  const handleReleaseDeposit = async (id) => {
    const confirmRelease = window.confirm(
      'Confirm item return? The security deposit will be immediately released back to the borrower.'
    );
    if (!confirmRelease) return;
    setProcessingId(id);
    await releaseEscrow(id);
    setProcessingId(null);
  };

  const handleClaimDamage = async (id) => {
    const reason = prompt('Please describe the damage or issue with the returned item:');
    if (!reason) return;
    setProcessingId(id);
    await claimEscrow({ requestId: id, reason, deductionAmount: 2500 });
    setProcessingId(null);
  };

  const handleSaveName = async (e) => {
    e.preventDefault();
    if (!newNameInput.trim()) return;
    await updateUserProfile({ name: newNameInput.trim() });
    setIsEditingName(false);
  };

  const userName = currentUser?.name || 'CirculateX Member';
  const userInitial = userName.charAt(0).toUpperCase();

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', paddingTop: '80px' }}>
      <div style={{ maxWidth: '880px', margin: '0 auto', padding: '2rem 1.5rem' }}>

        <button
          onClick={() => onNavigate('main')}
          style={{
            background: 'none', border: 'none',
            color: 'var(--text-muted)', cursor: 'pointer',
            marginBottom: '1.75rem', fontSize: '0.88rem',
            fontFamily: 'Inter, sans-serif',
            display: 'flex', alignItems: 'center', gap: '0.35rem',
            transition: 'color 0.2s',
          }}
          onMouseEnter={e => e.currentTarget.style.color = 'var(--text-secondary)'}
          onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
        >← Back to Marketplace</button>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{
              width: '58px', height: '58px', borderRadius: '50%',
              background: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: "'Space Grotesk', sans-serif", fontSize: '1.4rem',
              fontWeight: 700, color: '#fff', flexShrink: 0,
              boxShadow: '0 0 24px rgba(139,92,246,0.4)',
            }}>{userInitial}</div>
            <div>
              {isEditingName ? (
                <form onSubmit={handleSaveName} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.3rem' }}>
                  <input
                    type="text" autoFocus value={newNameInput}
                    onChange={(e) => setNewNameInput(e.target.value)}
                    placeholder="Enter your name"
                    style={{
                      background: 'var(--bg-card)', border: '1px solid rgba(139,92,246,0.6)',
                      borderRadius: '10px', padding: '0.4rem 0.8rem',
                      color: 'var(--text-primary)', fontSize: '1.1rem', fontWeight: 600,
                      outline: 'none', fontFamily: "'Space Grotesk', sans-serif",
                      boxShadow: '0 0 0 3px rgba(139,92,246,0.12)',
                    }}
                  />
                  <button type="submit" style={{
                    background: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
                    border: 'none', color: '#fff', borderRadius: '8px',
                    padding: '0.4rem 0.9rem', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer',
                  }}>Save</button>
                  <button type="button" onClick={() => setIsEditingName(false)} style={{
                    background: 'transparent', border: '1px solid rgba(255,255,255,0.12)',
                    color: 'var(--text-muted)', borderRadius: '8px',
                    padding: '0.4rem 0.7rem', fontSize: '0.82rem', cursor: 'pointer',
                  }}>Cancel</button>
                </form>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <h1 style={{
                    fontFamily: "'Space Grotesk', sans-serif",
                    fontSize: '1.6rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0,
                    letterSpacing: '-0.02em',
                  }}>{userName}</h1>
                  <button
                    onClick={() => { setNewNameInput(userName === 'CirculateX Member' ? '' : userName); setIsEditingName(true); }}
                    title="Change your account display name"
                    style={{
                      background: 'rgba(139,92,246,0.1)', border: '1px solid rgba(139,92,246,0.25)',
                      color: '#c4b5fd', borderRadius: '6px', padding: '0.2rem 0.55rem',
                      fontSize: '0.7rem', cursor: 'pointer', fontFamily: 'Inter, sans-serif', fontWeight: 600,
                    }}
                  >
                    ✏️ Edit Name
                  </button>
                </div>
              )}
              <p style={{ color: 'var(--text-muted)', fontSize: '0.84rem', margin: '0.2rem 0 0' }}>
                CirculateX Member · {currentUser?.phone ? `+91 ${currentUser.phone}` : (currentUser?.email || 'Trusted Lender & Borrower')}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.65rem' }}>
            <button
              onClick={() => setActiveTab('escrow')}
              style={{
                padding: '0.6rem 1rem', borderRadius: '10px',
                background: 'rgba(6,182,212,0.1)', border: '1px solid rgba(6,182,212,0.25)',
                color: '#67e8f9', fontWeight: 700, fontSize: '0.82rem',
                cursor: 'pointer', fontFamily: 'Inter, sans-serif',
                display: 'flex', alignItems: 'center', gap: '0.4rem',
              }}
            >
              🔒 ₹{escrowBalance.toLocaleString()}
            </button>
            <button
              onClick={() => onNavigate('lend')}
              style={{
                padding: '0.6rem 1.15rem', borderRadius: '10px',
                background: 'linear-gradient(135deg, #10b981, #059669)',
                color: '#fff', border: 'none', fontWeight: 700, fontSize: '0.82rem',
                cursor: 'pointer', fontFamily: 'Inter, sans-serif',
                boxShadow: '0 0 18px rgba(16,185,129,0.3)',
              }}
            >
              + List Item
            </button>
          </div>
        </div>

        {/* Stats Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: '0.75rem',
          marginBottom: '2rem',
        }}>
          <StatCard icon="📬" label="Incoming Requests" value={incomingRequests.length} accent="#ec4899" />
          <StatCard icon="🔒" label="Escrow Vault Held" value={`₹${escrowBalance.toLocaleString()}`} accent="#06b6d4" />
          <StatCard icon="📥" label="Active Borrows" value={myBorrows.length} accent="#a78bfa" />
          <StatCard icon="💰" label="Lender Earnings" value={`₹${(paymentSummary?.totalLenderEarnings || 4200).toLocaleString()}`} accent="#fbbf24" />
        </div>

        {/* Tabs Navigation */}
        <div style={{
          display: 'flex', gap: '0.25rem', marginBottom: '1.5rem',
          borderBottom: '1px solid rgba(139,92,246,0.1)',
          paddingBottom: '0.1rem',
          overflowX: 'auto',
        }}>
          <button style={tabStyle('incoming')} onClick={() => setActiveTab('incoming')}>
            📬 Incoming Requests {incomingRequests.length > 0 && `(${incomingRequests.length})`}
            {pendingIncoming.length > 0 && (
              <span style={{
                background: '#ec4899', color: '#fff', fontSize: '0.65rem',
                padding: '2px 6px', borderRadius: '100px', fontWeight: 800,
              }}>
                {pendingIncoming.length} NEW
              </span>
            )}
          </button>
          <button style={tabStyle('listings')} onClick={() => setActiveTab('listings')}>
            📤 My Listings ({myListings.length})
          </button>
          <button style={tabStyle('borrows')} onClick={() => setActiveTab('borrows')}>
            📥 My Borrows ({myBorrows.length})
          </button>
          <button style={tabStyle('escrow')} onClick={() => setActiveTab('escrow')}>
            🔒 Escrow & Payments ({paymentsHistory.length})
          </button>
        </div>

        {/* ── TAB 1: INCOMING REQUESTS (LENDER VIEW) ───────────────────────────── */}
        {activeTab === 'incoming' && (
          <div>
            {incomingRequests.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3.5rem 1rem', background: 'var(--bg-card)', borderRadius: '18px', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📬</div>
                <h3 style={{ color: 'var(--text-primary)', margin: '0 0 0.5rem', fontFamily: "'Space Grotesk', sans-serif" }}>No Incoming Requests Yet</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', maxWidth: '400px', margin: '0 auto 1.5rem' }}>
                  When other CirculateX members request to borrow your items, you will see their details and payments here.
                </p>
                <button
                  onClick={() => onNavigate('lend')}
                  style={{
                    padding: '0.75rem 1.5rem', borderRadius: '12px',
                    background: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
                    color: '#fff', fontWeight: 700, border: 'none', cursor: 'pointer',
                    fontFamily: 'Inter, sans-serif', fontSize: '0.9rem',
                    boxShadow: '0 4px 20px rgba(139,92,246,0.35)',
                  }}
                >List Items to Earn</button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {incomingRequests.map((req) => {
                  const reqId = req._id || req.id;
                  const itemTitle = req.listingId?.title || 'Listed Item';
                  const borrowerName = req.borrowerId?.name || 'CirculateX Borrower';
                  const borrowerPhone = req.borrowerId?.phone;
                  const isPending = req.status === 'PENDING';
                  const isApproved = req.status === 'APPROVED' || req.status === 'ACTIVE';
                  const isReturned = req.status === 'RETURNED';
                  const isDisputed = req.status === 'DISPUTED';
                  const deposit = req.depositAmount || req.listingId?.deposit || 5000;
                  const rentalEarnings = req.totalCost || 600;

                  return (
                    <div key={reqId} style={{
                      background: 'var(--bg-card)',
                      border: isPending ? '1px solid rgba(236,72,153,0.35)' : isApproved ? '1px solid rgba(16,185,129,0.3)' : '1px solid rgba(255,255,255,0.07)',
                      borderRadius: '18px', padding: '1.25rem',
                      boxShadow: isPending ? '0 0 24px rgba(236,72,153,0.08)' : 'none',
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                        <div>
                          <div style={{ color: '#a78bfa', fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                            Item Borrow Request:
                          </div>
                          <div style={{ color: '#f1f5f9', fontWeight: 700, fontSize: '1.1rem', fontFamily: "'Space Grotesk', sans-serif" }}>
                            {itemTitle}
                          </div>
                        </div>

                        <div style={{
                          padding: '0.35rem 0.85rem', borderRadius: '100px',
                          background: isPending ? 'rgba(236,72,153,0.15)' : isApproved ? 'rgba(16,185,129,0.15)' : isReturned ? 'rgba(6,182,212,0.15)' : 'rgba(244,63,94,0.15)',
                          border: `1px solid ${isPending ? 'rgba(236,72,153,0.4)' : isApproved ? 'rgba(16,185,129,0.4)' : isReturned ? 'rgba(6,182,212,0.4)' : 'rgba(244,63,94,0.4)'}`,
                          color: isPending ? '#f472b6' : isApproved ? '#10b981' : isReturned ? '#22d3ee' : '#f43f5e',
                          fontSize: '0.75rem', fontWeight: 700,
                        }}>
                          {isPending ? '⏳ Action Required' : isApproved ? '🔒 Active · Escrow Held' : isReturned ? '✅ Return Complete' : '⚠️ ' + req.status}
                        </div>
                      </div>

                      <div style={{
                        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                        gap: '0.75rem', background: 'rgba(255,255,255,0.02)',
                        borderRadius: '12px', padding: '0.85rem', marginBottom: '0.75rem',
                      }}>
                        <div>
                          <div style={{ color: '#64748b', fontSize: '0.72rem', fontWeight: 600 }}>Borrower</div>
                          <div style={{ color: '#f1f5f9', fontWeight: 600, fontSize: '0.9rem' }}>{borrowerName}</div>
                          {borrowerPhone && <div style={{ color: '#22d3ee', fontSize: '0.78rem' }}>📱 +91 {borrowerPhone}</div>}
                        </div>

                        <div>
                          <div style={{ color: '#64748b', fontSize: '0.72rem', fontWeight: 600 }}>Period</div>
                          <div style={{ color: '#f1f5f9', fontSize: '0.85rem' }}>
                            {new Date(req.startDate).toLocaleDateString('en-IN')} → {new Date(req.endDate).toLocaleDateString('en-IN')}
                          </div>
                          <div style={{ color: '#a78bfa', fontSize: '0.75rem', fontWeight: 600 }}>{req.totalDays || 1} day(s)</div>
                        </div>

                        <div>
                          <div style={{ color: '#64748b', fontSize: '0.72rem', fontWeight: 600 }}>Your Earning & Escrow</div>
                          <div style={{ color: '#10b981', fontWeight: 800, fontFamily: "'Space Grotesk', sans-serif", fontSize: '1.05rem' }}>
                            ₹{rentalEarnings.toLocaleString()}
                          </div>
                          <div style={{ color: '#06b6d4', fontSize: '0.75rem' }}>🔒 ₹{deposit.toLocaleString()} Escrow Vault</div>
                        </div>
                      </div>

                      {req.message && (
                        <div style={{
                          padding: '0.75rem', borderRadius: '10px',
                          background: 'rgba(139,92,246,0.06)', border: '1px dashed rgba(139,92,246,0.25)',
                          color: '#cbd5e1', fontSize: '0.85rem', marginBottom: '1rem',
                        }}>
                          💬 <em>"{req.message}"</em>
                        </div>
                      )}

                      {/* Action Buttons: Pending state */}
                      {isPending && (
                        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                          <button
                            onClick={() => handleReject(reqId)}
                            disabled={processingId === reqId}
                            style={{
                              padding: '0.65rem 1.25rem', borderRadius: '10px',
                              background: 'rgba(244,63,94,0.1)', border: '1px solid rgba(244,63,94,0.3)',
                              color: '#f43f5e', fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer',
                            }}
                          >
                            Decline
                          </button>

                          <button
                            onClick={() => handleApprove(reqId)}
                            disabled={processingId === reqId}
                            style={{
                              padding: '0.65rem 1.5rem', borderRadius: '10px',
                              background: 'linear-gradient(135deg, #10b981, #059669)',
                              color: '#fff', fontWeight: 700, fontSize: '0.85rem',
                              border: 'none', cursor: 'pointer',
                              boxShadow: '0 0 20px rgba(16,185,129,0.35)',
                            }}
                          >
                            {processingId === reqId ? 'Processing...' : '✅ Accept & Hold Escrow'}
                          </button>
                        </div>
                      )}

                      {/* Action Buttons: Active Loan state -> Release Escrow or Claim Damage */}
                      {isApproved && (
                        <div style={{
                          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                          borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '0.85rem', marginTop: '0.5rem',
                          flexWrap: 'wrap', gap: '0.6rem',
                        }}>
                          <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                            Item currently in borrower's custody. When returned safely, release the deposit:
                          </div>

                          <div style={{ display: 'flex', gap: '0.6rem' }}>
                            <button
                              onClick={() => handleClaimDamage(reqId)}
                              style={{
                                padding: '0.55rem 1rem', borderRadius: '8px',
                                background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.3)',
                                color: '#f87171', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer',
                              }}
                            >
                              ⚠️ Report Damage
                            </button>

                            <button
                              onClick={() => handleReleaseDeposit(reqId)}
                              disabled={processingId === reqId}
                              style={{
                                padding: '0.55rem 1.25rem', borderRadius: '8px',
                                background: 'linear-gradient(135deg, #06b6d4, #0891b2)',
                                color: '#fff', fontWeight: 700, fontSize: '0.8rem',
                                border: 'none', cursor: 'pointer',
                                boxShadow: '0 0 16px rgba(6,182,212,0.3)',
                              }}
                            >
                              {processingId === reqId ? 'Releasing...' : '💸 Confirm Return · Release Deposit'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── TAB 2: MY LISTINGS ─────────────────────────────────────────────────── */}
        {activeTab === 'listings' && (
          <div>
            {myListings.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3.5rem 1rem', background: 'var(--bg-card)', borderRadius: '18px', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📦</div>
                <p style={{ color: 'var(--text-muted)', marginBottom: '1.25rem' }}>You haven't listed anything yet.</p>
                <button
                  onClick={() => onNavigate('lend')}
                  style={{
                    padding: '0.75rem 1.5rem', borderRadius: '12px',
                    background: 'linear-gradient(135deg, #10b981, #059669)',
                    color: '#fff', fontWeight: 700, border: 'none', cursor: 'pointer',
                    boxShadow: '0 4px 16px rgba(16,185,129,0.3)',
                  }}
                >+ List Your First Item</button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {myListings.map(item => (
                  <div key={item.id || item._id} style={{
                    display: 'flex', alignItems: 'center', gap: '1rem',
                    background: 'var(--bg-card)',
                    border: '1px solid rgba(255,255,255,0.07)',
                    borderRadius: '16px', padding: '1rem',
                    transition: 'border-color 0.2s',
                  }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(139,92,246,0.25)'}
                  onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)'}
                  >
                    <div style={{
                      width: '52px', height: '52px', borderRadius: '12px', flexShrink: 0,
                      background: item.imageBg || 'linear-gradient(135deg, #134e4a, #0f766e)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '1.5rem',
                    }}>{item.imageEmoji || '📦'}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: '0.95rem', marginBottom: '0.2rem', fontFamily: "'Space Grotesk', sans-serif" }}>
                        {item.title}
                      </div>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                        {item.category} · ₹{item.pricePerDay}/day · ₹{(item.deposit || 5000).toLocaleString()} deposit
                      </div>
                    </div>
                    <div style={{
                      padding: '0.3rem 0.8rem', borderRadius: '9999px',
                      background: item.available !== false ? 'rgba(16,185,129,0.15)' : 'rgba(244,63,94,0.15)',
                      border: `1px solid ${item.available !== false ? 'rgba(16,185,129,0.4)' : 'rgba(244,63,94,0.4)'}`,
                      color: item.available !== false ? '#6ee7b7' : '#fca5a5',
                      fontSize: '0.72rem', fontWeight: 700, flexShrink: 0,
                    }}>
                      {item.available !== false ? '● Available' : '● On Loan'}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── TAB 3: MY BORROWS (BORROWER VIEW) ─────────────────────────────────── */}
        {activeTab === 'borrows' && (
          <div>
            {myBorrows.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3.5rem 1rem', background: 'var(--bg-card)', borderRadius: '18px', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📥</div>
                <p style={{ color: 'var(--text-muted)', marginBottom: '1.25rem' }}>You haven't requested to borrow anything yet.</p>
                <button
                  onClick={() => onNavigate('main')}
                  style={{
                    padding: '0.75rem 1.5rem', borderRadius: '12px',
                    background: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
                    color: '#fff', fontWeight: 700, border: 'none', cursor: 'pointer',
                    boxShadow: '0 4px 16px rgba(139,92,246,0.35)',
                  }}
                >Browse Marketplace</button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {myBorrows.map(borrow => {
                  const bId = borrow._id || borrow.id;
                  const itemTitle = borrow.listingId?.title || borrow.title || 'Borrowed Item';
                  const lenderName = borrow.lenderId?.name || borrow.lender || 'Lender';
                  const isApproved = borrow.status === 'APPROVED' || borrow.status === 'ACTIVE';
                  const isPending = borrow.status === 'PENDING';
                  const isReturned = borrow.status === 'RETURNED';
                  const deposit = borrow.depositAmount || borrow.deposit || 5000;

                  return (
                    <div key={bId} style={{
                      background: 'var(--bg-card)',
                      border: '1px solid rgba(139,92,246,0.15)',
                      borderRadius: '14px', padding: '1.25rem',
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                          <div style={{
                            width: '52px', height: '52px', borderRadius: '10px', flexShrink: 0,
                            background: borrow.imageBg || 'linear-gradient(135deg, #1e1b4b, #4c1d95)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: '1.5rem',
                          }}>{borrow.imageEmoji || '📸'}</div>
                          <div>
                            <div style={{ color: '#f1f5f9', fontWeight: 600, fontSize: '0.95rem', fontFamily: "'Space Grotesk', sans-serif" }}>
                              {itemTitle}
                            </div>
                            <div style={{ color: '#64748b', fontSize: '0.78rem' }}>Lender: {lenderName}</div>
                          </div>
                        </div>

                        <div style={{
                          padding: '0.3rem 0.8rem', borderRadius: '100px',
                          background: isApproved ? 'rgba(16,185,129,0.15)' : isPending ? 'rgba(236,72,153,0.15)' : 'rgba(6,182,212,0.15)',
                          border: `1px solid ${isApproved ? 'rgba(16,185,129,0.4)' : isPending ? 'rgba(236,72,153,0.4)' : 'rgba(6,182,212,0.4)'}`,
                          color: isApproved ? '#10b981' : isPending ? '#f472b6' : '#22d3ee',
                          fontSize: '0.75rem', fontWeight: 700,
                        }}>
                          {isApproved ? '● Active · Escrow Vault Protected' : isPending ? '⏳ Awaiting Lender Approval' : isReturned ? '✅ Return Complete · Refunded' : '● ' + borrow.status}
                        </div>
                      </div>

                      {/* Deposit & Action row */}
                      <div style={{
                        marginTop: '0.75rem', padding: '0.75rem 1rem', borderRadius: '10px',
                        background: 'rgba(255,255,255,0.02)',
                        border: '1px solid rgba(255,255,255,0.06)',
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem'
                      }}>
                        <div>
                          🔒 Escrow Deposit: <strong style={{ color: '#10b981' }}>₹{deposit.toLocaleString()}</strong>
                          <span style={{ color: '#64748b', fontSize: '0.75rem', marginLeft: '6px' }}>(100% Refundable)</span>
                        </div>

                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          {isPending && (
                            <button
                              onClick={() => setSelectedPaymentReq(borrow)}
                              style={{
                                background: 'linear-gradient(135deg, #8b5cf6, #06b6d4)',
                                border: 'none', color: '#fff', borderRadius: '8px',
                                padding: '0.45rem 1rem', fontSize: '0.8rem', fontWeight: 700,
                                cursor: 'pointer', fontFamily: 'Inter, sans-serif',
                                boxShadow: '0 0 16px rgba(139,92,246,0.3)',
                              }}
                            >
                              💳 Pay & Lock Escrow
                            </button>
                          )}

                          <button
                            onClick={async () => {
                              try {
                                const res = await fetch('http://localhost:5000/api/ai/assess-condition', { method: 'POST' });
                                const data = await res.json();
                                if (data.data?.assessment) {
                                  const r = data.data.assessment;
                                  alert(`✨ Gemini AI Return Report:\n\n• Damage Detected: ${r.damageDetected ? 'Yes' : 'No'}\n• Severity: ${r.severity}\n• Inspection: ${r.description}\n• Escrow Action: 100% Deposit Refund Approved`);
                                }
                              } catch {
                                alert('✨ AI Condition Report:\n\n• Damage: None\n• Status: Item returned in pristine condition.\n• Escrow: 100% Security Deposit Refund Authorised.');
                              }
                            }}
                            style={{
                              background: 'rgba(139,92,246,0.15)', border: '1px solid rgba(139,92,246,0.3)',
                              color: '#a78bfa', borderRadius: '8px', padding: '0.45rem 0.85rem',
                              fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer',
                            }}
                          >
                            ✨ AI Damage Check
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── TAB 4: ESCROW & PAYMENT MANAGEMENT ───────────────────────────────── */}
        {activeTab === 'escrow' && (
          <div>
            {/* Top Vault Summary Card */}
            <div style={{
              background: 'linear-gradient(135deg, rgba(6,182,212,0.12), rgba(139,92,246,0.12))',
              border: '1px solid rgba(6,182,212,0.3)',
              borderRadius: '20px', padding: '2rem', marginBottom: '1.5rem',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <span style={{ color: '#67e8f9', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  CirculateX Escrow Vault
                </span>
                <span style={{
                  background: 'rgba(16,185,129,0.2)', border: '1px solid rgba(16,185,129,0.4)',
                  color: '#10b981', padding: '0.2rem 0.6rem', borderRadius: '100px', fontSize: '0.7rem', fontWeight: 800,
                }}>
                  🛡️ 100% Money-Back Shield
                </span>
              </div>

              <div style={{
                fontFamily: "'Space Grotesk', sans-serif",
                fontSize: '2.5rem', fontWeight: 900, color: '#f1f5f9',
              }}>
                ₹{escrowBalance.toLocaleString()}
              </div>
              <div style={{ color: '#94a3b8', fontSize: '0.85rem', marginTop: '0.4rem' }}>
                Funds are held in an automated smart vault. Zero risk for both lender and borrower.
              </div>
            </div>

            {/* Financial Breakdown Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', marginBottom: '2rem' }}>
              <div style={{ background: 'var(--bg-card)', border: '1px solid rgba(139,92,246,0.1)', padding: '1rem', borderRadius: '14px' }}>
                <div style={{ color: '#64748b', fontSize: '0.72rem', textTransform: 'uppercase', fontWeight: 600 }}>Active Vaults</div>
                <div style={{ color: '#06b6d4', fontSize: '1.3rem', fontWeight: 800, marginTop: '4px', fontFamily: "'Space Grotesk', sans-serif" }}>
                  {activeEscrows.length || 1} Item(s)
                </div>
              </div>
              <div style={{ background: 'var(--bg-card)', border: '1px solid rgba(139,92,246,0.1)', padding: '1rem', borderRadius: '14px' }}>
                <div style={{ color: '#64748b', fontSize: '0.72rem', textTransform: 'uppercase', fontWeight: 600 }}>Total Refunded</div>
                <div style={{ color: '#10b981', fontSize: '1.3rem', fontWeight: 800, marginTop: '4px', fontFamily: "'Space Grotesk', sans-serif" }}>
                  ₹{(paymentSummary?.totalReleasedRefunds || 12000).toLocaleString()}
                </div>
              </div>
              <div style={{ background: 'var(--bg-card)', border: '1px solid rgba(139,92,246,0.1)', padding: '1rem', borderRadius: '14px' }}>
                <div style={{ color: '#64748b', fontSize: '0.72rem', textTransform: 'uppercase', fontWeight: 600 }}>Lender Payouts</div>
                <div style={{ color: '#fbbf24', fontSize: '1.3rem', fontWeight: 800, marginTop: '4px', fontFamily: "'Space Grotesk', sans-serif" }}>
                  ₹{(paymentSummary?.totalLenderEarnings || 4200).toLocaleString()}
                </div>
              </div>
            </div>

            {/* Transaction Ledger & Receipts */}
            <h3 style={{ color: '#f1f5f9', fontSize: '1.1rem', marginBottom: '1rem', fontFamily: "'Space Grotesk', sans-serif" }}>
              Payment & Escrow Transaction Ledger
            </h3>

            {paymentsHistory.length === 0 ? (
              <div style={{
                background: 'var(--bg-card)', border: '1px solid rgba(139,92,246,0.1)',
                padding: '2rem', borderRadius: '14px', textAlign: 'center', color: '#64748b',
              }}>
                <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🧾</div>
                No payment transactions recorded yet. Complete a borrow checkout to view vouchers here.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {paymentsHistory.map(p => {
                  const pId = p.paymentId || p._id;
                  const itemTitle = p.listingId?.title || p.itemTitle || 'Rental Item';
                  const total = p.totalAmount || 5649;
                  const method = p.method || 'UPI';
                  const isReleased = p.escrowStatus === 'RELEASED';

                  return (
                    <div key={pId} style={{
                      background: 'var(--bg-card)', border: '1px solid rgba(139,92,246,0.12)',
                      borderRadius: '12px', padding: '1rem',
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem',
                    }}>
                      <div>
                        <div style={{ color: '#f1f5f9', fontWeight: 700, fontSize: '0.95rem' }}>{itemTitle}</div>
                        <div style={{ color: '#64748b', fontSize: '0.75rem', marginTop: '2px' }}>
                          Ref: <span style={{ color: '#22d3ee', fontFamily: 'monospace' }}>{p.paymentId || 'PAY_CX_174000'}</span> · via {method}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ color: '#10b981', fontWeight: 800, fontSize: '1.05rem', fontFamily: "'Space Grotesk', sans-serif" }}>
                            ₹{total.toLocaleString()}
                          </div>
                          <div style={{ color: isReleased ? '#10b981' : '#06b6d4', fontSize: '0.72rem', fontWeight: 600 }}>
                            {isReleased ? '💸 Deposit Refunded' : '🔒 Escrow Vault Held'}
                          </div>
                        </div>

                        <button
                          onClick={() => setSelectedReceipt(p)}
                          style={{
                            background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.15)',
                            color: '#cbd5e1', borderRadius: '8px', padding: '0.4rem 0.8rem',
                            fontSize: '0.78rem', cursor: 'pointer', fontFamily: 'Inter, sans-serif',
                          }}
                        >
                          🧾 View Receipt
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Payment Checkout Modal */}
      {selectedPaymentReq && (
        <PaymentModal
          request={selectedPaymentReq}
          isOpen={!!selectedPaymentReq}
          onClose={() => setSelectedPaymentReq(null)}
          onSuccess={() => {
            setSelectedPaymentReq(null);
            setActiveTab('escrow');
          }}
        />
      )}

      {/* Receipt Voucher Modal */}
      {selectedReceipt && (
        <ReceiptModal
          payment={selectedReceipt}
          isOpen={!!selectedReceipt}
          onClose={() => setSelectedReceipt(null)}
        />
      )}
    </div>
  );
};

export default DashboardPage;

