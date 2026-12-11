import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { messagesApi } from '../services/api';

const ChatModal = ({ request, isOpen, onClose }) => {
  const { currentUser, socket, addToast } = useApp();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);

  const requestId = request?._id || request?.id;
  const itemTitle = request?.listingId?.title || 'Rental Item';
  const otherParty =
    String(request?.borrowerId?._id || request?.borrowerId) === String(currentUser?._id)
      ? request?.lenderId?.name || 'Lender'
      : request?.borrowerId?.name || 'Borrower';

  useEffect(() => {
    if (!isOpen || !requestId) return;

    let active = true;
    setLoading(true);
    messagesApi.getHistory(requestId)
      .then((res) => {
        if (active) setMessages(res.data?.messages || []);
        messagesApi.markRead(requestId).catch(() => {});
      })
      .catch((err) => {
        if (active) addToast(err.message || 'Could not load messages', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    if (socket) {
      socket.emit('join_request_room', requestId);
      const handleNewMsg = (msg) => {
        if (String(msg.requestId) !== String(requestId)) return;
        setMessages((prev) => {
          if (prev.some((m) => m._id === msg._id)) return prev;
          return [...prev, msg];
        });
      };
      socket.on('new_message', handleNewMsg);
      return () => {
        active = false;
        socket.emit('leave_request_room', requestId);
        socket.off('new_message', handleNewMsg);
      };
    }

    return () => { active = false; };
  }, [isOpen, requestId, socket, addToast]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!isOpen || !request) return null;

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      const res = await messagesApi.send(requestId, text.trim());
      if (res.data) {
        setMessages((prev) => {
          if (prev.some((m) => m._id === res.data._id)) return prev;
          return [...prev, res.data];
        });
      }
      setText('');
    } catch (err) {
      addToast(err.message || 'Failed to send message', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 1050,
        background: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(8px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '1rem',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#131722',
          border: '1px solid rgba(139, 92, 246, 0.28)',
          borderRadius: '22px',
          width: '100%',
          maxWidth: '480px',
          height: '540px',
          maxHeight: '85vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 25px 70px rgba(0, 0, 0, 0.7)',
          animation: 'modalIn 0.25s cubic-bezier(0.34, 1.56, 0.64, 1) forwards',
        }}
      >
        {/* Header */}
        <div style={{
          padding: '1rem 1.25rem',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          background: 'rgba(139,92,246,0.08)',
        }}>
          <div>
            <div style={{ color: '#f1f5f9', fontWeight: 700, fontSize: '1rem', fontFamily: "'Space Grotesk', sans-serif" }}>
              💬 {otherParty}
            </div>
            <div style={{ color: '#94a3b8', fontSize: '0.76rem' }}>{itemTitle}</div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.06)', border: 'none', color: '#cbd5e1',
              width: '32px', height: '32px', borderRadius: '50%', cursor: 'pointer', fontSize: '1rem',
            }}
          >✕</button>
        </div>

        {/* Messages */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
          {loading ? (
            <div style={{ color: '#64748b', textAlign: 'center', marginTop: '2rem', fontSize: '0.88rem' }}>
              Loading conversation...
            </div>
          ) : messages.length === 0 ? (
            <div style={{ color: '#64748b', textAlign: 'center', marginTop: '2rem', fontSize: '0.88rem' }}>
              No messages yet. Coordinate pickup and return details here!
            </div>
          ) : (
            messages.map((m) => {
              const senderId = m.senderId?._id || m.senderId;
              const isMe = String(senderId) === String(currentUser?._id);
              return (
                <div key={m._id} style={{
                  alignSelf: isMe ? 'flex-end' : 'flex-start',
                  maxWidth: '80%',
                  padding: '0.65rem 0.9rem',
                  borderRadius: isMe ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                  background: isMe ? 'linear-gradient(135deg, #8b5cf6, #6366f1)' : 'rgba(255,255,255,0.06)',
                  color: '#f1f5f9',
                  fontSize: '0.86rem',
                  lineHeight: 1.45,
                }}>
                  <div>{m.text}</div>
                  <div style={{ fontSize: '0.66rem', opacity: 0.65, marginTop: '0.25rem', textAlign: 'right' }}>
                    {new Date(m.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              );
            })
          )}
          <div ref={endRef} />
        </div>

        {/* Composer */}
        <form onSubmit={handleSend} style={{
          padding: '0.85rem 1rem',
          borderTop: '1px solid rgba(255,255,255,0.08)',
          display: 'flex', gap: '0.5rem',
        }}>
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write a message..."
            style={{
              flex: 1, padding: '0.7rem 0.95rem', borderRadius: '10px',
              background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)',
              color: '#f1f5f9', fontSize: '0.88rem', outline: 'none',
            }}
          />
          <button
            type="submit"
            disabled={sending || !text.trim()}
            style={{
              padding: '0.7rem 1.15rem', borderRadius: '10px',
              background: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
              border: 'none', color: '#fff', fontWeight: 700, fontSize: '0.85rem',
              cursor: sending || !text.trim() ? 'not-allowed' : 'pointer',
              opacity: sending || !text.trim() ? 0.6 : 1,
            }}
          >Send</button>
        </form>
      </div>
    </div>
  );
};

export default ChatModal;
