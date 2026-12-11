import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { agentApi } from '../services/api';
import PaymentModal from '../components/PaymentModal';
import ReceiptModal from '../components/ReceiptModal';
import ChatModal from '../components/ChatModal';

const STATUS_BADGES = {
  PENDING:   { bg: '#fdf2f8', border: '#fbcfe8', color: '#be185d', text: '⏳ Pending Approval' },
  APPROVED:  { bg: '#fffbeb', border: '#fde68a', color: '#b45309', text: '💳 Awaiting Escrow Pay' },
  ACTIVE:    { bg: '#ecfdf5', border: '#a7f3d0', color: '#047857', text: '🔒 Active · Escrow Held' },
  OVERDUE:   { bg: '#fff1f2', border: '#fecdd3', color: '#be123c', text: '⏰ Overdue · Escrow Held' },
  RETURNED:  { bg: '#eff6ff', border: '#bfdbfe', color: '#1d4ed8', text: '✓ Returned · Settled' },
  DISPUTED:  { bg: '#fef2f2', border: '#fecaca', color: '#b91c1c', text: '⚠️ Disputed' },
  REJECTED:  { bg: '#f1f5f9', border: '#cbd5e1', color: '#475569', text: '✕ Declined' },
  CANCELLED: { bg: '#f1f5f9', border: '#cbd5e1', color: '#475569', text: '✕ Cancelled' },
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

  const [isEditingName, setIsEditingName] = useState(false);
  const [newNameInput, setNewNameInput] = useState('');

  const [claimModalReq, setClaimModalReq] = useState(null);
  const [claimReason, setClaimReason] = useState('');
  const [claimAmount, setClaimAmount] = useState('');

  const [settleModalReq, setSettleModalReq] = useState(null);
  const [settleDeduction, setSettleDeduction] = useState('0');
  const [settleNote, setSettleNote] = useState('');
  const [triageData, setTriageData] = useState(null);
  const [triageLoading, setTriageLoading] = useState(false);

  const [reviewModalReq, setReviewModalReq] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  if (!currentUser) {
    return (
      <div style={{ minHeight: '100vh', background: '#f6f8fc', paddingTop: '84px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
        <div className="fintech-card" style={{ maxWidth: '440px', width: '100%', textAlign: 'center', padding: '2.5rem 2rem' }}>
          <div style={{ fontSize: '3rem', marginBottom: '0.85rem' }}>📊</div>
          <h2 style={{ color: '#0f172a', marginBottom: '0.5rem' }}>Sign in to open Dashboard</h2>
          <p style={{ color: '#64748b', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '1.75rem' }}>
            Manage your lent items, approve borrow requests, lock escrow deposits, and view receipts.
          </p>
          <button onClick={() => onNavigate('login')} className="btn-primary-dark">Sign In / Register →</button>
        </div>
      </div>
    );
  }

  const myListings = listings.filter(
    (l) => String(l.lenderId) === String(currentUser._id) || l.lender === 'You'
  );
  const pendingIncoming = incomingRequests.filter((r) => r.status === 'PENDING');
  const approvedBorrowsCount = myBorrows.filter((r) => r.status === 'APPROVED').length;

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
    if (!window.confirm('Confirm item returned safely? The full security deposit will be released back to the borrower.')) return;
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
      submitReview({ requestId: reqId, rating: reviewRating, comment: reviewComment.trim() })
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

  const navItems = [
    { id: 'incoming', icon: '📬', label: 'Incoming', count: incomingRequests.length, alert: pendingIncoming.length },
    { id: 'borrows',  icon: '📥', label: 'My Borrows', count: myBorrows.length, alert: approvedBorrowsCount },
    { id: 'listings', icon: '📤', label: 'My Listings', count: myListings.length },
    { id: 'escrow',   icon: '🔒', label: 'Escrow & Ledger', count: paymentsHistory.length },
  ];

  return (
    <div style={{ minHeight: '100vh', background: '#f6f8fc', paddingTop: '84px', paddingBottom: '5rem' }}>
      <div style={{ maxWidth: '1160px', margin: '0 auto', padding: '1.25rem 1.25rem' }}>
        {/* Main Credix-style Dashboard Shell */}
        <div style={{
          background: '#ffffff',
          border: '1px solid rgba(15, 23, 42, 0.08)',
          borderRadius: '26px',
          boxShadow: '0 20px 60px rgba(15, 23, 42, 0.07)',
          overflow: 'hidden',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        }}>
          {/* Responsive layout wrapper via CSS grid: sidebar + main */}
          <div style={{ gridColumn: '1 / -1', display: 'flex', flexWrap: 'wrap' }}>
            {/* Sidebar Rail */}
            <aside style={{
              width: '240px',
              flexShrink: 0,
              flexGrow: 0,
              background: '#f8fafc',
              borderRight: '1px solid rgba(15, 23, 42, 0.06)',
              padding: '1.5rem 1rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '1.5rem',
            }}>
              <div>
                {/* User Identity */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0 0.35rem 1.25rem', borderBottom: '1px solid rgba(15,23,42,0.06)', marginBottom: '1.1rem' }}>
                  <div style={{
                    width: '40px', height: '40px', borderRadius: '12px',
                    background: 'linear-gradient(135deg, #2563eb, #0f172a)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: '#fff', fontWeight: 800, fontSize: '1rem', flexShrink: 0,
                  }}>{userInitial}</div>
                  <div style={{ minWidth: 0 }}>
                    {isEditingName ? (
                      <form onSubmit={handleSaveName} style={{ display: 'flex', gap: '0.25rem' }}>
                        <input
                          type="text" autoFocus value={newNameInput}
                          onChange={(e) => setNewNameInput(e.target.value)}
                          style={{ width: '110px', padding: '0.25rem 0.45rem', borderRadius: '6px', border: '1px solid #2563eb', fontSize: '0.8rem' }}
                        />
                        <button type="submit" style={{ background: '#0f172a', color: '#fff', border: 'none', borderRadius: '6px', padding: '0.2rem 0.45rem', fontSize: '0.72rem', cursor: 'pointer' }}>✓</button>
                      </form>
                    ) : (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.92rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {userName}
                        </div>
                        <button
                          onClick={() => { setNewNameInput(userName); setIsEditingName(true); }}
                          style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '0.72rem' }}
                          title="Edit name"
                        >✏️</button>
                      </div>
                    )}
                    <div style={{ color: '#64748b', fontSize: '0.72rem', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {currentUser.phone ? `+91 ${currentUser.phone}` : currentUser.email}
                    </div>
                  </div>
                </div>

                {/* Nav Links */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  {navItems.map((item) => {
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => setActiveTab(item.id)}
                        style={{
                          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                          padding: '0.65rem 0.8rem', borderRadius: '12px', border: 'none',
                          background: active ? '#ffffff' : 'transparent',
                          color: active ? '#0f172a' : '#64748b',
                          fontWeight: active ? 700 : 500, fontSize: '0.86rem',
                          cursor: 'pointer', textAlign: 'left',
                          boxShadow: active ? '0 2px 10px rgba(15,23,42,0.06)' : 'none',
                          transition: 'all 0.2s ease',
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                          <span>{item.icon}</span>
                          <span>{item.label}</span>
                        </span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                          {item.alert > 0 && (
                            <span style={{
                              background: '#2563eb', color: '#fff', fontSize: '0.64rem',
                              fontWeight: 800, padding: '1px 6px', borderRadius: '9999px',
                            }}>{item.alert}</span>
                          )}
                          <span style={{ color: '#94a3b8', fontSize: '0.74rem' }}>{item.count}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <button onClick={() => onNavigate('lend')} className="btn-primary-blue" style={{ width: '100%', padding: '0.68rem' }}>
                  + Lend an Item
                </button>
                <button
                  onClick={() => onNavigate('main')}
                  style={{
                    width: '100%', padding: '0.62rem', borderRadius: '10px',
                    background: '#ffffff', border: '1px solid rgba(15,23,42,0.1)',
                    color: '#334155', fontWeight: 600, fontSize: '0.82rem', cursor: 'pointer',
                  }}
                >Browse Marketplace</button>
              </div>
            </aside>

            {/* Main Dashboard Content Area */}
            <main style={{ flex: '1 1 520px', padding: '1.65rem' }}>
              {/* Top Credix-style 3-Card Financial Overview */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: '1rem',
                marginBottom: '1.75rem',
              }}>
                {/* Blue Escrow Card */}
                <div style={{
                  borderRadius: '18px', padding: '1.25rem', color: '#ffffff',
                  background: 'linear-gradient(135deg, #2563eb 0%, #3b82f6 55%, #60a5fa 100%)',
                  boxShadow: '0 14px 32px rgba(37, 99, 235, 0.25)',
                  display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: '136px',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.76rem', fontWeight: 600, opacity: 0.92 }}>Escrow Vault Held</span>
                    <span style={{ fontSize: '0.68rem', background: 'rgba(255,255,255,0.22)', padding: '2px 8px', borderRadius: '9999px', fontWeight: 700 }}>
                      {paymentSummary.activeEscrowsCount || 0} Active
                    </span>
                  </div>
                  <div>
                    <div style={{ fontSize: '1.75rem', fontWeight: 800, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                      ₹{escrowBalance.toLocaleString()}
                    </div>
                    <div style={{ fontSize: '0.74rem', opacity: 0.88, marginTop: '0.15rem' }}>
                      Locked deposits protected until safe return
                    </div>
                  </div>
                </div>

                {/* Lender Payouts + Refunds */}
                <div style={{
                  borderRadius: '18px', padding: '1.15rem',
                  background: '#f8fafc', border: '1px solid rgba(15,23,42,0.06)',
                  display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
                }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569' }}>Payouts & Refunds</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem', marginTop: '0.5rem' }}>
                    <div style={{ background: '#ffffff', padding: '0.65rem', borderRadius: '12px', border: '1px solid rgba(15,23,42,0.05)' }}>
                      <div style={{ fontSize: '0.68rem', color: '#64748b' }}>Earned</div>
                      <div style={{ fontWeight: 800, color: '#059669', fontSize: '1rem' }}>
                        ₹{(paymentSummary.totalLenderEarnings || 0).toLocaleString()}
                      </div>
                    </div>
                    <div style={{ background: '#ffffff', padding: '0.65rem', borderRadius: '12px', border: '1px solid rgba(15,23,42,0.05)' }}>
                      <div style={{ fontSize: '0.68rem', color: '#64748b' }}>Refunded</div>
                      <div style={{ fontWeight: 800, color: '#2563eb', fontSize: '1rem' }}>
                        ₹{(paymentSummary.totalReleasedRefunds || 0).toLocaleString()}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Activity Sparkline */}
                <div style={{
                  borderRadius: '18px', padding: '1.15rem',
                  background: '#f8fafc', border: '1px solid rgba(15,23,42,0.06)',
                  display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569' }}>Pending Payouts</span>
                    <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#2563eb' }}>Live</span>
                  </div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a', fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                    ₹{(paymentSummary.pendingLenderEarnings || 0).toLocaleString()}
                  </div>
                  <svg viewBox="0 0 180 38" style={{ width: '100%', height: '36px' }}>
                    <path d="M 2 30 Q 32 10, 62 22 T 122 14 T 176 6" fill="none" stroke="#2563eb" strokeWidth="2.4" strokeLinecap="round" />
                  </svg>
                </div>
              </div>

              {/* TAB 1: INCOMING REQUESTS */}
              {activeTab === 'incoming' && (
                <div>
                  <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', marginBottom: '1rem' }}>
                    Incoming Borrow Requests
                  </h2>
                  {incomingRequests.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '3rem 1rem', background: '#f8fafc', borderRadius: '16px', border: '1px solid rgba(15,23,42,0.06)' }}>
                      <div style={{ fontSize: '2.5rem', marginBottom: '0.6rem' }}>📬</div>
                      <p style={{ color: '#64748b', fontSize: '0.9rem', marginBottom: '1.2rem' }}>
                        No borrow requests yet. List an item so nearby borrowers can request it.
                      </p>
                      <button onClick={() => onNavigate('lend')} className="btn-primary-dark">List an Item</button>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                      {incomingRequests.map((req) => {
                        const reqId = req._id || req.id;
                        const badge = STATUS_BADGES[req.status] || STATUS_BADGES.PENDING;
                        const isPending = req.status === 'PENDING';
                        const isApproved = req.status === 'APPROVED';
                        const isActive = req.status === 'ACTIVE' || req.status === 'OVERDUE';
                        const isDisputed = req.status === 'DISPUTED';

                        return (
                          <div key={reqId} style={{
                            background: '#f8fafc', border: '1px solid rgba(15,23,42,0.07)',
                            borderRadius: '16px', padding: '1.15rem',
                          }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                              <div>
                                <div style={{ color: '#0f172a', fontWeight: 700, fontSize: '1.02rem' }}>{req.listingId?.title || 'Listed Item'}</div>
                                <div style={{ color: '#64748b', fontSize: '0.8rem', marginTop: '0.15rem' }}>
                                  From <strong>{req.borrowerId?.name || 'Borrower'}</strong> · {req.totalDays} day(s) ({new Date(req.startDate).toLocaleDateString('en-IN')} – {new Date(req.endDate).toLocaleDateString('en-IN')})
                                </div>
                              </div>
                              <span style={{
                                padding: '0.26rem 0.72rem', borderRadius: '9999px',
                                background: badge.bg, border: `1px solid ${badge.border}`,
                                color: badge.color, fontSize: '0.73rem', fontWeight: 700,
                              }}>{badge.text}</span>
                            </div>

                            {req.message && (
                              <div style={{
                                padding: '0.6rem 0.85rem', borderRadius: '10px', background: '#ffffff',
                                border: '1px solid rgba(15,23,42,0.06)', color: '#475569', fontSize: '0.82rem', marginBottom: '0.8rem',
                              }}>
                                💬 "{req.message}"
                              </div>
                            )}

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
                              <div style={{ fontSize: '0.84rem', color: '#334155' }}>
                                Rental: <strong style={{ color: '#059669' }}>₹{(req.totalCost || 0).toLocaleString()}</strong>
                                {' · '}Escrow: <strong style={{ color: '#2563eb' }}>₹{(req.depositAmount || 0).toLocaleString()}</strong>
                              </div>

                              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                                <button
                                  onClick={() => setChatRequest(req)}
                                  style={{ padding: '0.45rem 0.85rem', borderRadius: '8px', background: '#ffffff', border: '1px solid rgba(15,23,42,0.12)', color: '#334155', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
                                >💬 Chat</button>

                                {isPending && (
                                  <>
                                    <button
                                      onClick={() => handleAction(reqId, () => rejectRequest(reqId))}
                                      disabled={processingId === reqId}
                                      style={{ padding: '0.45rem 0.9rem', borderRadius: '8px', background: '#fff1f2', border: '1px solid #fecdd3', color: '#be123c', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
                                    >Decline</button>
                                    <button
                                      onClick={() => handleAction(reqId, () => approveRequest(reqId))}
                                      disabled={processingId === reqId}
                                      className="btn-primary-blue"
                                      style={{ padding: '0.45rem 1rem', borderRadius: '8px', fontSize: '0.78rem' }}
                                    >{processingId === reqId ? 'Accepting...' : '✓ Accept'}</button>
                                  </>
                                )}

                                {isApproved && (
                                  <span style={{ color: '#b45309', fontSize: '0.78rem', fontWeight: 600, alignSelf: 'center' }}>
                                    Awaiting borrower escrow checkout
                                  </span>
                                )}

                                {isActive && (
                                  <>
                                    <button
                                      onClick={() => { setClaimModalReq(req); setClaimAmount(String(req.depositAmount || 0)); }}
                                      style={{ padding: '0.45rem 0.85rem', borderRadius: '8px', background: '#fff1f2', border: '1px solid #fecdd3', color: '#be123c', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
                                    >⚠️ Report Damage</button>
                                    <button
                                      onClick={() => handleReleaseDeposit(reqId)}
                                      disabled={processingId === reqId}
                                      className="btn-primary-dark"
                                      style={{ padding: '0.45rem 1rem', borderRadius: '8px', fontSize: '0.78rem' }}
                                    >{processingId === reqId ? 'Releasing...' : '✓ Confirm Return · Release Escrow'}</button>
                                  </>
                                )}

                                {isDisputed && (
                                  <button
                                    onClick={async () => {
                                      setSettleModalReq(req);
                                      setSettleDeduction('0');
                                      setSettleNote('');
                                      setTriageData(null);
                                      setTriageLoading(true);
                                      try {
                                        const res = await agentApi.triageDispute(reqId);
                                        if (res.data?.triage) {
                                          setTriageData(res.data.triage);
                                          setSettleDeduction(String(res.data.triage.suggestedDeduction ?? 0));
                                        }
                                      } catch {} finally {
                                        setTriageLoading(false);
                                      }
                                    }}
                                    style={{ padding: '0.45rem 0.95rem', borderRadius: '8px', background: '#fef3c7', border: '1px solid #fde68a', color: '#92400e', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}
                                  >Settle dispute</button>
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

              {/* TAB 2: MY BORROWS */}
              {activeTab === 'borrows' && (
                <div>
                  <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', marginBottom: '1rem' }}>
                    My Borrow Requests
                  </h2>
                  {myBorrows.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '3rem 1rem', background: '#f8fafc', borderRadius: '16px', border: '1px solid rgba(15,23,42,0.06)' }}>
                      <div style={{ fontSize: '2.5rem', marginBottom: '0.6rem' }}>📥</div>
                      <p style={{ color: '#64748b', fontSize: '0.9rem', marginBottom: '1.2rem' }}>You haven't requested to borrow anything yet.</p>
                      <button onClick={() => onNavigate('main')} className="btn-primary-dark">Browse Marketplace</button>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                      {myBorrows.map((borrow) => {
                        const bId = borrow._id || borrow.id;
                        const badge = STATUS_BADGES[borrow.status] || STATUS_BADGES.PENDING;
                        const isApproved = borrow.status === 'APPROVED';
                        const isPending = borrow.status === 'PENDING';
                        const isReturned = borrow.status === 'RETURNED';
                        const deposit = borrow.depositAmount ?? 0;
                        const totalDue = (borrow.totalCost || 0) + deposit + (borrow.platformFee ?? 49);

                        return (
                          <div key={bId} style={{
                            background: '#f8fafc', border: isApproved ? '1.5px solid #f59e0b' : '1px solid rgba(15,23,42,0.07)',
                            borderRadius: '16px', padding: '1.15rem',
                          }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                              <div>
                                <div style={{ color: '#0f172a', fontWeight: 700, fontSize: '1.02rem' }}>{borrow.listingId?.title || 'Borrowed Item'}</div>
                                <div style={{ color: '#64748b', fontSize: '0.8rem', marginTop: '0.15rem' }}>
                                  Lender: <strong>{borrow.lenderId?.name || 'Lender'}</strong> · {borrow.totalDays} day(s) ({new Date(borrow.startDate).toLocaleDateString('en-IN')} – {new Date(borrow.endDate).toLocaleDateString('en-IN')})
                                </div>
                              </div>
                              <span style={{
                                padding: '0.26rem 0.72rem', borderRadius: '9999px',
                                background: badge.bg, border: `1px solid ${badge.border}`,
                                color: badge.color, fontSize: '0.73rem', fontWeight: 700,
                              }}>{badge.text}</span>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
                              <div style={{ fontSize: '0.84rem', color: '#334155' }}>
                                Rental: <strong style={{ color: '#0f172a' }}>₹{(borrow.totalCost || 0).toLocaleString()}</strong>
                                {' · '}Deposit: <strong style={{ color: '#2563eb' }}>₹{deposit.toLocaleString()}</strong>
                              </div>

                              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                                <button
                                  onClick={() => setChatRequest(borrow)}
                                  style={{ padding: '0.45rem 0.85rem', borderRadius: '8px', background: '#ffffff', border: '1px solid rgba(15,23,42,0.12)', color: '#334155', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
                                >💬 Chat</button>

                                {(isPending || isApproved) && (
                                  <button
                                    onClick={() => handleAction(bId, () => cancelRequest(bId))}
                                    disabled={processingId === bId}
                                    style={{ padding: '0.45rem 0.85rem', borderRadius: '8px', background: '#fff1f2', border: '1px solid #fecdd3', color: '#be123c', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
                                  >Cancel</button>
                                )}

                                {isApproved && (
                                  <button
                                    onClick={() => setSelectedPaymentReq(borrow)}
                                    className="btn-primary-blue"
                                    style={{ padding: '0.45rem 1rem', borderRadius: '8px', fontSize: '0.78rem' }}
                                  >💳 Pay ₹{totalDue.toLocaleString()} & Lock Escrow</button>
                                )}

                                {isReturned && (
                                  <button
                                    onClick={() => { setReviewModalReq(borrow); setReviewRating(5); setReviewComment(''); }}
                                    style={{ padding: '0.45rem 0.9rem', borderRadius: '8px', background: '#fffbeb', border: '1px solid #fde68a', color: '#b45309', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}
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

              {/* TAB 3: MY LISTINGS */}
              {activeTab === 'listings' && (
                <div>
                  <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', marginBottom: '1rem' }}>
                    My Listed Items
                  </h2>
                  {myListings.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '3rem 1rem', background: '#f8fafc', borderRadius: '16px', border: '1px solid rgba(15,23,42,0.06)' }}>
                      <div style={{ fontSize: '2.5rem', marginBottom: '0.6rem' }}>📦</div>
                      <p style={{ color: '#64748b', fontSize: '0.9rem', marginBottom: '1.2rem' }}>You haven't listed any items yet.</p>
                      <button onClick={() => onNavigate('lend')} className="btn-primary-blue">+ List Your First Item</button>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      {myListings.map((item) => (
                        <div key={item.id} style={{
                          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem',
                          background: '#f8fafc', border: '1px solid rgba(15,23,42,0.07)',
                          borderRadius: '16px', padding: '1rem', flexWrap: 'wrap',
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', minWidth: 0, flex: 1 }}>
                            <div style={{
                              width: '48px', height: '48px', borderRadius: '12px', flexShrink: 0,
                              background: '#ffffff', border: '1px solid rgba(15,23,42,0.06)',
                              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem',
                            }}>{item.imageEmoji}</div>
                            <div style={{ minWidth: 0 }}>
                              <div style={{ color: '#0f172a', fontWeight: 700, fontSize: '0.95rem' }}>{item.title}</div>
                              <div style={{ color: '#64748b', fontSize: '0.78rem' }}>
                                {item.category} · ₹{item.pricePerDay}/day · ₹{item.deposit.toLocaleString()} deposit · {item.totalLends} lends
                              </div>
                            </div>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <button
                              onClick={() => handleAction(item.id, () => updateListing(item.id, { available: !item.available }))}
                              style={{
                                padding: '0.36rem 0.8rem', borderRadius: '9999px', cursor: 'pointer', fontSize: '0.73rem', fontWeight: 700,
                                background: item.available ? '#ecfdf5' : '#fff1f2',
                                border: `1px solid ${item.available ? '#a7f3d0' : '#fecdd3'}`,
                                color: item.available ? '#059669' : '#be123c',
                              }}
                            >{item.available ? '● Available' : '● Paused / On Loan'}</button>
                            <button
                              onClick={() => { if (window.confirm(`Delete "${item.title}"?`)) handleAction(item.id, () => deleteListing(item.id)); }}
                              style={{
                                padding: '0.36rem 0.72rem', borderRadius: '8px',
                                background: '#ffffff', border: '1px solid rgba(15,23,42,0.1)',
                                color: '#e11d48', fontSize: '0.74rem', fontWeight: 600, cursor: 'pointer',
                              }}
                            >Delete</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: ESCROW & LEDGER */}
              {activeTab === 'escrow' && (
                <div>
                  <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', marginBottom: '1rem' }}>
                    Recent Escrow & Payment Transactions
                  </h2>
                  {paymentsHistory.length === 0 ? (
                    <div style={{
                      background: '#f8fafc', border: '1px solid rgba(15,23,42,0.06)',
                      padding: '2.5rem', borderRadius: '16px', textAlign: 'center', color: '#64748b',
                    }}>
                      <div style={{ fontSize: '2.2rem', marginBottom: '0.5rem' }}>🧾</div>
                      No payment transactions yet. Complete a borrow checkout to view receipts here.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                      {paymentsHistory.map((p) => {
                        const pId = p.paymentId || p._id;
                        const isReleased = p.escrowStatus === 'RELEASED' || p.escrowStatus === 'REFUNDED';
                        const isDisputed = p.escrowStatus === 'DISPUTED';

                        return (
                          <div key={pId} style={{
                            background: '#f8fafc', border: '1px solid rgba(15,23,42,0.07)',
                            borderRadius: '14px', padding: '0.95rem 1.1rem',
                            display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem',
                          }}>
                            <div>
                              <div style={{ color: '#0f172a', fontWeight: 700, fontSize: '0.94rem' }}>{p.listingId?.title || 'Rental Item'}</div>
                              <div style={{ color: '#64748b', fontSize: '0.75rem', marginTop: '2px' }}>
                                Ref: <span style={{ color: '#2563eb', fontFamily: 'monospace', fontWeight: 600 }}>{p.paymentId}</span> · {p.method}
                              </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
                              <div style={{ textAlign: 'right' }}>
                                <div style={{ color: '#0f172a', fontWeight: 800, fontSize: '1.02rem' }}>
                                  ₹{(p.totalAmount || 0).toLocaleString()}
                                </div>
                                <div style={{ color: isDisputed ? '#be123c' : isReleased ? '#059669' : '#2563eb', fontSize: '0.72rem', fontWeight: 700 }}>
                                  {isDisputed ? '⚠️ Disputed' : isReleased ? '✓ Released' : '🔒 Held'}
                                </div>
                              </div>

                              <button
                                onClick={() => setSelectedReceipt(p)}
                                style={{
                                  background: '#ffffff', border: '1px solid rgba(15,23,42,0.1)',
                                  color: '#334155', borderRadius: '8px', padding: '0.42rem 0.8rem',
                                  fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer',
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
            </main>
          </div>
        </div>
      </div>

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

      {selectedReceipt && (
        <ReceiptModal payment={selectedReceipt} isOpen={!!selectedReceipt} onClose={() => setSelectedReceipt(null)} />
      )}

      {chatRequest && (
        <ChatModal request={chatRequest} isOpen={!!chatRequest} onClose={() => setChatRequest(null)} />
      )}

      {/* Damage Claim Modal */}
      {claimModalReq && (
        <div onClick={() => setClaimModalReq(null)} style={overlayStyle}>
          <form onClick={(e) => e.stopPropagation()} onSubmit={submitClaim} style={modalBoxStyle}>
            <h3 style={{ color: '#0f172a', marginBottom: '0.4rem' }}>⚠️ Report Damage / Claim Deposit</h3>
            <p style={{ color: '#64748b', fontSize: '0.84rem', marginBottom: '1rem' }}>
              Item: <strong>{claimModalReq.listingId?.title}</strong> (Max deposit: ₹{claimModalReq.depositAmount?.toLocaleString()})
            </p>
            <label style={modalLabel}>Describe the issue *</label>
            <textarea
              required rows={3} value={claimReason}
              onChange={(e) => setClaimReason(e.target.value)}
              placeholder="Explain what was damaged or missing..."
              style={modalInput}
            />
            <label style={modalLabel}>Claimed Deduction (₹)</label>
            <input
              type="number" min="0" max={claimModalReq.depositAmount}
              value={claimAmount} onChange={(e) => setClaimAmount(e.target.value)}
              style={modalInput}
            />
            <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end', marginTop: '0.8rem' }}>
              <button type="button" onClick={() => setClaimModalReq(null)} style={cancelBtn}>Cancel</button>
              <button type="submit" style={{ padding: '0.6rem 1.2rem', borderRadius: '10px', background: '#e11d48', border: 'none', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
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
            <h3 style={{ color: '#0f172a', marginBottom: '0.4rem' }}>Settle Escrow Dispute</h3>
            <p style={{ color: '#64748b', fontSize: '0.84rem', marginBottom: '0.85rem' }}>
              Deposit held: ₹{settleModalReq.depositAmount?.toLocaleString()}. Remaining balance refunds to borrower.
            </p>
            {triageLoading && (
              <div style={{ padding: '0.65rem', borderRadius: '10px', background: '#f8fafc', fontSize: '0.8rem', color: '#475569', marginBottom: '0.85rem' }}>
                Analyzing chat history and claim details...
              </div>
            )}
            {triageData && (
              <div style={{ padding: '0.75rem 0.9rem', borderRadius: '12px', background: '#eff6ff', border: '1px solid rgba(37,99,235,0.2)', marginBottom: '0.9rem', fontSize: '0.8rem' }}>
                <div style={{ fontWeight: 700, color: '#1d4ed8', marginBottom: '0.25rem' }}>Assistant Triage Summary</div>
                <div style={{ color: '#334155', marginBottom: '0.25rem' }}>{triageData.recommendation}</div>
                <div style={{ color: '#475569' }}>
                  Suggested deduction: <strong>₹{triageData.suggestedDeduction}</strong> · Suggested refund: <strong>₹{triageData.suggestedRefund}</strong>
                </div>
              </div>
            )}
            <label style={modalLabel}>Final Deduction (₹)</label>
            <input
              type="number" min="0" max={settleModalReq.depositAmount}
              value={settleDeduction} onChange={(e) => setSettleDeduction(e.target.value)}
              style={modalInput}
            />
            <label style={modalLabel}>Settlement Note</label>
            <input
              type="text" value={settleNote}
              onChange={(e) => setSettleNote(e.target.value)}
              placeholder="e.g. Agreed partial repair deduction"
              style={modalInput}
            />
            <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end', marginTop: '0.8rem' }}>
              <button type="button" onClick={() => setSettleModalReq(null)} style={cancelBtn}>Cancel</button>
              <button type="submit" className="btn-primary-dark">Settle & Complete Return</button>
            </div>
          </form>
        </div>
      )}

      {/* Review Modal */}
      {reviewModalReq && (
        <div onClick={() => setReviewModalReq(null)} style={overlayStyle}>
          <form onClick={(e) => e.stopPropagation()} onSubmit={handleSubmitReview} style={modalBoxStyle}>
            <h3 style={{ color: '#0f172a', marginBottom: '0.4rem' }}>⭐ Rate Your Experience</h3>
            <p style={{ color: '#64748b', fontSize: '0.84rem', marginBottom: '0.9rem' }}>
              {reviewModalReq.listingId?.title}
            </p>
            <div style={{ display: 'flex', gap: '0.35rem', marginBottom: '0.9rem' }}>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star} type="button" onClick={() => setReviewRating(star)}
                  style={{ fontSize: '1.65rem', background: 'none', border: 'none', cursor: 'pointer', color: star <= reviewRating ? '#f59e0b' : '#cbd5e1' }}
                >★</button>
              ))}
            </div>
            <label style={modalLabel}>Comment (optional)</label>
            <textarea
              rows={3} value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="How was the item condition and communication?"
              style={modalInput}
            />
            <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end', marginTop: '0.8rem' }}>
              <button type="button" onClick={() => setReviewModalReq(null)} style={cancelBtn}>Cancel</button>
              <button type="submit" className="btn-primary-blue">Submit Review</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

const overlayStyle = {
  position: 'fixed', inset: 0, zIndex: 1100,
  background: 'rgba(15, 23, 42, 0.5)', backdropFilter: 'blur(8px)',
  display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem',
};

const modalBoxStyle = {
  background: '#ffffff', border: '1px solid rgba(15,23,42,0.08)',
  borderRadius: '22px', padding: '1.5rem', width: '100%', maxWidth: '440px',
  boxShadow: '0 25px 70px rgba(15,23,42,0.2)',
};

const modalLabel = {
  display: 'block', color: '#475569', fontSize: '0.75rem',
  fontWeight: 700, marginBottom: '0.35rem', textTransform: 'uppercase',
};

const modalInput = {
  width: '100%', padding: '0.7rem 0.9rem', borderRadius: '10px',
  background: '#f8fafc', border: '1px solid rgba(15,23,42,0.12)',
  color: '#0f172a', fontSize: '0.88rem', marginBottom: '0.85rem', outline: 'none', boxSizing: 'border-box',
};

const cancelBtn = {
  padding: '0.6rem 1.1rem', borderRadius: '10px',
  background: '#f1f5f9', border: 'none', color: '#475569', fontWeight: 600, cursor: 'pointer', fontSize: '0.85rem',
};

export default DashboardPage;
