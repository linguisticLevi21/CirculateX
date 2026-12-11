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
        setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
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
        setMessages((prev) => (prev.some((m) => m._id === res.data._id) ? prev : [...prev, res.data]));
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
        background: 'rgba(15, 23, 42, 0.48)',
        backdropFilter: 'blur(8px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#ffffff',
          border: '1px solid rgba(15, 23, 42, 0.08)',
          borderRadius: '22px',
          width: '100%',
          maxWidth: '480px',
          height: '540px',
          maxHeight: '85vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 25px 70px rgba(15, 23, 42, 0.22)',
          animation: 'modalIn 0.24s cubic-bezier(0.22, 1, 0.36, 1) forwards',
        }}
      >
        <div style={{
          padding: '1rem 1.25rem',
          borderBottom: '1px solid rgba(15,23,42,0.08)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          background: '#f8fafc',
        }}>
          <div>
            <div style={{ color: '#0f172a', fontWeight: 700, fontSize: '1rem' }}>💬 {otherParty}</div>
            <div style={{ color: '#64748b', fontSize: '0.76rem' }}>{itemTitle}</div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: '#ffffff', border: '1px solid rgba(15,23,42,0.1)', color: '#475569',
              width: '32px', height: '32px', borderRadius: '50%', cursor: 'pointer', fontSize: '0.95rem',
            }}
          >✕</button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.65rem', background: '#f6f8fc' }}>
          {loading ? (
            <div style={{ color: '#64748b', textAlign: 'center', marginTop: '2rem', fontSize: '0.88rem' }}>Loading conversation...</div>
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
                  background: isMe ? '#0f172a' : '#ffffff',
                  color: isMe ? '#ffffff' : '#0f172a',
                  border: isMe ? 'none' : '1px solid rgba(15,23,42,0.08)',
                  fontSize: '0.86rem', lineHeight: 1.45,
                  boxShadow: '0 2px 8px rgba(15,23,42,0.04)',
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

        <form onSubmit={handleSend} style={{
          padding: '0.85rem 1rem',
          borderTop: '1px solid rgba(15,23,42,0.08)',
          display: 'flex', gap: '0.5rem', background: '#ffffff',
        }}>
          <input
            type="text" value={text} onChange={(e) => setText(e.target.value)}
            placeholder="Write a message..."
            style={{
              flex: 1, padding: '0.7rem 0.95rem', borderRadius: '10px',
              background: '#f8fafc', border: '1px solid rgba(15,23,42,0.1)',
              color: '#0f172a', fontSize: '0.88rem', outline: 'none',
            }}
          />
          <button
            type="submit" disabled={sending || !text.trim()}
            className="btn-primary-blue"
            style={{ padding: '0.7rem 1.15rem', borderRadius: '10px', opacity: sending || !text.trim() ? 0.55 : 1 }}
          >Send</button>
        </form>
      </div>
    </div>
  );
};

export default ChatModal;
