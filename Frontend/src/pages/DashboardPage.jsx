import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import PaymentModal from '../components/PaymentModal';
import ReceiptModal from '../components/ReceiptModal';
import ChatModal from '../components/ChatModal';

const StatCard = ({ icon, label, value, accent }) => (
  <div className="stat-card" style={{ transition: 'all 0.2s' }}>
    <div style={{ fontSize: '1.35rem' }}>{icon}</div>
    <div style={{ color: 'var(--text-secondary)', fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</div>
    <div style={{ color: accent || 'var(--text-primary)', fontFamily: "'Space Grotesk', sans-serif", fontSize: '1.45rem', fontWeight: 800 }}>{value}</div>
  </div>
);

const STATUS_BADGES = {
  PENDING:   { bg: 'rgba(236,72,153,0.15)', border: 'rgba(236,72,153,0.4)', color: '#f472b6', text: '⏳ Pending Approval' },
  APPROVED:  { bg: 'rgba(245,158,11,0.15)', border: 'rgba(245,158,11,0.4)', color: '#fbbf24', text: '💳 Awaiting Escrow Payment' },
  ACTIVE:    { bg: 'rgba(16,185,129,0.15)', border: 'rgba(16,185,129,0.4)', color: '#34d399', text: '🔒 Active · Escrow Held' },
  OVERDUE:   { bg: 'rgba(244,63,94,0.15)',  border: 'rgba(244,63,94,0.4)',  color: '#fb7185', text: '⏰ Overdue · Escrow Held' },
  RETURNED:  { bg: 'rgba(6,182,212,0.15)',  border: 'rgba(6,182,212,0.4)',  color: '#22d3ee', text: '✅ Returned · Settled' },
  DISPUTED:  { bg: 'rgba(239,68,68,0.15)',  border: 'rgba(239,68,68,0.4)',  color: '#f87171', text: '⚠️ Disputed' },
  REJECTED:  { bg: 'rgba(148,163,184,0.12)', border: 'rgba(148,163,184,0.3)', color: '#94a3b8', text: '✕ Declined' },
  CANCELLED: { bg: 'rgba(148,163,184,0.12)', border: 'rgba(148,163,184,0.3)', color: '#94a3b8', text: '✕ Cancelled' },
};

const DashboardPage = ({ onNavigate }) => {
  const {
    currentUser,
    updateUserProfile,
    listings,
    updateListing,
    deleteListing,
    incomingRequests,
    myBorrows,
    paymentsHistory,
    paymentSummary,
    approveRequest,
    rejectRequest,
    cancelRequest,
    releaseEscrow,
    claimEscrow,
    settleEscrow,
    submitReview,
    escrowBalance,
    addToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState('incoming');
  const [processingId, setProcessingId] = useState(null);
  const [selectedPaymentReq, setSelectedPaymentReq] = useState(null);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [chatRequest, setChatRequest] = useState(null);

  // Profile edit
  const [isEditingName, setIsEditingName] = useState(false);
  const [newNameInput, setNewNameInput] = useState('');

  // Damage claim / settle inline modal state
  const [claimModalReq, setClaimModalReq] = useState(null);
  const [claimReason, setClaimReason] = useState('');
  const [claimAmount, setClaimAmount] = useState('');

  const [settleModalReq, setSettleModalReq] = useState(null);
  const [settleDeduction, setSettleDeduction] = useState('0');
  const [settleNote, setSettleNote] = useState('');

  // Review modal state
  const [reviewModalReq, setReviewModalReq] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  if (!currentUser) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', paddingTop: '80px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
        <div style={{
          maxWidth: '440px', width: '100%', textAlign: 'center', padding: '2.5rem 2rem',
          background: 'var(--bg-card)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '22px',
        }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📊</div>
          <h2 style={{ fontFamily: "'Space Grotesk', sans-serif", color: '#f1f5f9', marginBottom: '0.6rem' }}>
            Sign in to open Dashboard
          </h2>
          <p style={{ color: '#94a3b8', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '1.75rem' }}>
            Manage your lent items, approve borrow requests, pay into escrow, and view receipts.
          </p>
          <button
            onClick={() => onNavigate('login')}
            style={{
              padding: '0.85rem 1.75rem', borderRadius: '12px',
              background: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
              color: '#fff', fontWeight: 700, border: 'none', cursor: 'pointer',
            }}
          >Sign In / Register →</button>
        </div>
      </div>
    );
  }

  const myListings = listings.filter(
    (l) => String(l.lenderId) === String(currentUser._id) || l.lender === 'You'
  );

  const pendingIncoming = incomingRequests.filter((r) => r.status === 'PENDING');
  const approvedBorrowsCount = myBorrows.filter((r) => r.status === 'APPROVED').length;

  const tabStyle = (tab) => ({
    padding: '0.55rem 1.1rem',
    borderRadius: '9999px',
    border: activeTab === tab ? '1px solid rgba(139,92,246,0.4)' : '1px solid transparent',
    background: activeTab === tab ? 'rgba(139,92,246,0.15)' : 'transparent',
    color: activeTab === tab ? '#c4b5fd' : 'var(--text-secondary)',
    fontWeight: 600,
    fontSize: '0.85rem',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    fontFamily: 'Inter, sans-serif',
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    whiteSpace: 'nowrap',
  });

  const handleAction = async (id, fn) => {
    setProcessingId(id);
    try {
      await fn();
    } catch (err) {
      addToast(err.message || 'Action failed', 'error');
    } finally {
      setProcessingId(null);
    }
  };

  const handleReleaseDeposit = (id) => {
    if (!window.confirm('Confirm item returned safely? The full security deposit will be released back to the borrower.')) {
      return;
    }
    handleAction(id, () => releaseEscrow(id));
  };

  const submitClaim = async (e) => {
    e.preventDefault();
    if (!claimModalReq || !claimReason.trim()) return;
    const reqId = claimModalReq._id || claimModalReq.id;
    await handleAction(reqId, () =>
      claimEscrow({
        requestId: reqId,
        reason: claimReason.trim(),
        deductionAmount: Number(claimAmount) || claimModalReq.depositAmount,
      })
    );
    setClaimModalReq(null);
    setClaimReason('');
    setClaimAmount('');
  };

  const submitSettle = async (e) => {
    e.preventDefault();
    if (!settleModalReq) return;
    const reqId = settleModalReq._id || settleModalReq.id;
    await handleAction(reqId, () =>
      settleEscrow({
        requestId: reqId,
        deductionAmount: Number(settleDeduction) || 0,
        note: settleNote.trim(),
      })
    );
    setSettleModalReq(null);
    setSettleDeduction('0');
    setSettleNote('');
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewModalReq) return;
    const reqId = reviewModalReq._id || reviewModalReq.id;
    await handleAction(reqId, () =>
      submitReview({
        requestId: reqId,
        rating: reviewRating,
        comment: reviewComment.trim(),
      })
    );
    setReviewModalReq(null);
    setReviewRating(5);
    setReviewComment('');
  };

  const handleSaveName = async (e) => {
    e.preventDefault();
    if (!newNameInput.trim()) return;
    try {
      await updateUserProfile({ name: newNameInput.trim() });
      setIsEditingName(false);
    } catch (err) {
      addToast(err.message || 'Could not update name', 'error');
    }
  };

  const userName = currentUser.name || 'CirculateX Member';
  const userInitial = userName.charAt(0).toUpperCase();

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', paddingTop: '80px' }}>
      <div style={{ maxWidth: '920px', margin: '0 auto', padding: '2rem 1.5rem 5rem' }}>
        <button
          onClick={() => onNavigate('main')}
          style={{
            background: 'none', border: 'none', color: 'var(--text-secondary)',
            cursor: 'pointer', marginBottom: '1.5rem', fontSize: '0.88rem',
            display: 'flex', alignItems: 'center', gap: '0.35rem',
          }}
        >← Back to Marketplace</button>

        {/* Profile Header */}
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
                      color: 'var(--text-primary)', fontSize: '1.05rem', fontWeight: 600, outline: 'none',
                    }}
                  />
                  <button type="submit" style={{
                    background: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
                    border: 'none', color: '#fff', borderRadius: '8px',
                    padding: '0.4rem 0.9rem', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer',
                  }}>Save</button>
                  <button type="button" onClick={() => setIsEditingName(false)} style={{
                    background: 'transparent', border: '1px solid rgba(255,255,255,0.12)',
                    color: 'var(--text-secondary)', borderRadius: '8px',
                    padding: '0.4rem 0.7rem', fontSize: '0.82rem', cursor: 'pointer',
                  }}>Cancel</button>
                </form>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <h1 style={{
                    fontFamily: "'Space Grotesk', sans-serif",
                    fontSize: '1.6rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0,
                  }}>{userName}</h1>
                  <button
                    onClick={() => { setNewNameInput(userName); setIsEditingName(true); }}
                    style={{
                      background: 'rgba(139,92,246,0.1)', border: '1px solid rgba(139,92,246,0.25)',
                      color: '#c4b5fd', borderRadius: '6px', padding: '0.2rem 0.55rem',
                      fontSize: '0.7rem', cursor: 'pointer', fontWeight: 600,
                    }}
                  >✏️ Edit</button>
                </div>
              )}
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.84rem', margin: '0.2rem 0 0' }}>
                {currentUser.phone ? `+91 ${currentUser.phone}` : currentUser.email}
                {currentUser.location ? ` · ${currentUser.location}` : ''}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.65rem' }}>
            <button
              onClick={() => setActiveTab('escrow')}
              style={{
                padding: '0.6rem 1rem', borderRadius: '10px',
                background: 'rgba(6,182,212,0.1)', border: '1px solid rgba(6,182,212,0.25)',
                color: '#67e8f9', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer',
              }}
            >🔒 ₹{escrowBalance.toLocaleString()}</button>
            <button
              onClick={() => onNavigate('lend')}
              style={{
                padding: '0.6rem 1.15rem', borderRadius: '10px',
                background: 'linear-gradient(135deg, #10b981, #059669)',
                color: '#fff', border: 'none', fontWeight: 700, fontSize: '0.82rem',
                cursor: 'pointer', boxShadow: '0 0 18px rgba(16,185,129,0.3)',
              }}
            >+ List Item</button>
          </div>
        </div>

        {/* Real Stats Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
          gap: '0.75rem', marginBottom: '2rem',
        }}>
          <StatCard icon="📬" label="Incoming Requests" value={incomingRequests.length} accent="#ec4899" />
          <StatCard icon="🔒" label="Escrow Held" value={`₹${escrowBalance.toLocaleString()}`} accent="#06b6d4" />
          <StatCard icon="📥" label="My Borrows" value={myBorrows.length} accent="#a78bfa" />
          <StatCard icon="💰" label="Earned Payouts" value={`₹${(paymentSummary.totalLenderEarnings || 0).toLocaleString()}`} accent="#fbbf24" />
        </div>

        {/* Tabs */}
        <div style={{
          display: 'flex', gap: '0.25rem', marginBottom: '1.5rem',
          borderBottom: '1px solid rgba(139,92,246,0.12)',
          paddingBottom: '0.35rem', overflowX: 'auto',
        }}>
          <button style={tabStyle('incoming')} onClick={() => setActiveTab('incoming')}>
            📬 Incoming ({incomingRequests.length})
            {pendingIncoming.length > 0 && (
              <span style={{ background: '#ec4899', color: '#fff', fontSize: '0.65rem', padding: '2px 6px', borderRadius: '100px', fontWeight: 800 }}>
                {pendingIncoming.length} NEW
              </span>
            )}
          </button>
          <button style={tabStyle('listings')} onClick={() => setActiveTab('listings')}>
            📤 My Listings ({myListings.length})
          </button>
          <button style={tabStyle('borrows')} onClick={() => setActiveTab('borrows')}>
            📥 My Borrows ({myBorrows.length})
            {approvedBorrowsCount > 0 && (
              <span style={{ background: '#f59e0b', color: '#0d1117', fontSize: '0.65rem', padding: '2px 6px', borderRadius: '100px', fontWeight: 800 }}>
                {approvedBorrowsCount} PAY
              </span>
            )}
          </button>
          <button style={tabStyle('escrow')} onClick={() => setActiveTab('escrow')}>
            🔒 Escrow & Payments ({paymentsHistory.length})
          </button>
        </div>

        {/* TAB 1: INCOMING REQUESTS */}
        {activeTab === 'incoming' && (
          <div>
            {incomingRequests.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3.5rem 1rem', background: 'var(--bg-card)', borderRadius: '18px', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div style={{ fontSize: '3rem', marginBottom: '0.85rem' }}>📬</div>
                <h3 style={{ color: 'var(--text-primary)', margin: '0 0 0.5rem', fontFamily: "'Space Grotesk', sans-serif" }}>No Incoming Requests Yet</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', maxWidth: '400px', margin: '0 auto 1.5rem' }}>
                  When members request your listed items, you can approve or decline them right here.
                </p>
                <button
                  onClick={() => onNavigate('lend')}
                  style={{
                    padding: '0.75rem 1.5rem', borderRadius: '12px',
                    background: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
                    color: '#fff', fontWeight: 700, border: 'none', cursor: 'pointer',
                  }}
                >List an Item</button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {incomingRequests.map((req) => {
                  const reqId = req._id || req.id;
                  const itemTitle = req.listingId?.title || 'Listed Item';
                  const borrowerName = req.borrowerId?.name || 'Borrower';
                  const borrowerPhone = req.borrowerId?.phone;
                  const badge = STATUS_BADGES[req.status] || STATUS_BADGES.PENDING;
                  const isPending = req.status === 'PENDING';
                  const isApproved = req.status === 'APPROVED';
                  const isActive = req.status === 'ACTIVE' || req.status === 'OVERDUE';
                  const isDisputed = req.status === 'DISPUTED';

                  return (
                    <div key={reqId} style={{
                      background: 'var(--bg-card)',
                      border: isPending ? '1px solid rgba(236,72,153,0.35)' : isActive ? '1px solid rgba(16,185,129,0.3)' : '1px solid rgba(255,255,255,0.07)',
                      borderRadius: '18px', padding: '1.25rem',
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <div>
                          <div style={{ color: '#a78bfa', fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase' }}>Borrow Request</div>
                          <div style={{ color: '#f1f5f9', fontWeight: 700, fontSize: '1.1rem', fontFamily: "'Space Grotesk', sans-serif" }}>
                            {itemTitle}
                          </div>
                        </div>

                        <div style={{
                          padding: '0.3rem 0.8rem', borderRadius: '100px',
                          background: badge.bg, border: `1px solid ${badge.border}`,
                          color: badge.color, fontSize: '0.74rem', fontWeight: 700,
                        }}>{badge.text}</div>
                      </div>

                      <div style={{
                        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                        gap: '0.75rem', background: 'rgba(255,255,255,0.025)',
                        borderRadius: '12px', padding: '0.85rem', marginBottom: '0.75rem',
                      }}>
                        <div>
                          <div style={{ color: '#94a3b8', fontSize: '0.72rem', fontWeight: 600 }}>Borrower</div>
                          <div style={{ color: '#f1f5f9', fontWeight: 600, fontSize: '0.9rem' }}>{borrowerName}</div>
                          {borrowerPhone && <div style={{ color: '#22d3ee', fontSize: '0.76rem' }}>+91 {borrowerPhone}</div>}
                        </div>
                        <div>
                          <div style={{ color: '#94a3b8', fontSize: '0.72rem', fontWeight: 600 }}>Duration</div>
                          <div style={{ color: '#f1f5f9', fontSize: '0.84rem' }}>
                            {new Date(req.startDate).toLocaleDateString('en-IN')} → {new Date(req.endDate).toLocaleDateString('en-IN')}
                          </div>
                          <div style={{ color: '#a78bfa', fontSize: '0.75rem', fontWeight: 600 }}>{req.totalDays} day(s)</div>
                        </div>
                        <div>
                          <div style={{ color: '#94a3b8', fontSize: '0.72rem', fontWeight: 600 }}>Rental & Escrow</div>
                          <div style={{ color: '#10b981', fontWeight: 800, fontFamily: "'Space Grotesk', sans-serif", fontSize: '1.05rem' }}>
                            ₹{(req.totalCost || 0).toLocaleString()}
                          </div>
                          <div style={{ color: '#22d3ee', fontSize: '0.75rem' }}>🔒 ₹{(req.depositAmount || 0).toLocaleString()} deposit</div>
                        </div>
                      </div>

                      {req.message && (
                        <div style={{
                          padding: '0.7rem 0.9rem', borderRadius: '10px',
                          background: 'rgba(139,92,246,0.06)', border: '1px dashed rgba(139,92,246,0.25)',
                          color: '#cbd5e1', fontSize: '0.84rem', marginBottom: '0.9rem',
                        }}>
                          💬 <em>"{req.message}"</em>
                        </div>
                      )}

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem', paddingTop: '0.4rem' }}>
                        <button
                          onClick={() => setChatRequest(req)}
                          style={{
                            padding: '0.5rem 0.9rem', borderRadius: '8px',
                            background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)',
                            color: '#cbd5e1', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer',
                          }}
                        >💬 Chat</button>

                        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                          {isPending && (
                            <>
                              <button
                                onClick={() => handleAction(reqId, () => rejectRequest(reqId))}
                                disabled={processingId === reqId}
                                style={{
                                  padding: '0.55rem 1.1rem', borderRadius: '10px',
                                  background: 'rgba(244,63,94,0.1)', border: '1px solid rgba(244,63,94,0.3)',
                                  color: '#f43f5e', fontWeight: 600, fontSize: '0.84rem', cursor: 'pointer',
                                }}
                              >Decline</button>
                              <button
                                onClick={() => handleAction(reqId, () => approveRequest(reqId))}
                                disabled={processingId === reqId}
                                style={{
                                  padding: '0.55rem 1.35rem', borderRadius: '10px',
                                  background: 'linear-gradient(135deg, #10b981, #059669)',
                                  color: '#fff', fontWeight: 700, fontSize: '0.84rem', border: 'none', cursor: 'pointer',
                                }}
                              >{processingId === reqId ? 'Accepting...' : '✅ Accept Request'}</button>
                            </>
                          )}

                          {isApproved && (
                            <span style={{ color: '#fbbf24', fontSize: '0.8rem', fontWeight: 600, alignSelf: 'center' }}>
                              Waiting for borrower to pay into escrow...
                            </span>
                          )}

                          {isActive && (
                            <>
                              <button
                                onClick={() => {
                                  setClaimModalReq(req);
                                  setClaimAmount(String(req.depositAmount || 0));
                                }}
                                style={{
                                  padding: '0.55rem 1rem', borderRadius: '8px',
                                  background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.3)',
                                  color: '#f87171', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer',
                                }}
                              >⚠️ Report Damage</button>
                              <button
                                onClick={() => handleReleaseDeposit(reqId)}
                                disabled={processingId === reqId}
                                style={{
                                  padding: '0.55rem 1.2rem', borderRadius: '8px',
                                  background: 'linear-gradient(135deg, #06b6d4, #0891b2)',
                                  color: '#fff', fontWeight: 700, fontSize: '0.8rem', border: 'none', cursor: 'pointer',
                                }}
                              >{processingId === reqId ? 'Releasing...' : '💸 Confirm Return · Release Escrow'}</button>
                            </>
                          )}

                          {isDisputed && (
                            <button
                              onClick={() => {
                                setSettleModalReq(req);
                                setSettleDeduction('0');
                                setSettleNote('');
                              }}
                              style={{
                                padding: '0.55rem 1.15rem', borderRadius: '8px',
                                background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                                color: '#0d1117', fontWeight: 700, fontSize: '0.8rem', border: 'none', cursor: 'pointer',
                              }}
                            >⚖️ Settle Escrow Dispute</button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: MY LISTINGS */}
        {activeTab === 'listings' && (
          <div>
            {myListings.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3.5rem 1rem', background: 'var(--bg-card)', borderRadius: '18px', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div style={{ fontSize: '3rem', marginBottom: '0.85rem' }}>📦</div>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>You haven't listed any items yet.</p>
                <button
                  onClick={() => onNavigate('lend')}
                  style={{
                    padding: '0.75rem 1.5rem', borderRadius: '12px',
                    background: 'linear-gradient(135deg, #10b981, #059669)',
                    color: '#fff', fontWeight: 700, border: 'none', cursor: 'pointer',
                  }}
                >+ List Your First Item</button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {myListings.map((item) => (
                  <div key={item.id} style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem',
                    background: 'var(--bg-card)', border: '1px solid rgba(255,255,255,0.07)',
                    borderRadius: '16px', padding: '1rem', flexWrap: 'wrap',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', minWidth: 0, flex: 1 }}>
                      <div style={{
                        width: '50px', height: '50px', borderRadius: '12px', flexShrink: 0,
                        background: item.imageBg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.45rem',
                      }}>{item.imageEmoji}</div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: '0.95rem', fontFamily: "'Space Grotesk', sans-serif" }}>
                          {item.title}
                        </div>
                        <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem' }}>
                          {item.category} · ₹{item.pricePerDay}/day · ₹{item.deposit.toLocaleString()} deposit · {item.totalLends} lends
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <button
                        onClick={() => handleAction(item.id, () => updateListing(item.id, { available: !item.available }))}
                        style={{
                          padding: '0.35rem 0.75rem', borderRadius: '9999px',
                          background: item.available ? 'rgba(16,185,129,0.15)' : 'rgba(244,63,94,0.15)',
                          border: `1px solid ${item.available ? 'rgba(16,185,129,0.4)' : 'rgba(244,63,94,0.4)'}`,
                          color: item.available ? '#6ee7b7' : '#fca5a5',
                          fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer',
                        }}
                      >
                        {item.available ? '● Available' : '● Paused / On Loan'}
                      </button>

                      <button
                        onClick={() => {
                          if (window.confirm(`Delete "${item.title}"?`)) {
                            handleAction(item.id, () => deleteListing(item.id));
                          }
                        }}
                        style={{
                          padding: '0.35rem 0.7rem', borderRadius: '8px',
                          background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)',
                          color: '#f87171', fontSize: '0.74rem', fontWeight: 600, cursor: 'pointer',
                        }}
                      >Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: MY BORROWS */}
        {activeTab === 'borrows' && (
          <div>
            {myBorrows.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3.5rem 1rem', background: 'var(--bg-card)', borderRadius: '18px', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div style={{ fontSize: '3rem', marginBottom: '0.85rem' }}>📥</div>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>You haven't requested to borrow anything yet.</p>
                <button
                  onClick={() => onNavigate('main')}
                  style={{
                    padding: '0.75rem 1.5rem', borderRadius: '12px',
                    background: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
                    color: '#fff', fontWeight: 700, border: 'none', cursor: 'pointer',
                  }}
                >Browse Marketplace</button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                {myBorrows.map((borrow) => {
                  const bId = borrow._id || borrow.id;
                  const itemTitle = borrow.listingId?.title || 'Borrowed Item';
                  const lenderName = borrow.lenderId?.name || 'Lender';
                  const badge = STATUS_BADGES[borrow.status] || STATUS_BADGES.PENDING;
                  const isApproved = borrow.status === 'APPROVED';
                  const isPending = borrow.status === 'PENDING';
                  const isReturned = borrow.status === 'RETURNED';
                  const deposit = borrow.depositAmount ?? 0;
                  const totalDue = (borrow.totalCost || 0) + deposit + (borrow.platformFee ?? 49);

                  return (
                    <div key={bId} style={{
                      background: 'var(--bg-card)',
                      border: isApproved ? '1px solid rgba(245,158,11,0.4)' : '1px solid rgba(139,92,246,0.18)',
                      borderRadius: '16px', padding: '1.25rem',
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.9rem', flexWrap: 'wrap', gap: '0.6rem' }}>
                        <div>
                          <div style={{ color: '#f1f5f9', fontWeight: 700, fontSize: '1.05rem', fontFamily: "'Space Grotesk', sans-serif" }}>
                            {itemTitle}
                          </div>
                          <div style={{ color: '#94a3b8', fontSize: '0.8rem', marginTop: '0.15rem' }}>
                            Lender: {lenderName} · {borrow.totalDays} day(s) ({new Date(borrow.startDate).toLocaleDateString('en-IN')} – {new Date(borrow.endDate).toLocaleDateString('en-IN')})
                          </div>
                        </div>

                        <div style={{
                          padding: '0.3rem 0.8rem', borderRadius: '100px',
                          background: badge.bg, border: `1px solid ${badge.border}`,
                          color: badge.color, fontSize: '0.74rem', fontWeight: 700,
                        }}>{badge.text}</div>
                      </div>

                      <div style={{
                        padding: '0.75rem 1rem', borderRadius: '10px',
                        background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.06)',
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem',
                      }}>
                        <div style={{ fontSize: '0.84rem', color: '#cbd5e1' }}>
                          Rental: <strong style={{ color: '#10b981' }}>₹{(borrow.totalCost || 0).toLocaleString()}</strong>
                          {' · '}Deposit: <strong style={{ color: '#22d3ee' }}>₹{deposit.toLocaleString()}</strong>
                        </div>

                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <button
                            onClick={() => setChatRequest(borrow)}
                            style={{
                              background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)',
                              color: '#cbd5e1', borderRadius: '8px', padding: '0.45rem 0.85rem',
                              fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer',
                            }}
                          >💬 Chat</button>

                          {(isPending || isApproved) && (
                            <button
                              onClick={() => handleAction(bId, () => cancelRequest(bId))}
                              disabled={processingId === bId}
                              style={{
                                background: 'rgba(244,63,94,0.1)', border: '1px solid rgba(244,63,94,0.3)',
                                color: '#f43f5e', borderRadius: '8px', padding: '0.45rem 0.85rem',
                                fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer',
                              }}
                            >Cancel</button>
                          )}

                          {isApproved && (
                            <button
                              onClick={() => setSelectedPaymentReq(borrow)}
                              style={{
                                background: 'linear-gradient(135deg, #10b981, #059669)',
                                border: 'none', color: '#fff', borderRadius: '8px',
                                padding: '0.45rem 1.05rem', fontSize: '0.8rem', fontWeight: 700,
                                cursor: 'pointer', boxShadow: '0 0 16px rgba(16,185,129,0.35)',
                              }}
                            >💳 Pay ₹{totalDue.toLocaleString()} & Lock Escrow</button>
                          )}

                          {isReturned && (
                            <button
                              onClick={() => {
                                setReviewModalReq(borrow);
                                setReviewRating(5);
                                setReviewComment('');
                              }}
                              style={{
                                background: 'rgba(251,191,36,0.15)', border: '1px solid rgba(251,191,36,0.35)',
                                color: '#fbbf24', borderRadius: '8px', padding: '0.45rem 0.9rem',
                                fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer',
                              }}
                            >⭐ Leave Review</button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: ESCROW & PAYMENTS */}
        {activeTab === 'escrow' && (
          <div>
            <div style={{
              background: 'linear-gradient(135deg, rgba(6,182,212,0.12), rgba(139,92,246,0.12))',
              border: '1px solid rgba(6,182,212,0.3)',
              borderRadius: '20px', padding: '2rem', marginBottom: '1.5rem',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <span style={{ color: '#67e8f9', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  CirculateX Escrow Vault
                </span>
                <span style={{
                  background: 'rgba(16,185,129,0.2)', border: '1px solid rgba(16,185,129,0.4)',
                  color: '#10b981', padding: '0.2rem 0.65rem', borderRadius: '100px', fontSize: '0.7rem', fontWeight: 800,
                }}>🛡️ Escrow Protected</span>
              </div>

              <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '2.5rem', fontWeight: 900, color: '#f1f5f9' }}>
                ₹{escrowBalance.toLocaleString()}
              </div>
              <div style={{ color: '#94a3b8', fontSize: '0.85rem', marginTop: '0.35rem' }}>
                Currently locked across {paymentSummary.activeEscrowsCount || 0} active escrow transaction(s).
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.75rem', marginBottom: '2rem' }}>
              <div style={{ background: 'var(--bg-card)', border: '1px solid rgba(139,92,246,0.12)', padding: '1rem', borderRadius: '14px' }}>
                <div style={{ color: '#94a3b8', fontSize: '0.72rem', textTransform: 'uppercase', fontWeight: 600 }}>My Locked Deposits</div>
                <div style={{ color: '#06b6d4', fontSize: '1.3rem', fontWeight: 800, marginTop: '4px', fontFamily: "'Space Grotesk', sans-serif" }}>
                  ₹{(paymentSummary.heldAsBorrower || 0).toLocaleString()}
                </div>
              </div>
              <div style={{ background: 'var(--bg-card)', border: '1px solid rgba(139,92,246,0.12)', padding: '1rem', borderRadius: '14px' }}>
                <div style={{ color: '#94a3b8', fontSize: '0.72rem', textTransform: 'uppercase', fontWeight: 600 }}>Total Refunded</div>
                <div style={{ color: '#10b981', fontSize: '1.3rem', fontWeight: 800, marginTop: '4px', fontFamily: "'Space Grotesk', sans-serif" }}>
                  ₹{(paymentSummary.totalReleasedRefunds || 0).toLocaleString()}
                </div>
              </div>
              <div style={{ background: 'var(--bg-card)', border: '1px solid rgba(139,92,246,0.12)', padding: '1rem', borderRadius: '14px' }}>
                <div style={{ color: '#94a3b8', fontSize: '0.72rem', textTransform: 'uppercase', fontWeight: 600 }}>Released Payouts</div>
                <div style={{ color: '#fbbf24', fontSize: '1.3rem', fontWeight: 800, marginTop: '4px', fontFamily: "'Space Grotesk', sans-serif" }}>
                  ₹{(paymentSummary.totalLenderEarnings || 0).toLocaleString()}
                </div>
              </div>
              <div style={{ background: 'var(--bg-card)', border: '1px solid rgba(139,92,246,0.12)', padding: '1rem', borderRadius: '14px' }}>
                <div style={{ color: '#94a3b8', fontSize: '0.72rem', textTransform: 'uppercase', fontWeight: 600 }}>Pending Payouts</div>
                <div style={{ color: '#a78bfa', fontSize: '1.3rem', fontWeight: 800, marginTop: '4px', fontFamily: "'Space Grotesk', sans-serif" }}>
                  ₹{(paymentSummary.pendingLenderEarnings || 0).toLocaleString()}
                </div>
              </div>
            </div>

            <h3 style={{ color: '#f1f5f9', fontSize: '1.1rem', marginBottom: '1rem', fontFamily: "'Space Grotesk', sans-serif" }}>
              Payment & Escrow Ledger
            </h3>

            {paymentsHistory.length === 0 ? (
              <div style={{
                background: 'var(--bg-card)', border: '1px solid rgba(139,92,246,0.1)',
                padding: '2rem', borderRadius: '14px', textAlign: 'center', color: '#94a3b8',
              }}>
                <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🧾</div>
                No payment transactions yet. Complete a borrow checkout to see receipts here.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {paymentsHistory.map((p) => {
                  const pId = p.paymentId || p._id;
                  const itemTitle = p.listingId?.title || 'Rental Item';
                  const isReleased = p.escrowStatus === 'RELEASED' || p.escrowStatus === 'REFUNDED';
                  const isDisputed = p.escrowStatus === 'DISPUTED';

                  return (
                    <div key={pId} style={{
                      background: 'var(--bg-card)', border: '1px solid rgba(139,92,246,0.12)',
                      borderRadius: '12px', padding: '1rem',
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem',
                    }}>
                      <div>
                        <div style={{ color: '#f1f5f9', fontWeight: 700, fontSize: '0.95rem' }}>{itemTitle}</div>
                        <div style={{ color: '#94a3b8', fontSize: '0.75rem', marginTop: '2px' }}>
                          Ref: <span style={{ color: '#22d3ee', fontFamily: 'monospace' }}>{p.paymentId}</span> · via {p.method}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ color: '#10b981', fontWeight: 800, fontSize: '1.05rem', fontFamily: "'Space Grotesk', sans-serif" }}>
                            ₹{(p.totalAmount || 0).toLocaleString()}
                          </div>
                          <div style={{ color: isDisputed ? '#f87171' : isReleased ? '#10b981' : '#22d3ee', fontSize: '0.72rem', fontWeight: 600 }}>
                            {isDisputed ? '⚠️ Disputed' : isReleased ? '💸 Deposit Released' : '🔒 Escrow Held'}
                          </div>
                        </div>

                        <button
                          onClick={() => setSelectedReceipt(p)}
                          style={{
                            background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.15)',
                            color: '#cbd5e1', borderRadius: '8px', padding: '0.4rem 0.8rem',
                            fontSize: '0.78rem', cursor: 'pointer',
                          }}
                        >🧾 Receipt</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Payment Modal */}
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

      {/* Receipt Modal */}
      {selectedReceipt && (
        <ReceiptModal
          payment={selectedReceipt}
          isOpen={!!selectedReceipt}
          onClose={() => setSelectedReceipt(null)}
        />
      )}

      {/* Real-time Chat Modal */}
      {chatRequest && (
        <ChatModal
          request={chatRequest}
          isOpen={!!chatRequest}
          onClose={() => setChatRequest(null)}
        />
      )}

      {/* Damage Claim Modal */}
      {claimModalReq && (
        <div onClick={() => setClaimModalReq(null)} style={overlayStyle}>
          <form onClick={(e) => e.stopPropagation()} onSubmit={submitClaim} style={modalBoxStyle}>
            <h3 style={{ color: '#f1f5f9', fontFamily: "'Space Grotesk', sans-serif", marginBottom: '0.5rem' }}>
              ⚠️ Report Damage / Claim Deposit
            </h3>
            <p style={{ color: '#94a3b8', fontSize: '0.84rem', marginBottom: '1rem' }}>
              Item: <strong>{claimModalReq.listingId?.title}</strong> (Max deposit: ₹{claimModalReq.depositAmount?.toLocaleString()})
            </p>
            <label style={modalLabel}>Describe the issue *</label>
            <textarea
              required rows={3}
              value={claimReason}
              onChange={(e) => setClaimReason(e.target.value)}
              placeholder="Explain what was damaged or missing..."
              style={modalInput}
            />
            <label style={modalLabel}>Claimed Deduction (₹)</label>
            <input
              type="number" min="0" max={claimModalReq.depositAmount}
              value={claimAmount}
              onChange={(e) => setClaimAmount(e.target.value)}
              style={modalInput}
            />
            <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
              <button type="button" onClick={() => setClaimModalReq(null)} style={cancelBtn}>Cancel</button>
              <button type="submit" style={{ ...primaryBtn, background: 'linear-gradient(135deg, #ef4444, #dc2626)' }}>
                Submit Claim
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Settle Dispute Modal */}
      {settleModalReq && (
        <div onClick={() => setSettleModalReq(null)} style={overlayStyle}>
          <form onClick={(e) => e.stopPropagation()} onSubmit={submitSettle} style={modalBoxStyle}>
            <h3 style={{ color: '#f1f5f9', fontFamily: "'Space Grotesk', sans-serif", marginBottom: '0.5rem' }}>
              ⚖️ Settle Escrow Dispute
            </h3>
            <p style={{ color: '#94a3b8', fontSize: '0.84rem', marginBottom: '1rem' }}>
              Deposit held: ₹{settleModalReq.depositAmount?.toLocaleString()}. Any remaining balance is refunded to the borrower.
            </p>
            <label style={modalLabel}>Final Deduction Amount (₹)</label>
            <input
              type="number" min="0" max={settleModalReq.depositAmount}
              value={settleDeduction}
              onChange={(e) => setSettleDeduction(e.target.value)}
              style={modalInput}
            />
            <label style={modalLabel}>Settlement Note</label>
            <input
              type="text"
              value={settleNote}
              onChange={(e) => setSettleNote(e.target.value)}
              placeholder="e.g. Agreed partial repair deduction"
              style={modalInput}
            />
            <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
              <button type="button" onClick={() => setSettleModalReq(null)} style={cancelBtn}>Cancel</button>
              <button type="submit" style={primaryBtn}>Settle & Complete Return</button>
            </div>
          </form>
        </div>
      )}

      {/* Review Modal */}
      {reviewModalReq && (
        <div onClick={() => setReviewModalReq(null)} style={overlayStyle}>
          <form onClick={(e) => e.stopPropagation()} onSubmit={handleSubmitReview} style={modalBoxStyle}>
            <h3 style={{ color: '#f1f5f9', fontFamily: "'Space Grotesk', sans-serif", marginBottom: '0.5rem' }}>
              ⭐ Rate Your Experience
            </h3>
            <p style={{ color: '#94a3b8', fontSize: '0.84rem', marginBottom: '1rem' }}>
              {reviewModalReq.listingId?.title}
            </p>
            <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '1rem' }}>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setReviewRating(star)}
                  style={{
                    fontSize: '1.6rem', background: 'none', border: 'none', cursor: 'pointer',
                    color: star <= reviewRating ? '#fbbf24' : '#475569',
                  }}
                >★</button>
              ))}
            </div>
            <label style={modalLabel}>Comment (optional)</label>
            <textarea
              rows={3}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="How was the item condition and lender communication?"
              style={modalInput}
            />
            <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
              <button type="button" onClick={() => setReviewModalReq(null)} style={cancelBtn}>Cancel</button>
              <button type="submit" style={primaryBtn}>Submit Review</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

const overlayStyle = {
  position: 'fixed', inset: 0, zIndex: 1100,
  background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(8px)',
  display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem',
};

const modalBoxStyle = {
  background: '#161b27', border: '1px solid rgba(139,92,246,0.28)',
  borderRadius: '20px', padding: '1.5rem', width: '100%', maxWidth: '440px',
};

const modalLabel = {
  display: 'block', color: '#94a3b8', fontSize: '0.76rem',
  fontWeight: 600, marginBottom: '0.35rem', textTransform: 'uppercase',
};

const modalInput = {
  width: '100%', padding: '0.7rem 0.9rem', borderRadius: '10px',
  background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)',
  color: '#f1f5f9', fontSize: '0.88rem', marginBottom: '0.9rem', outline: 'none', boxSizing: 'border-box',
};

const cancelBtn = {
  padding: '0.6rem 1.1rem', borderRadius: '10px',
  background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)',
  color: '#cbd5e1', cursor: 'pointer', fontSize: '0.85rem',
};

const primaryBtn = {
  padding: '0.6rem 1.25rem', borderRadius: '10px',
  background: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
  border: 'none', color: '#fff', fontWeight: 700, cursor: 'pointer', fontSize: '0.85rem',
};

export default DashboardPage;
