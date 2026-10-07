import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

const LoginPage = ({ onNavigate }) => {
  const { addToast: showToast, loadUserProfile, setCurrentUser, fetchRequests } = useApp();
  const [tab, setTab] = useState('login'); // 'login' | 'register'
  
  // Login State
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginStep, setLoginStep] = useState(1); // 1: Password, 2: OTP
  const [otp, setOtp] = useState('');

  // Register State
  const [signupMethod, setSignupMethod] = useState('mobile'); // 'mobile' | 'email'
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regLocation, setRegLocation] = useState('');
  const [regStep, setRegStep] = useState(1); // 1: Form, 2: OTP Verification
  const [otpDestination, setOtpDestination] = useState('');

  // UI state
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Clear messages on tab switch
  const handleTabSwitch = (newTab) => {
    setTab(newTab);
    setErrorMessage('');
    setSuccessMessage('');
    setLoginStep(1);
    setRegStep(1);
    setOtp('');
  };

  // ── HANDLE LOGIN (Step 1: Email or Phone + Password) ─────────────────────────
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const res = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          identifier: loginIdentifier.trim(), 
          password: loginPassword,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Invalid email/phone or password');
      }

      if (data.data?.requireOtp) {
        setLoginStep(2);
        const dest = data.data.destination || loginIdentifier;
        setOtpDestination(dest);
        const channelMsg = data.message || `OTP sent to ${dest}!`;
        setSuccessMessage(channelMsg);
        showToast(channelMsg, 'success');
      } else if (data.data?.accessToken) {
        localStorage.setItem('token', data.data.accessToken);
        const authedUser = data.data.user;
        if (authedUser) {
          localStorage.setItem('cx_user', JSON.stringify(authedUser));
          if (setCurrentUser) setCurrentUser(authedUser);
        }
        if (loadUserProfile) loadUserProfile(data.data.accessToken);
        if (fetchRequests) fetchRequests();
        showToast('Logged in successfully!', 'success');
        onNavigate('main');
      }
    } catch (err) {
      const msg = err.message === 'Failed to fetch' 
        ? 'Cannot reach backend server. Please make sure backend is running on port 5000.'
        : err.message;
      setErrorMessage(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  // ── HANDLE VERIFY OTP (Step 2 - for both Login & Register) ──────────────────
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    const targetIdentifier = tab === 'register' 
      ? (signupMethod === 'mobile' ? regPhone : regEmail)
      : loginIdentifier;

    try {
      const res = await fetch('http://localhost:5000/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          identifier: targetIdentifier.trim(),
          email: tab === 'register' && signupMethod === 'email' ? regEmail.trim() : undefined,
          phone: tab === 'register' && signupMethod === 'mobile' ? regPhone.trim() : undefined,
          otp: otp.trim(),
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'OTP verification failed');
      }

      localStorage.setItem('token', data.data.accessToken);
      const authedUser = data.data.user;
      if (authedUser) {
        localStorage.setItem('cx_user', JSON.stringify(authedUser));
        if (setCurrentUser) setCurrentUser(authedUser);
      }
      if (loadUserProfile) loadUserProfile(data.data.accessToken);
      if (fetchRequests) fetchRequests();
      const successText = tab === 'register' 
        ? 'Account verified and created successfully! Welcome to CirculateX.' 
        : 'Logged in successfully!';
      showToast(successText, 'success');
      onNavigate('main');
    } catch (err) {
      setErrorMessage(err.message);
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  // ── HANDLE REGISTER (Step 1: Details Submission) ───────────────────────────
  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    if (signupMethod === 'mobile') {
      const digitsOnly = (regPhone || '').replace(/\D/g, '');
      if (digitsOnly.length < 10) {
        setErrorMessage('Please provide a valid 10-digit mobile number for SMS OTP.');
        setLoading(false);
        return;
      }
    }

    try {
      const payload = {
        name: regName.trim(),
        password: regPassword,
        location: regLocation ? regLocation.trim() : undefined,
        signupMethod,
        otpChannel: signupMethod === 'mobile' ? 'sms' : 'email',
        phone: signupMethod === 'mobile' ? regPhone.replace(/\D/g, '').slice(-10) : undefined,
        email: signupMethod === 'email' ? regEmail.trim() : undefined,
      };

      const res = await fetch('http://localhost:5000/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Registration failed');
      }

      if (data.data?.requireOtp) {
        setRegStep(2);
        const dest = data.data.destination || (signupMethod === 'mobile' ? `+91 ${regPhone}` : regEmail);
        setOtpDestination(dest);
        const channelMsg = data.message || `Verification code sent to ${dest}!`;
        setSuccessMessage(channelMsg);
        showToast(channelMsg, 'success');
      } else if (data.data?.accessToken) {
        localStorage.setItem('token', data.data.accessToken);
        const authedUser = data.data.user;
        if (authedUser) {
          localStorage.setItem('cx_user', JSON.stringify(authedUser));
          if (setCurrentUser) setCurrentUser(authedUser);
        }
        if (loadUserProfile) loadUserProfile(data.data.accessToken);
        if (fetchRequests) fetchRequests();
        showToast('Account created successfully! Welcome to CirculateX.', 'success');
        onNavigate('main');
      }
    } catch (err) {
      const msg = err.message === 'Failed to fetch' 
        ? 'Cannot reach backend server. Please verify backend is running on port 5000.'
        : err.message;
      setErrorMessage(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '5rem 1.5rem',
      background: 'var(--bg-primary)',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Ambient blobs */}
      <div style={{
        position: 'absolute', top: '-10%', left: '30%',
        width: '500px', height: '500px', borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(139,92,246,0.18) 0%, transparent 70%)',
        filter: 'blur(80px)', pointerEvents: 'none',
      }} />
      <div style={{
        position: 'absolute', bottom: '-5%', right: '10%',
        width: '400px', height: '400px', borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(236,72,153,0.12) 0%, transparent 70%)',
        filter: 'blur(80px)', pointerEvents: 'none',
      }} />

      <div style={{
        background: 'rgba(22, 27, 39, 0.8)',
        backdropFilter: 'blur(32px)',
        WebkitBackdropFilter: 'blur(32px)',
        border: '1px solid rgba(255, 255, 255, 0.09)',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.1), 0 24px 60px rgba(0,0,0,0.6)',
        borderRadius: '24px',
        padding: '2.5rem',
        width: '100%',
        maxWidth: '480px',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7), 0 0 30px rgba(139, 92, 246, 0.15)',
        textAlign: 'center'
      }}>
        {/* Header */}
        <div style={{ marginBottom: '1.75rem', textAlign: 'center' }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '0.55rem',
            marginBottom: '1rem',
          }}>
            <div style={{
              width: '34px', height: '34px', borderRadius: '10px',
              background: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '1rem', fontWeight: 800, color: '#fff',
              boxShadow: '0 0 18px rgba(139,92,246,0.5)',
            }}>✦</div>
            <span style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontSize: '1.4rem', fontWeight: 700, color: '#e8edf5',
              letterSpacing: '-0.03em',
            }}>Circulate<span style={{ color: '#a78bfa' }}>X</span></span>
          </div>
          <h2 style={{
            fontSize: '1.6rem', fontWeight: 800,
            color: '#e8edf5',
            fontFamily: "'Space Grotesk', sans-serif",
            marginBottom: '0.4rem', letterSpacing: '-0.03em',
          }}>
            {tab === 'login' ? 'Welcome back' : 'Create your account'}
          </h2>
          <p style={{ color: 'rgba(200,210,230,0.5)', fontSize: '0.9rem' }}>
            {tab === 'login' ? 'Sign in to your CirculateX account' : 'Join the peer-to-peer lending community'}
          </p>
        </div>

        {/* Tab Switcher */}
        <div style={{
          display: 'flex',
          background: 'rgba(255, 255, 255, 0.04)',
          borderRadius: '14px',
          padding: '4px',
          marginBottom: '1.5rem',
          border: '1px solid rgba(255, 255, 255, 0.07)',
        }}>
          <button
            type="button"
            onClick={() => handleTabSwitch('login')}
            style={{
              flex: 1,
              padding: '0.6rem 0',
              borderRadius: '10px',
              border: 'none',
              background: tab === 'login' ? 'linear-gradient(135deg, #8b5cf6, #ec4899)' : 'transparent',
              color: tab === 'login' ? '#fff' : 'rgba(200,210,230,0.5)',
              fontWeight: 700,
              fontSize: '0.88rem',
              cursor: 'pointer',
              transition: 'all 0.25s ease',
              fontFamily: 'Inter, sans-serif',
              boxShadow: tab === 'login' ? '0 2px 12px rgba(139,92,246,0.35)' : 'none',
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => handleTabSwitch('register')}
            style={{
              flex: 1,
              padding: '0.6rem 0',
              borderRadius: '10px',
              border: 'none',
              background: tab === 'register' ? 'linear-gradient(135deg, #8b5cf6, #ec4899)' : 'transparent',
              color: tab === 'register' ? '#fff' : 'rgba(200,210,230,0.5)',
              fontWeight: 700,
              fontSize: '0.88rem',
              cursor: 'pointer',
              transition: 'all 0.25s ease',
              fontFamily: 'Inter, sans-serif',
              boxShadow: tab === 'register' ? '0 2px 12px rgba(139,92,246,0.35)' : 'none',
            }}
          >
            Create Account
          </button>
        </div>

        {/* Error / Success Notifications */}
        {errorMessage && (
          <div style={{
            background: 'rgba(239, 68, 68, 0.15)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            color: '#fca5a5',
            padding: '0.75rem 1rem',
            borderRadius: '10px',
            fontSize: '0.85rem',
            marginBottom: '1.25rem',
            textAlign: 'left'
          }}>
            ⚠️ {errorMessage}
          </div>
        )}

        {successMessage && (
          <div style={{
            background: 'rgba(34, 197, 94, 0.15)',
            border: '1px solid rgba(34, 197, 94, 0.3)',
            color: '#86efac',
            padding: '0.75rem 1rem',
            borderRadius: '10px',
            fontSize: '0.85rem',
            marginBottom: '1.25rem',
            textAlign: 'left'
          }}>
            ✅ {successMessage}
          </div>
        )}

        {/* ── TAB 1: LOGIN ───────────────────────────────────────────────────── */}
        {tab === 'login' && (
          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem', textAlign: 'left' }}>
            <div>
              <label style={labelStyle}>Email Address or Mobile Number</label>
              <input
                type="text"
                placeholder="e.g. john@example.com or 9876543210"
                value={loginIdentifier}
                onChange={(e) => setLoginIdentifier(e.target.value)}
                required
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Password</label>
              <input
                type="password"
                placeholder="••••••••"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                required
                style={inputStyle}
              />
            </div>

            <button type="submit" style={btnStyle} disabled={loading}>
              {loading ? 'Signing In...' : 'Sign In'}
            </button>
          </form>
        )}

        {/* ── TAB 2: REGISTER ────────────────────────────────────────────────── */}
        {tab === 'register' && (
          regStep === 1 ? (
            <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', textAlign: 'left' }}>
              <div>
                <label style={{ ...labelStyle, marginBottom: '0.4rem' }}>Sign Up Using:</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                  <button
                    type="button"
                    onClick={() => setSignupMethod('mobile')}
                    style={{
                      padding: '0.65rem 0.5rem',
                      borderRadius: '10px',
                      border: signupMethod === 'mobile' ? '1.5px solid #06b6d4' : '1px solid rgba(255, 255, 255, 0.1)',
                      background: signupMethod === 'mobile' ? 'rgba(6, 182, 212, 0.22)' : 'rgba(255, 255, 255, 0.03)',
                      color: signupMethod === 'mobile' ? '#22d3ee' : '#94a3b8',
                      fontWeight: 600,
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <span>📱</span> Mobile Number
                  </button>
                  <button
                    type="button"
                    onClick={() => setSignupMethod('email')}
                    style={{
                      padding: '0.65rem 0.5rem',
                      borderRadius: '10px',
                      border: signupMethod === 'email' ? '1.5px solid #8b5cf6' : '1px solid rgba(255, 255, 255, 0.1)',
                      background: signupMethod === 'email' ? 'rgba(139, 92, 246, 0.22)' : 'rgba(255, 255, 255, 0.03)',
                      color: signupMethod === 'email' ? '#c084fc' : '#94a3b8',
                      fontWeight: 600,
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <span>📧</span> Email Address
                  </button>
                </div>
              </div>

              <div>
                <label style={labelStyle}>Full Name *</label>
                <input
                  type="text"
                  placeholder="John Doe"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  required
                  minLength={2}
                  maxLength={50}
                  style={inputStyle}
                />
              </div>

              {signupMethod === 'mobile' ? (
                <div>
                  <label style={labelStyle}>Mobile Phone Number *</label>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <div style={{
                      padding: '0.8rem 0.9rem',
                      background: 'rgba(255, 255, 255, 0.04)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: '10px',
                      color: '#22d3ee',
                      fontSize: '0.95rem',
                      fontWeight: 600,
                    }}>
                      +91
                    </div>
                    <input
                      type="tel"
                      placeholder="9876543210"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      required
                      maxLength={10}
                      style={{ ...inputStyle, flex: 1 }}
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label style={labelStyle}>Email Address *</label>
                  <input
                    type="email"
                    placeholder="john@example.com"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    required
                    style={inputStyle}
                  />
                </div>
              )}

              <div>
                <label style={labelStyle}>
                  Password * <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>(8+ chars, 1 uppercase, 1 number)</span>
                </label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  required
                  minLength={8}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>Location (optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Koramangala, BLR"
                  value={regLocation}
                  onChange={(e) => setRegLocation(e.target.value)}
                  style={inputStyle}
                />
              </div>

              <button type="submit" style={btnStyle} disabled={loading}>
                {loading ? 'Sending OTP...' : `Continue with ${signupMethod === 'mobile' ? 'Mobile SMS OTP' : 'Email OTP'}`}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem', textAlign: 'left' }}>
              <div style={{ textAlign: 'center', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
                  {signupMethod === 'mobile' ? '📱 Sent 6-digit SMS verification code to ' : '📧 Sent 6-digit verification code to '}
                </span>
                <span style={{ fontSize: '0.85rem', color: signupMethod === 'mobile' ? '#22d3ee' : '#c084fc', fontWeight: 600 }}>
                  {otpDestination || (signupMethod === 'mobile' ? `+91 ${regPhone}` : regEmail)}
                </span>
              </div>

              <div>
                <label style={{ ...labelStyle, textAlign: 'center', display: 'block' }}>Enter Verification OTP</label>
                <input
                  type="text"
                  placeholder="••••••"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  required
                  maxLength={6}
                  style={{
                    ...inputStyle,
                    textAlign: 'center',
                    letterSpacing: '8px',
                    fontSize: '1.4rem',
                    fontWeight: 700,
                  }}
                />
              </div>

              <button type="submit" style={btnStyle} disabled={loading}>
                {loading ? 'Verifying...' : 'Verify & Complete Registration'}
              </button>

              <button
                type="button"
                onClick={() => setRegStep(1)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#94a3b8',
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  textAlign: 'center',
                  marginTop: '0.25rem',
                }}
              >
                ← Back to Details
              </button>
            </form>
          )
        )}
      </div>
    </div>
  );
};

const labelStyle = {
  display: 'block',
  fontSize: '0.8rem',
  fontWeight: 600,
  color: 'rgba(200,210,230,0.7)',
  marginBottom: '0.35rem',
  fontFamily: 'Inter, sans-serif',
};

const inputStyle = {
  width: '100%',
  padding: '0.8rem 1rem',
  background: 'rgba(255, 255, 255, 0.05)',
  border: '1px solid rgba(255, 255, 255, 0.1)',
  borderRadius: '12px',
  color: '#e8edf5',
  fontSize: '0.92rem',
  fontFamily: 'Inter, sans-serif',
  outline: 'none',
  boxSizing: 'border-box',
  transition: 'border-color 0.2s, box-shadow 0.2s',
};

const btnStyle = {
  width: '100%',
  padding: '0.9rem',
  background: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
  border: 'none',
  borderRadius: '12px',
  color: '#fff',
  fontSize: '0.95rem',
  fontWeight: 700,
  cursor: 'pointer',
  transition: 'all 0.25s ease',
  marginTop: '0.5rem',
  boxShadow: '0 4px 20px rgba(139, 92, 246, 0.4)',
  fontFamily: 'Inter, sans-serif',
};

export default LoginPage;
