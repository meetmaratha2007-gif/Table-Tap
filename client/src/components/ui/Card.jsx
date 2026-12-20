import React from 'react'

export function Card({
  children,
  className = '',
  onClick,
  hover = false,
  padding = 'default',
}) {
  const paddings = {
    none: 'p-0',
    sm: 'p-3',
    default: 'p-4 sm:p-5',
    lg: 'p-6',
  }

  const base =
    'bg-white rounded-xl border border-slate-200/80 shadow-card transition-all duration-200'
  const hoverStyles = hover
    ? 'hover:shadow-card-hover hover:border-slate-300 cursor-pointer'
    : ''

  return (
    <div
      onClick={onClick}
      className={`${base} ${hoverStyles} ${paddings[padding] || paddings.default} ${className}`}
    >
      {children}
    </div>
  )
}

export function StatCard({
  label,
  value,
  subtext,
  icon: Icon,
  variant = 'brand',
  loading = false,
  className = '',
}) {
  const iconVariants = {
    brand: 'bg-orange-50 text-orange-600 border-orange-100',
    success: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    info: 'bg-sky-50 text-sky-600 border-sky-100',
    warning: 'bg-amber-50 text-amber-600 border-amber-100',
    neutral: 'bg-slate-100 text-slate-600 border-slate-200',
  }

  return (
    <Card className={`relative overflow-hidden ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{label}</p>
          {loading ? (
            <div className="h-8 w-24 bg-slate-100 rounded animate-pulse my-1" />
          ) : (
            <h3 className="text-2xl font-bold text-slate-900 tracking-tight tabular-nums">
              {value}
            </h3>
          )}
          {subtext && <p className="text-xs text-slate-500">{subtext}</p>}
        </div>
        {Icon && (
          <div
            className={`p-2.5 rounded-xl border shrink-0 ${
              iconVariants[variant] || iconVariants.brand
            }`}
          >
            <Icon className="w-5 h-5" aria-hidden="true" />
          </div>
        )}
      </div>
    </Card>
  )
}

export default Card
