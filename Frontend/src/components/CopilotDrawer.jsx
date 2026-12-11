import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { agentApi } from '../services/api';

const QUICK_PROMPTS = [
  'Camera for 3 days under ₹1000',
  'PS5 for 4 days',
  'Check my pending requests',
];

const CopilotDrawer = ({ onNavigate }) => {
  const { currentUser, createBorrowRequest, addToast } = useApp();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [bookingId, setBookingId] = useState(null);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Ask me to find gear by budget and rental days, calculate total escrow cost, or check your active requests.',
    },
  ]);

  const sendMessage = async (textToSend) => {
    const query = (textToSend ?? input).trim();
    if (!query || loading) return;

    setMessages((prev) => [...prev, { role: 'user', text: query }]);
    if (!textToSend) setInput('');
    setLoading(true);

    try {
      const res = await agentApi.chat(query);
      const data = res.data || {};
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: data.reply || 'Here is what I found.',
          quotes: data.toolResults?.quotes || [],
          suggestedDates: data.toolResults?.suggestedDates,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: err.message || 'Could not reach the assistant.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmBorrow = async (quote, suggestedDates) => {
    if (!currentUser) {
      addToast('Sign in to send a borrow request', 'info');
      setOpen(false);
      onNavigate('login');
      return;
    }

    setBookingId(quote.listingId);
    try {
      await createBorrowRequest({
        listingId: quote.listingId,
        startDate: suggestedDates.startDate,
        endDate: suggestedDates.endDate,
        message: `Requested via Rental Assistant (${quote.days} days)`,
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: `Request sent for "${quote.title}" (${quote.days} days). Track approval and pay escrow in your Dashboard.`,
        },
      ]);
    } catch (err) {
      addToast(err.message || 'Could not send request', 'error');
    } finally {
      setBookingId(null);
    }
  };

  return (
    <>
      {/* Floating launcher */}
      <button
        id="copilot-toggle-btn"
        onClick={() => setOpen((o) => !o)}
        style={{
          position: 'fixed',
          bottom: '1.5rem',
          right: '1.5rem',
          zIndex: 450,
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          padding: '0.72rem 1.15rem',
          borderRadius: '9999px',
          background: '#0f172a',
          color: '#ffffff',
          border: '1px solid rgba(255,255,255,0.14)',
          fontWeight: 600,
          fontSize: '0.84rem',
          cursor: 'pointer',
          boxShadow: '0 12px 32px rgba(15, 23, 42, 0.25)',
          transition: 'transform 0.2s ease',
        }}
      >
        <span style={{
          width: '8px', height: '8px', borderRadius: '50%',
          background: '#38bdf8', display: 'inline-block',
        }} />
        {open ? 'Close Assistant' : 'Rental Assistant'}
      </button>

      {/* Drawer */}
      {open && (
        <div style={{
          position: 'fixed',
          bottom: '5.1rem',
          right: '1.5rem',
          zIndex: 460,
          width: '370px',
          maxWidth: 'calc(100vw - 2rem)',
          height: '500px',
          maxHeight: '72vh',
          background: '#ffffff',
          border: '1px solid rgba(15,23,42,0.1)',
          borderRadius: '22px',
          boxShadow: '0 24px 64px rgba(15,23,42,0.2)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          animation: 'modalIn 0.22s cubic-bezier(0.22, 1, 0.36, 1) forwards',
        }}>
          {/* Header */}
          <div style={{
            padding: '0.95rem 1.15rem',
            borderBottom: '1px solid rgba(15,23,42,0.07)',
            background: '#f8fafc',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
            <div>
              <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.95rem' }}>
                CirculateX Assistant
              </div>
              <div style={{ color: '#64748b', fontSize: '0.73rem' }}>
                Tool-connected rental & escrow helper
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              style={{
                background: '#ffffff', border: '1px solid rgba(15,23,42,0.1)',
                width: '28px', height: '28px', borderRadius: '50%',
                color: '#475569', cursor: 'pointer', fontSize: '0.85rem',
              }}
            >✕</button>
          </div>

          {/* Messages */}
          <div style={{
            flex: 1, overflowY: 'auto', padding: '0.95rem',
            background: '#f6f8fc', display: 'flex', flexDirection: 'column', gap: '0.75rem',
          }}>
            {messages.map((m, idx) => (
              <div key={idx} style={{ alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '90%' }}>
                <div style={{
                  padding: '0.68rem 0.9rem',
                  borderRadius: m.role === 'user' ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                  background: m.role === 'user' ? '#0f172a' : '#ffffff',
                  color: m.role === 'user' ? '#ffffff' : '#0f172a',
                  border: m.role === 'user' ? 'none' : '1px solid rgba(15,23,42,0.08)',
                  fontSize: '0.84rem', lineHeight: 1.5, whiteSpace: 'pre-line',
                }}>
                  {m.text}
                </div>

                {/* Live Quote Cards from Agent Tool */}
                {m.quotes && m.quotes.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.5rem' }}>
                    {m.quotes.map((q) => (
                      <div key={q.listingId} style={{
                        background: '#ffffff', border: '1px solid rgba(15,23,42,0.08)',
                        borderRadius: '12px', padding: '0.75rem', fontSize: '0.8rem',
                      }}>
                        <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: '0.2rem' }}>{q.title}</div>
                        <div style={{ color: '#475569', fontSize: '0.75rem', marginBottom: '0.45rem' }}>
                          {q.days}d × ₹{q.pricePerDay}/day = <strong>₹{q.rentalCost.toLocaleString()}</strong> · Deposit ₹{q.deposit.toLocaleString()}
                        </div>
                        <button
                          onClick={() => handleConfirmBorrow(q, m.suggestedDates)}
                          disabled={bookingId === q.listingId}
                          className="btn-primary-blue"
                          style={{ width: '100%', padding: '0.45rem', fontSize: '0.76rem', borderRadius: '8px' }}
                        >
                          {bookingId === q.listingId ? 'Sending...' : `Request (${q.days} days)`}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {loading && <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Checking live availability...</div>}
          </div>

          {/* Quick prompts */}
          <div style={{
            padding: '0.45rem 0.75rem', display: 'flex', gap: '0.35rem',
            overflowX: 'auto', borderTop: '1px solid rgba(15,23,42,0.06)', background: '#ffffff',
          }}>
            {QUICK_PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => sendMessage(p)}
                style={{
                  whiteSpace: 'nowrap', padding: '0.28rem 0.6rem', borderRadius: '9999px',
                  background: '#f1f5f9', border: 'none', color: '#334155',
                  fontSize: '0.71rem', fontWeight: 600, cursor: 'pointer',
                }}
              >{p}</button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => { e.preventDefault(); sendMessage(); }}
            style={{
              padding: '0.75rem', borderTop: '1px solid rgba(15,23,42,0.08)',
              display: 'flex', gap: '0.45rem', background: '#ffffff',
            }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g. Drill for 2 days under ₹200"
              style={{
                flex: 1, padding: '0.62rem 0.85rem', borderRadius: '10px',
                background: '#f8fafc', border: '1px solid rgba(15,23,42,0.1)',
                color: '#0f172a', fontSize: '0.84rem', outline: 'none',
              }}
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="btn-primary-dark"
              style={{ padding: '0.62rem 0.95rem', borderRadius: '10px', fontSize: '0.82rem' }}
            >Ask</button>
          </form>
        </div>
      )}
    </>
  );
};

export default CopilotDrawer;
