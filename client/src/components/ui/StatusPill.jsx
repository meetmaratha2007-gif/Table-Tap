import React from 'react'

export function Badge({
  children,
  variant = 'neutral',
  size = 'md',
  dot = false,
  className = '',
}) {
  const variants = {
    neutral: 'bg-slate-100 text-slate-700 border-slate-200',
    brand: 'bg-orange-50 text-orange-700 border-orange-200',
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    warning: 'bg-amber-50 text-amber-700 border-amber-200',
    danger: 'bg-rose-50 text-rose-700 border-rose-200',
    info: 'bg-sky-50 text-sky-700 border-sky-200',
    // Order statuses
    placed: 'bg-amber-50 text-amber-700 border-amber-300',
    with_staff: 'bg-sky-50 text-sky-700 border-sky-300',
    ready: 'bg-emerald-50 text-emerald-700 border-emerald-300',
    served: 'bg-slate-100 text-slate-600 border-slate-200',
    cancelled: 'bg-rose-50 text-rose-700 border-rose-300',
  }

  const dotColors = {
    neutral: 'bg-slate-400',
    brand: 'bg-orange-500',
    success: 'bg-emerald-500',
    warning: 'bg-amber-500',
    danger: 'bg-rose-500',
    info: 'bg-sky-500',
    placed: 'bg-amber-500',
    with_staff: 'bg-sky-500',
    ready: 'bg-emerald-500',
    served: 'bg-slate-400',
    cancelled: 'bg-rose-500',
  }

  const sizes = {
    sm: 'text-[11px] px-1.5 py-0.5 gap-1 font-medium',
    md: 'text-xs px-2.5 py-1 gap-1.5 font-semibold',
    lg: 'text-sm px-3 py-1.5 gap-2 font-semibold',
  }

  return (
    <span
      className={`inline-flex items-center rounded-full border leading-none tracking-tight uppercase ${
        variants[variant] || variants.neutral
      } ${sizes[size] || sizes.md} ${className}`}
    >
      {dot && (
        <span
          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
            dotColors[variant] || dotColors.neutral
          }`}
          aria-hidden="true"
        />
      )}
      <span>{children}</span>
    </span>
  )
}

export function WaitTimePill({ minutes = 0, className = '' }) {
  let color = 'bg-emerald-50 text-emerald-700 border-emerald-300'
  let dotColor = 'bg-emerald-500'

  if (minutes > 10) {
    color = 'bg-rose-50 text-rose-700 border-rose-300 font-bold'
    dotColor = 'bg-rose-500 animate-pulse'
  } else if (minutes >= 5) {
    color = 'bg-amber-50 text-amber-700 border-amber-300 font-semibold'
    dotColor = 'bg-amber-500'
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-xs tabular-nums ${color} ${className}`}
      title={`Waiting for ${minutes} minutes`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
      <span>{minutes}m wait</span>
    </span>
  )
}

/**
 * Standard Indian Veg/Non-Veg Mark:
 * Green/Red border square with filled circle in the center.
 */
export function FoodMark({ isVeg = true, size = 'md', className = '' }) {
  const isV = Boolean(isVeg)
  const color = isV ? 'border-[#0F8A3B] text-[#0F8A3B]' : 'border-[#B3261E] text-[#B3261E]'
  const dotColor = isV ? 'bg-[#0F8A3B]' : 'bg-[#B3261E]'

  const sizeClasses = {
    sm: 'w-3.5 h-3.5 p-0.5 rounded-[3px] border',
    md: 'w-4 h-4 p-0.5 rounded-[4px] border-[1.5px]',
    lg: 'w-5 h-5 p-0.5 rounded-[5px] border-2',
  }

  return (
    <div
      role="img"
      aria-label={isV ? 'Vegetarian' : 'Non-Vegetarian'}
      title={isV ? 'Vegetarian' : 'Non-Vegetarian'}
      className={`inline-flex items-center justify-center shrink-0 bg-white ${color} ${
        sizeClasses[size] || sizeClasses.md
      } ${className}`}
    >
      <div className={`w-full h-full rounded-full ${dotColor}`} />
    </div>
  )
}

export default Badge
