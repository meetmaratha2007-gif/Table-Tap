import React from 'react'

export default function SegmentedControl({
  options = [],
  value,
  onChange,
  size = 'md',
  className = '',
  ariaLabel = 'Options',
}) {
  const sizeMap = {
    sm: 'text-xs p-0.5 gap-0.5 min-h-[32px]',
    md: 'text-sm p-1 gap-1 min-h-[40px]',
    lg: 'text-base p-1.5 gap-1.5 min-h-[48px]',
  }

  const itemPadding = {
    sm: 'py-1 px-2.5',
    md: 'py-1.5 px-3.5',
    lg: 'py-2 px-4',
  }

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={`inline-flex items-center max-w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden bg-slate-100 rounded-xl border border-slate-200/80 ${sizeMap[size] || sizeMap.md} ${className}`}
    >
      {options.map((opt) => {
        const isSelected = opt.value === value
        const Icon = opt.icon

        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={isSelected}
            disabled={opt.disabled}
            onClick={() => onChange && onChange(opt.value)}
            className={`flex items-center justify-center gap-1.5 font-medium rounded-lg transition-all duration-150 select-none whitespace-nowrap shrink-0 ${
              itemPadding[size] || itemPadding.md
            } ${
              isSelected
                ? 'bg-white text-slate-900 shadow-sm border border-slate-200/60 font-semibold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
            } ${opt.disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
          >
            {Icon && <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />}
            <span>{opt.label}</span>
            {opt.badge !== undefined && (
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ml-0.5 ${
                  isSelected ? 'bg-orange-100 text-orange-700' : 'bg-slate-200 text-slate-600'
                }`}
              >
                {opt.badge}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
