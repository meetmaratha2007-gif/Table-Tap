import React from 'react'

/**
 * Premium, zero-weight inline SVG gourmet food illustrations.
 * Provides mouth-watering, warm culinary tiles when dish photos are not yet uploaded.
 * Automatically adapts by dish name / category and veg/non-veg status.
 */
export default function FoodPlaceholder({
  isVeg = true,
  dishName = '',
  compact = false,
  className = '',
}) {
  const isV = Boolean(isVeg)
  const name = (dishName || '').toLowerCase()

  // Detect culinary category from dish name
  const isDrink =
    name.includes('coffee') ||
    name.includes('chai') ||
    name.includes('tea') ||
    name.includes('shake') ||
    name.includes('soda') ||
    name.includes('drink') ||
    name.includes('beverage') ||
    name.includes('macchiato') ||
    name.includes('lime')

  const isSweet =
    name.includes('dessert') ||
    name.includes('ice cream') ||
    name.includes('halwa') ||
    name.includes('gulab') ||
    name.includes('sweet') ||
    name.includes('kheer') ||
    name.includes('cake')

  const isBread =
    name.includes('roti') ||
    name.includes('naan') ||
    name.includes('paratha') ||
    name.includes('kulcha') ||
    name.includes('bread')

  const isSnack =
    name.includes('tikka') ||
    name.includes('roll') ||
    name.includes('corn') ||
    name.includes('crispy') ||
    name.includes('kebab') ||
    name.includes('starter') ||
    name.includes('fry') ||
    name.includes('pakoda')

  // Warm, appetizing color gradients by type
  let gradientClass = isV
    ? 'from-emerald-50 via-teal-50/60 to-emerald-100/70 text-emerald-700'
    : 'from-amber-50 via-orange-50 to-rose-100 text-orange-700'

  let accentColor = isV ? '#0F8A3B' : '#C2410C'

  if (isDrink) {
    gradientClass = 'from-amber-100/90 via-orange-50 to-amber-200/60 text-amber-800'
    accentColor = '#B45309'
  } else if (isSweet) {
    gradientClass = 'from-rose-100/80 via-pink-50 to-amber-100/60 text-rose-700'
    accentColor = '#BE123C'
  } else if (isBread) {
    gradientClass = 'from-yellow-100/80 via-amber-50 to-orange-100/60 text-amber-800'
    accentColor = '#B45309'
  } else if (isSnack) {
    gradientClass = isV
      ? 'from-amber-100/70 via-emerald-50/50 to-teal-100/60 text-emerald-800'
      : 'from-orange-100 via-amber-50 to-rose-100 text-orange-700'
    accentColor = isV ? '#0F8A3B' : '#EA580C'
  }

  return (
    <div
      role="img"
      aria-label={dishName || (isV ? 'Vegetarian dish' : 'Non-vegetarian dish')}
      className={`w-full h-full flex flex-col items-center justify-center relative overflow-hidden select-none bg-gradient-to-br ${gradientClass} ${className}`}
    >
      {/* Background warm radiant glow */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-white/60 via-transparent to-black/5 opacity-80" />

      {/* Decorative culinary background rings */}
      <div className="absolute -top-8 -right-8 w-24 h-24 rounded-full border border-black/5 pointer-events-none" />
      <div className="absolute -bottom-8 -left-8 w-24 h-24 rounded-full border border-black/5 pointer-events-none" />

      {/* Food Icon Graphic */}
      <div className="relative z-10 flex items-center justify-center transform transition-transform duration-300">
        {isDrink ? (
          // Cup / Beverage with steam
          <svg className={`${compact ? 'w-5 h-5' : 'w-8 h-8'} opacity-90 drop-shadow-xs`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
            <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
            <line x1="6" y1="2" x2="6" y2="4" />
            <line x1="10" y1="2" x2="10" y2="4" />
            <line x1="14" y1="2" x2="14" y2="4" />
          </svg>
        ) : isSweet ? (
          // Ice cream / Dessert cup
          <svg className={`${compact ? 'w-5 h-5' : 'w-8 h-8'} opacity-90 drop-shadow-xs`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="m7 11 4.3 8.6a1.5 1.5 0 0 0 2.7 0L18 11" />
            <path d="M5.5 11a4.5 4.5 0 1 1 9 0" />
            <path d="M9.5 11a4.5 4.5 0 1 1 9 0" />
            <circle cx="12" cy="5" r="1.5" fill="currentColor" fillOpacity="0.3" />
          </svg>
        ) : isBread ? (
          // Naan / Bread
          <svg className={`${compact ? 'w-5 h-5' : 'w-8 h-8'} opacity-90 drop-shadow-xs`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <ellipse cx="12" cy="12" rx="9" ry="6" />
            <path d="M8 11c1-1 3-1 4 0" />
            <path d="M12 13c1 1 3 1 4 0" />
            <circle cx="9" cy="10" r="0.8" fill="currentColor" />
            <circle cx="14" cy="11" r="0.8" fill="currentColor" />
            <circle cx="11" cy="14" r="0.8" fill="currentColor" />
          </svg>
        ) : isV ? (
          // Vegetarian Fresh Bowl & Herb
          <svg className={`${compact ? 'w-5 h-5' : 'w-8 h-8'} opacity-90 drop-shadow-xs`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 11a8 8 0 0 0 16 0H4z" fill="currentColor" fillOpacity="0.15" />
            <path d="M7 19h10" />
            <path d="M12 11V5" />
            <path d="M12 5c2-2 5-2 5 1s-3 3-5 1z" fill="currentColor" fillOpacity="0.35" />
            <path d="M12 7c-2-2-5-2-5 1s3 3 5 1z" fill="currentColor" fillOpacity="0.35" />
          </svg>
        ) : (
          // Non-veg Sizzling Cloche Dome
          <svg className={`${compact ? 'w-5 h-5' : 'w-8 h-8'} opacity-90 drop-shadow-xs`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 18h18" />
            <path d="M4 18a8 8 0 0 1 16 0" fill="currentColor" fillOpacity="0.15" />
            <circle cx="12" cy="7" r="1.5" fill="currentColor" />
            <path d="M9 4c0-1 .5-2 1-2" />
            <path d="M14 4c0-1 .5-2 1-2" />
          </svg>
        )}
      </div>

      {/* Fresh Food Badge (hidden in compact 40px thumbnails so text never clips) */}
      {!compact && (
        <div className="relative z-10 flex items-center gap-1 mt-1">
          <span
            className="w-1.5 h-1.5 rounded-full"
            style={{ backgroundColor: accentColor }}
          />
          <span
            className="text-[9px] font-extrabold uppercase tracking-wider opacity-85"
            style={{ color: accentColor }}
          >
            {isDrink ? 'Fresh Drink' : isSweet ? 'Dessert' : isV ? 'Pure Veg' : 'Special'}
          </span>
        </div>
      )}
    </div>
  )
}
