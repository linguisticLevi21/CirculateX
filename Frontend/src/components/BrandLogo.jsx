import React from 'react';

const BrandLogo = ({ variant = 'dark', size = 'md', showWordmark = true }) => {
  const dims = size === 'sm' ? 24 : size === 'lg' ? 36 : 30;
  const fontSize = size === 'sm' ? '0.96rem' : size === 'lg' ? '1.38rem' : '1.16rem';
  const isLightText = variant === 'light';

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: size === 'sm' ? '0.45rem' : '0.55rem', flexShrink: 0 }}>
      <svg
        width={dims}
        height={dims}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ flexShrink: 0, display: 'block' }}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`cx-grad-${variant}-${size}`} x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={isLightText ? '#1E3A8A' : '#0F172A'} />
            <stop offset="55%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#38BDF8" />
          </linearGradient>
        </defs>
        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="16"
          fill={`url(#cx-grad-${variant}-${size})`}
          stroke={isLightText ? 'rgba(255,255,255,0.35)' : 'rgba(15,23,42,0.08)'}
          strokeWidth="2"
        />
        <path
          d="M36 24.5A9.5 9.5 0 1 0 36 33.5"
          stroke="#FFFFFF"
          strokeWidth="4.6"
          strokeLinecap="round"
        />
        <path
          d="M28 39.5A9.5 9.5 0 1 0 28 30.5"
          stroke="#BAE6FD"
          strokeWidth="4.6"
          strokeLinecap="round"
        />
      </svg>

      {showWordmark && (
        <span
          style={{
            fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
            fontSize,
            fontWeight: 800,
            letterSpacing: '-0.03em',
            color: isLightText ? '#FFFFFF' : '#0F172A',
            lineHeight: 1,
          }}
        >
          Circulate<span style={{ color: isLightText ? '#BAE6FD' : '#2563EB' }}>X</span>
        </span>
      )}
    </div>
  );
};

export default BrandLogo;
