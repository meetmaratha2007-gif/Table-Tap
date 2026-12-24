import React, { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

export default function Drawer({
  isOpen = false,
  onClose,
  title,
  subtitle,
  children,
  footer,
  headerAction,
  width = 'md',
  className = '',
}) {
  const drawerRef = useRef(null)

  // Handle ESC key
  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose?.()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  // Scroll lock
  useEffect(() => {
    if (!isOpen) return
    const originalStyle = window.getComputedStyle(document.body).overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = originalStyle
    }
  }, [isOpen])

  if (!isOpen) return null

  const widthClasses = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-3xl',
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? 'drawer-title' : undefined}
      className="no-print print:hidden fixed inset-0 z-[100] h-[100dvh] overflow-hidden bg-slate-900/50 backdrop-blur-sm animate-fade-in flex justify-end"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.()
      }}
    >
      <div
        ref={drawerRef}
        className={`w-full h-full max-h-[100dvh] min-h-0 bg-white shadow-drawer border-l border-slate-200 flex flex-col transform animate-slide-in-right ${
          widthClasses[width] || widthClasses.md
        } ${className}`}
      >
        <div className="flex items-center justify-between gap-2 sm:gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 shrink-0">
          <div className="min-w-0 flex-1">
            {title && (
              <h2 id="drawer-title" className="text-base sm:text-lg font-bold text-slate-900 truncate">
                {title}
              </h2>
            )}
            {subtitle && <p className="text-xs text-slate-500 mt-0.5 truncate">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {headerAction}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              className="text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg p-2 transition shrink-0"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 overscroll-contain">{children}</div>

        {footer && (
          <div className="border-t border-slate-200 bg-white px-4 sm:px-6 py-3 pb-[max(0.85rem,env(safe-area-inset-bottom))] shrink-0 shadow-[0_-4px_16px_-4px_rgba(15,23,42,0.08)]">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  )
}
