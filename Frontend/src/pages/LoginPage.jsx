import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { authApi } from '../services/api';

const LoginPage = ({ onNavigate }) => {
  const { addToast, setSession, refreshAll } = useApp();
  const [tab, setTab] = useState('login');

  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [signupMethod, setSignupMethod] = useState('mobile');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regLocation, setRegLocation] = useState('');
  const [regStep, setRegStep] = useState(1);
  const [otp, setOtp] = useState('');
  const [otpDestination, setOtpDestination] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleTabSwitch = (newTab) => {
    setTab(newTab);
    setErrorMessage('');
    setSuccessMessage('');
    setRegStep(1);
    setOtp('');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const res = await authApi.login({
        identifier: loginIdentifier.trim(),
        password: loginPassword,
      });
      if (res.data?.accessToken) {
        setSession(res.data.accessToken, res.data.user);
        await refreshAll();
        addToast('Signed in successfully!', 'success');
        onNavigate('main');
      }
    } catch (err) {
      const msg = err.message === 'Failed to fetch' ? 'Cannot reach backend server on port 5000.' : err.message;
      setErrorMessage(msg);
      addToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage('');
    setSuccessMessage('');
    if (signupMethod === 'mobile' && (regPhone || '').replace(/\D/g, '').length < 10) {
      setErrorMessage('Please provide a valid 10-digit mobile number.');
      setLoading(false);
      return;
    }
    try {
      const res = await authApi.register({
        name: regName.trim(),
        password: regPassword,
        location: regLocation ? regLocation.trim() : undefined,
        signupMethod,
        otpChannel: signupMethod === 'mobile' ? 'sms' : 'email',
        phone: signupMethod === 'mobile' ? regPhone.replace(/\D/g, '').slice(-10) : undefined,
        email: signupMethod === 'email' ? regEmail.trim() : undefined,
      });
      if (res.data?.requireOtp) {
        setRegStep(2);
        const dest = res.data.destination || (signupMethod === 'mobile' ? `+91 ${regPhone}` : regEmail);
        setOtpDestination(dest);
        const channelMsg = res.message || `Verification code sent to ${dest}!`;
        setSuccessMessage(channelMsg);
        addToast(channelMsg, 'success');
      } else if (res.data?.accessToken) {
        setSession(res.data.accessToken, res.data.user);
        await refreshAll();
        addToast('Account created! Welcome to CirculateX.', 'success');
        onNavigate('main');
      }
    } catch (err) {
      const msg = err.message === 'Failed to fetch' ? 'Cannot reach backend server on port 5000.' : err.message;
      setErrorMessage(msg);
      addToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage('');
    setSuccessMessage('');
    const targetIdentifier = signupMethod === 'mobile' ? regPhone : regEmail;
    try {
      const res = await authApi.verifyOtp({
        identifier: targetIdentifier.trim(),
        email: signupMethod === 'email' ? regEmail.trim() : undefined,
        phone: signupMethod === 'mobile' ? regPhone.trim() : undefined,
        otp: otp.trim(),
      });
      setSession(res.data.accessToken, res.data.user);
      await refreshAll();
      addToast('Account verified! Welcome to CirculateX.', 'success');
      onNavigate('main');
    } catch (err) {
      setErrorMessage(err.message);
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '5.5rem 1.5rem 3rem',
      background: 'linear-gradient(180deg, #0b2447 0%, #245b9e 42%, #b5d4f1 78%, #f6f8fc 100%)',
      position: 'relative',
    }}>
      <div style={{
        background: 'rgba(255, 255, 255, 0.94)',
        backdropFilter: 'blur(24px)',
        border: '1px solid rgba(255, 255, 255, 0.9)',
        boxShadow: '0 30px 70px rgba(15, 23, 42, 0.2)',
        borderRadius: '26px',
        padding: '2.4rem',
        width: '100%', maxWidth: '460px', textAlign: 'center',
      }}>
        <div style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.85rem' }}>
            <div style={{
              width: '32px', height: '32px', borderRadius: '9px',
              background: 'linear-gradient(135deg, #0f172a, #2563eb)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '0.9rem', fontWeight: 800, color: '#fff',
            }}>✦</div>
            <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: '1.35rem', fontWeight: 800, color: '#0f172a' }}>
              Circulate<span style={{ color: '#2563eb' }}>X</span>
            </span>
          </div>
          <h2 style={{ fontSize: '1.55rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.35rem' }}>
            {tab === 'login' ? 'Welcome back' : 'Create your account'}
          </h2>
          <p style={{ color: '#64748b', fontSize: '0.9rem' }}>
            {tab === 'login' ? 'Sign in to lend or borrow items' : 'Join the peer-to-peer lending community'}
          </p>
        </div>

        <div style={{
          display: 'flex', background: '#f1f5f9',
          borderRadius: '14px', padding: '4px', marginBottom: '1.5rem',
        }}>
          <button
            type="button"
            onClick={() => handleTabSwitch('login')}
            style={{
              flex: 1, padding: '0.6rem 0', borderRadius: '10px', border: 'none',
              background: tab === 'login' ? '#ffffff' : 'transparent',
              color: tab === 'login' ? '#0f172a' : '#64748b',
              fontWeight: 700, fontSize: '0.88rem', cursor: 'pointer',
              boxShadow: tab === 'login' ? '0 2px 8px rgba(15,23,42,0.08)' : 'none',
            }}
          >Sign In</button>
          <button
            type="button"
            onClick={() => handleTabSwitch('register')}
            style={{
              flex: 1, padding: '0.6rem 0', borderRadius: '10px', border: 'none',
              background: tab === 'register' ? '#ffffff' : 'transparent',
              color: tab === 'register' ? '#0f172a' : '#64748b',
              fontWeight: 700, fontSize: '0.88rem', cursor: 'pointer',
              boxShadow: tab === 'register' ? '0 2px 8px rgba(15,23,42,0.08)' : 'none',
            }}
          >Create Account</button>
        </div>

        {errorMessage && (
          <div style={{
            background: '#fff1f2', border: '1px solid #fecdd3',
            color: '#be123c', padding: '0.75rem 1rem', borderRadius: '10px',
            fontSize: '0.85rem', marginBottom: '1.15rem', textAlign: 'left',
          }}>⚠️ {errorMessage}</div>
        )}

        {successMessage && (
          <div style={{
            background: '#ecfdf5', border: '1px solid #a7f3d0',
            color: '#047857', padding: '0.75rem 1rem', borderRadius: '10px',
            fontSize: '0.85rem', marginBottom: '1.15rem', textAlign: 'left',
          }}>✅ {successMessage}</div>
        )}

        {tab === 'login' && (
          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', textAlign: 'left' }}>
            <div>
              <label style={labelStyle}>Email Address or Mobile Number</label>
              <input
                type="text"
                placeholder="e.g. arjun.lender@circulatex.in or 9876543210"
                value={loginIdentifier}
                onChange={(e) => setLoginIdentifier(e.target.value)}
                required style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Password</label>
              <input
                type="password" placeholder="••••••••"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                required style={inputStyle}
              />
            </div>

            <button type="submit" className="btn-primary-dark" style={{ width: '100%', padding: '0.9rem', marginTop: '0.4rem' }} disabled={loading}>
              {loading ? 'Signing In...' : 'Sign In'}
            </button>
          </form>
        )}

        {tab === 'register' && (
          regStep === 1 ? (
            <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem', textAlign: 'left' }}>
              <div>
                <label style={labelStyle}>Sign Up Using:</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                  <button
                    type="button"
                    onClick={() => setSignupMethod('mobile')}
                    style={{
                      padding: '0.62rem', borderRadius: '10px', cursor: 'pointer', fontWeight: 600, fontSize: '0.84rem',
                      border: signupMethod === 'mobile' ? '1.5px solid #2563eb' : '1px solid rgba(15,23,42,0.1)',
                      background: signupMethod === 'mobile' ? '#eff6ff' : '#f8fafc',
                      color: signupMethod === 'mobile' ? '#1d4ed8' : '#64748b',
                    }}
                  >📱 Mobile Number</button>
                  <button
                    type="button"
                    onClick={() => setSignupMethod('email')}
                    style={{
                      padding: '0.62rem', borderRadius: '10px', cursor: 'pointer', fontWeight: 600, fontSize: '0.84rem',
                      border: signupMethod === 'email' ? '1.5px solid #2563eb' : '1px solid rgba(15,23,42,0.1)',
                      background: signupMethod === 'email' ? '#eff6ff' : '#f8fafc',
                      color: signupMethod === 'email' ? '#1d4ed8' : '#64748b',
                    }}
                  >📧 Email Address</button>
                </div>
              </div>

              <div>
                <label style={labelStyle}>Full Name *</label>
                <input
                  type="text" placeholder="John Doe"
                  value={regName} onChange={(e) => setRegName(e.target.value)}
                  required minLength={2} maxLength={50} style={inputStyle}
                />
              </div>

              {signupMethod === 'mobile' ? (
                <div>
                  <label style={labelStyle}>Mobile Phone Number *</label>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <div style={{
                      padding: '0.78rem 0.9rem', background: '#f1f5f9',
                      border: '1px solid rgba(15,23,42,0.1)', borderRadius: '12px',
                      color: '#0f172a', fontSize: '0.9rem', fontWeight: 700,
                    }}>+91</div>
                    <input
                      type="tel" placeholder="9876543210"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      required maxLength={10} style={{ ...inputStyle, flex: 1 }}
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label style={labelStyle}>Email Address *</label>
                  <input
                    type="email" placeholder="john@example.com"
                    value={regEmail} onChange={(e) => setRegEmail(e.target.value)}
                    required style={inputStyle}
                  />
                </div>
              )}

              <div>
                <label style={labelStyle}>
                  Password * <span style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 500 }}>(8+ chars, 1 uppercase, 1 number)</span>
                </label>
                <input
                  type="password" placeholder="••••••••"
                  value={regPassword} onChange={(e) => setRegPassword(e.target.value)}
                  required minLength={8} style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>Location (optional)</label>
                <input
                  type="text" placeholder="e.g. Koramangala, BLR"
                  value={regLocation} onChange={(e) => setRegLocation(e.target.value)}
                  style={inputStyle}
                />
              </div>

              <button type="submit" className="btn-primary-dark" style={{ width: '100%', padding: '0.9rem', marginTop: '0.35rem' }} disabled={loading}>
                {loading ? 'Sending OTP...' : `Continue with ${signupMethod === 'mobile' ? 'SMS OTP' : 'Email OTP'}`}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem', textAlign: 'left' }}>
              <div style={{ textAlign: 'center' }}>
                <span style={{ fontSize: '0.85rem', color: '#64748b' }}>Sent 6-digit code to </span>
                <span style={{ fontSize: '0.85rem', color: '#2563eb', fontWeight: 700 }}>
                  {otpDestination || (signupMethod === 'mobile' ? `+91 ${regPhone}` : regEmail)}
                </span>
              </div>
              <div>
                <label style={{ ...labelStyle, textAlign: 'center' }}>Verification OTP</label>
                <input
                  type="text" placeholder="••••••"
                  value={otp} onChange={(e) => setOtp(e.target.value)}
                  required maxLength={6}
                  style={{ ...inputStyle, textAlign: 'center', letterSpacing: '8px', fontSize: '1.35rem', fontWeight: 800 }}
                />
              </div>
              <button type="submit" className="btn-primary-dark" style={{ width: '100%', padding: '0.9rem' }} disabled={loading}>
                {loading ? 'Verifying...' : 'Verify & Complete Registration'}
              </button>
              <button
                type="button" onClick={() => setRegStep(1)}
                style={{ background: 'transparent', border: 'none', color: '#64748b', fontSize: '0.84rem', cursor: 'pointer', textAlign: 'center' }}
              >← Back to Details</button>
            </form>
          )
        )}
      </div>
    </div>
  );
};

const labelStyle = {
  display: 'block', fontSize: '0.78rem', fontWeight: 600,
  color: '#475569', marginBottom: '0.35rem',
};

const inputStyle = {
  width: '100%', padding: '0.78rem 1rem',
  background: '#f8fafc', border: '1px solid rgba(15, 23, 42, 0.1)',
  borderRadius: '12px', color: '#0f172a', fontSize: '0.9rem',
  outline: 'none', boxSizing: 'border-box',
};

export default LoginPage;
