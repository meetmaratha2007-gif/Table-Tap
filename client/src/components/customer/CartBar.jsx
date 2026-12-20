import React, { useState, useEffect } from 'react'
import { ArrowRight } from 'lucide-react'

export default function CartBar({
  cartItemCount = 0,
  cartTotal = 0,
  onOpenCart,
  lang = 'en',
}) {
  const [bump, setBump] = useState(false)

  useEffect(() => {
    if (cartItemCount > 0) {
      setBump(true)
      const timer = setTimeout(() => setBump(false), 220)
      return () => clearTimeout(timer)
    }
  }, [cartItemCount, cartTotal])

  if (cartItemCount === 0) return null

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 sm:pb-4 pointer-events-none animate-slide-up">
      <div className="max-w-[430px] mx-auto pointer-events-auto bg-white/95 backdrop-blur-md border-t sm:border border-stone-200/90 sm:rounded-2xl px-4 py-3 shadow-2xl shadow-slate-900/15 flex items-center justify-between gap-3">
        {/* Left: Item Count & Total */}
        <div
          className={`transition-transform duration-200 ${
            bump ? 'animate-bump scale-102' : ''
          }`}
        >
          <span className="text-[11px] font-medium text-slate-500 block leading-tight tabular-nums">
            {cartItemCount} {lang === 'hi' ? 'आइटम' : cartItemCount === 1 ? 'item' : 'items'}
          </span>
          <span className="font-black text-lg text-slate-900 tabular-nums tracking-tight block">
            ₹{cartTotal}
          </span>
        </div>

        {/* Right: Place Order / View Cart CTA */}
        <button
          type="button"
          onClick={onOpenCart}
          className="h-10 px-5 bg-orange-500 hover:bg-orange-600 active:scale-95 text-white font-bold rounded-xl text-xs transition-all shadow-sm flex items-center gap-1.5 cursor-pointer select-none shrink-0"
        >
          <span>{lang === 'hi' ? 'ऑर्डर देखें' : 'Place Order'}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  )
}
