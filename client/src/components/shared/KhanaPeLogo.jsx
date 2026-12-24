import React from 'react'

export function KhanaPeIcon({ className = 'w-7 h-7' }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="kpLogoBg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E1611" />
          <stop offset="100%" stopColor="#0D0A08" />
        </linearGradient>
        <linearGradient id="kpLogoAccent" x1="12" y1="14" x2="52" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDBA74" />
          <stop offset="45%" stopColor="#F97316" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#kpLogoBg)" />
      <rect
        x="1.5"
        y="1.5"
        width="61"
        height="61"
        rx="14.5"
        stroke="url(#kpLogoAccent)"
        strokeOpacity="0.6"
        strokeWidth="2"
      />
      <circle cx="32" cy="18" r="3.5" fill="url(#kpLogoAccent)" />
      <path
        d="M16 40C16 30.6 23.16 23 32 23C40.84 23 48 30.6 48 40H16Z"
        fill="url(#kpLogoAccent)"
      />
      <path
        d="M23.5 34.5C24.4 30.5 27.2 27.8 31 27.2"
        stroke="#FFF7ED"
        strokeOpacity="0.88"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <rect x="12" y="43" width="40" height="5" rx="2.5" fill="#FFF7ED" />
    </svg>
  )
}

export default function KhanaPeLogo({
  variant = 'dark',
  showDomain = false,
  iconClassName = 'w-7 h-7',
  textClassName = 'text-lg',
}) {
  const isLight = variant === 'light'
  return (
    <span className="inline-flex items-center gap-2 shrink-0 select-none">
      <KhanaPeIcon className={`${iconClassName} shrink-0`} />
      <span
        className={`font-extrabold tracking-tight leading-none ${textClassName} ${
          isLight ? 'text-[#021024]' : 'text-white'
        }`}
      >
        Khana
        <span className="text-orange-500">Pe</span>
        {showDomain && (
          <span
            className={`font-semibold text-[0.72em] ${
              isLight ? 'text-slate-500' : 'text-white/50'
            }`}
          >
            .in
          </span>
        )}
      </span>
    </span>
  )
}
