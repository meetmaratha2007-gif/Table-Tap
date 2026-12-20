import React from 'react'
import Spinner from './Spinner'

export default function IconButton({
  icon: Icon,
  children,
  'aria-label': ariaLabel,
  title,
  variant = 'ghost',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  onClick,
  ...props
}) {
  const base =
    'inline-flex items-center justify-center font-medium transition-all duration-150 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 active:scale-95 disabled:opacity-50 disabled:pointer-events-none rounded-lg'

  const variants = {
    ghost: 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 active:bg-slate-200',
    secondary: 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-sm active:bg-slate-100',
    primary: 'bg-orange-600 hover:bg-orange-700 text-white shadow-sm active:bg-orange-800',
    danger: 'text-rose-600 hover:bg-rose-50 active:bg-rose-100',
  }

  const sizes = {
    sm: 'w-8 h-8 min-w-[32px] min-h-[32px] text-xs',
    md: 'w-10 h-10 min-w-[40px] min-h-[40px] text-sm',
    lg: 'w-12 h-12 min-w-[44px] min-h-[44px] text-base',
  }

  const label = ariaLabel || title || 'Action'

  return (
    <button
      type={type}
      aria-label={label}
      title={title || ariaLabel}
      disabled={disabled || loading}
      onClick={onClick}
      className={`${base} ${variants[variant] || variants.ghost} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {loading ? (
        <Spinner size="xs" className="text-current" />
      ) : Icon ? (
        <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
      ) : (
        children
      )}
    </button>
  )
}
