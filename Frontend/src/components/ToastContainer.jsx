import React from 'react';
import { useApp } from '../context/AppContext';

const TOAST_STYLES = {
  success: { bg: '#0f172a', accent: '#10b981', icon: '✓' },
  error:   { bg: '#0f172a', accent: '#f43f5e', icon: '!' },
  info:    { bg: '#0f172a', accent: '#38bdf8', icon: 'i' },
};

const ToastContainer = () => {
  const { toasts, removeToast } = useApp();

  return (
    <div style={{
      position: 'fixed',
      bottom: '1.75rem',
      left: '50%',
      transform: 'translateX(-50%)',
      display: 'flex',
      flexDirection: 'column',
      gap: '0.55rem',
      zIndex: 9999,
      pointerEvents: 'none',
      alignItems: 'center',
    }}>
      {toasts.map((toast) => {
        const s = TOAST_STYLES[toast.type] || TOAST_STYLES.success;
        return (
          <div
            key={toast.id}
            onClick={() => removeToast(toast.id)}
            style={{
              background: s.bg,
              color: '#f8fafc',
              padding: '0.78rem 1.25rem',
              borderRadius: '14px',
              fontWeight: 600,
              fontSize: '0.86rem',
              fontFamily: 'Inter, sans-serif',
              boxShadow: '0 14px 36px rgba(15, 23, 42, 0.25)',
              animation: 'fadeInUp 0.28s cubic-bezier(0.22, 1, 0.36, 1)',
              pointerEvents: 'all',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.65rem',
              maxWidth: '400px',
              border: '1px solid rgba(255,255,255,0.1)',
            }}
          >
            <span style={{
              width: '20px', height: '20px', borderRadius: '50%',
              background: s.accent, color: '#fff',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '0.72rem', fontWeight: 800, flexShrink: 0,
            }}>{s.icon}</span>
            <span>{toast.message}</span>
          </div>
        );
      })}
    </div>
  );
};

export default ToastContainer;
