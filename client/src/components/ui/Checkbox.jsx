import React from 'react'

export default function Checkbox({
  checked = false,
  onChange,
  disabled = false,
  label,
  description,
  id,
  className = '',
  ...props
}) {
  const checkboxId = id || (label ? `cb-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined)

  return (
    <div className={`flex items-start gap-2.5 ${className}`}>
      <div className="flex items-center h-5">
        <input
          id={checkboxId}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange && onChange(e.target.checked)}
          className="w-4 h-4 text-orange-600 bg-white border-slate-300 rounded focus:ring-orange-500 focus:ring-offset-0 focus:ring-2 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 transition"
          {...props}
        />
      </div>
      {(label || description) && (
        <label
          htmlFor={checkboxId}
          className={`text-sm cursor-pointer select-none leading-tight ${
            disabled ? 'opacity-50 cursor-not-allowed' : 'text-slate-800'
          }`}
        >
          {label && <span className="font-medium block">{label}</span>}
          {description && <span className="text-xs text-slate-500 block mt-0.5">{description}</span>}
        </label>
      )}
    </div>
  )
}
