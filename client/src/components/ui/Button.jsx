import React from 'react'
import Spinner from './Spinner'

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon: Icon,
  iconPosition = 'left',
  className = '',
  type = 'button',
  onClick,
  ...props
}) {
  const base =
    'inline-flex items-center justify-center font-medium transition-all duration-150 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none disabled:active:scale-100'

  const variants = {
    primary:
      'bg-orange-600 hover:bg-orange-700 text-white shadow-sm hover:shadow active:bg-orange-800',
    secondary:
      'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-sm active:bg-slate-100',
    ghost:
      'bg-transparent hover:bg-slate-100 text-slate-700 active:bg-slate-200',
    danger:
      'bg-rose-600 hover:bg-rose-700 text-white shadow-sm active:bg-rose-800',
    dangerGhost:
      'bg-transparent hover:bg-rose-50 text-rose-600 active:bg-rose-100',
    subtle:
      'bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200',
  }

  const sizes = {
    sm: 'text-xs px-3 py-1.5 rounded-md min-h-[36px] gap-1.5',
    md: 'text-sm px-4 py-2.5 rounded-lg min-h-[44px] gap-2',
    lg: 'text-base px-5 py-3 rounded-xl min-h-[48px] gap-2.5',
  }

  const iconSizes = {
    sm: 'w-4 h-4',
    md: 'w-4 h-4',
    lg: 'w-5 h-5',
  }

  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      className={`${base} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {loading ? (
        <>
          <Spinner size={size === 'lg' ? 'md' : 'sm'} className="text-current" />
          <span>{children}</span>
        </>
      ) : (
        <>
          {Icon && iconPosition === 'left' && (
            <Icon className={`shrink-0 ${iconSizes[size] || 'w-4 h-4'}`} aria-hidden="true" />
          )}
          <span>{children}</span>
          {Icon && iconPosition === 'right' && (
            <Icon className={`shrink-0 ${iconSizes[size] || 'w-4 h-4'}`} aria-hidden="true" />
          )}
        </>
      )}
    </button>
  )
}
