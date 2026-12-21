import React, { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

export default function BottomSheet({
  isOpen = false,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxHeight = 'max-h-[85vh]',
  className = '',
}) {
  const sheetRef = useRef(null)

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

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? 'sheet-title' : undefined}
      className="fixed inset-0 z-[100] h-[100dvh] flex items-end justify-center bg-slate-900/60 backdrop-blur-sm animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.()
      }}
    >
      <div
        ref={sheetRef}
        className={`w-full sm:max-w-[430px] bg-white rounded-t-3xl shadow-sheet border-t border-x border-slate-200/80 flex flex-col transform animate-slide-up ${maxHeight} ${className}`}
      >
        {/* Grab Handle */}
        <div className="pt-3 pb-1 flex justify-center shrink-0 cursor-pointer" onClick={onClose}>
          <div className="w-12 h-1.5 bg-slate-300 rounded-full" />
        </div>

        {(title || subtitle) && (
          <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-slate-100 shrink-0">
            <div className="min-w-0">
              {title && (
                <h3 id="sheet-title" className="text-base font-bold text-slate-900 truncate">
                  {title}
                </h3>
              )}
              {subtitle && <p className="text-xs text-slate-500 truncate">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sheet"
              className="text-slate-400 hover:text-slate-600 p-2 rounded-lg hover:bg-slate-100 transition shrink-0"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}

        <div className={`flex-1 overflow-y-auto px-4 sm:px-5 py-4 overscroll-contain ${footer ? '' : 'pb-[max(1.25rem,env(safe-area-inset-bottom))]'}`}>{children}</div>

        {footer && (
          <div className="border-t border-slate-100 bg-white px-4 sm:px-5 py-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  )
}
