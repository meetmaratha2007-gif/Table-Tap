import React from 'react'

export function KhanaPeIcon({ className = 'w-7 h-7' }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="16" fill="#1B42F5" />
      {/* Stylized K vertical stem */}
      <rect x="17" y="16" width="11" height="32" rx="1.5" fill="#FFFFFF" />
      {/* Stylized K curved lower leg */}
      <path d="M28 31.5C37.5 31.5 45.5 38.8 46.5 48H28V31.5Z" fill="#FFFFFF" />
      {/* Upper bridge accent */}
      <path d="M28 24.5C31.2 24.5 33.6 26.8 34.4 29.5H28V24.5Z" fill="#FFFFFF" />
      {/* Signature orange dot */}
      <circle cx="42.5" cy="21" r="6" fill="#FF981A" />
    </svg>
  )
}

export default function KhanaPeLogo({
  variant = 'dark',
  showDomain = true,
  iconClassName = 'w-8 h-8',
  textClassName = 'text-xl',
}) {
  const isLight = variant === 'light'
  return (
    <span className="inline-flex items-center gap-2 shrink-0 select-none">
      <KhanaPeIcon className={`${iconClassName} shrink-0`} />
      <span
        className={`font-bold tracking-[-0.03em] leading-none inline-flex items-baseline ${textClassName} ${
          isLight ? 'text-[#0B1230]' : 'text-white'
        }`}
        style={{ fontFamily: "'Plus Jakarta Sans', 'Archivo', system-ui, sans-serif" }}
      >
        <span>Khanape</span>
        {showDomain && (
          <>
            <span className="inline-block w-[0.22em] h-[0.22em] rounded-full bg-[#FF981A] mx-[0.06em] shrink-0" />
            <span>in</span>
          </>
        )}
      </span>
    </span>
  )
}
