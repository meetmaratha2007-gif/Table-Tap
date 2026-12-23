import React, { useState } from 'react'
import { Receipt } from 'lucide-react'
import { StatusStepper } from './OrderStatusScreen'

export default function PastOrdersPanel({
  orders = [],
  lang = 'en',
  tableNumber,
  onOpenBill,
}) {
  const [isOpen, setIsOpen] = useState(true)

  const visibleOrders = (orders || []).filter((o) => o.status !== 'cancelled')
  if (visibleOrders.length === 0) return null

  return (
    <aside className="mx-4 mt-3 bg-white rounded-2xl border border-orange-200/90 shadow-2xs overflow-hidden">
      {/* Header bar */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-4 py-3 bg-orange-50/70 border-b border-orange-100/80 cursor-pointer min-h-[44px] text-left"
        aria-expanded={isOpen}
      >
        <div className="flex items-center gap-2">
          {/* Clipboard / receipt SVG icon */}
          <svg className="w-4 h-4 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          <h2 className="font-bold text-xs sm:text-sm text-orange-950">
            {lang === 'hi' ? 'टेबल पर आपके वर्तमान ऑर्डर' : 'Your orders at this table'}
          </h2>
          <span className="bg-orange-500 text-white text-[10px] font-extrabold px-1.5 py-0.2 rounded-full">
            {visibleOrders.length}
          </span>
        </div>
        <span className="text-xs text-orange-700 font-bold">
          {isOpen ? '▲' : '▼'}
        </span>
      </button>

      {/* Body with stepper for each active order */}
      {isOpen && (
        <div className="p-3 divide-y divide-slate-100 space-y-3">
          {visibleOrders.map((ord, idx) => (
            <div key={ord.orderNumber || idx} className="pt-2 first:pt-0 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-extrabold text-slate-900">
                  Order #{ord.orderNumber}
                </span>
                <span className="font-bold text-slate-700 tabular-nums">
                  ₹{ord.total}
                </span>
              </div>

              {/* Items summary */}
              <ul className="text-xs text-slate-600 space-y-0.5">
                {ord.items?.map((it, itemIdx) => (
                  <li key={itemIdx} className="flex justify-between text-[11px]">
                    <span className="text-slate-700 truncate pr-2">
                      {it.name}
                    </span>
                    <span className="font-semibold text-slate-500 shrink-0">
                      ×{it.quantity}
                    </span>
                  </li>
                ))}
              </ul>

              {/* Stepper */}
              <div className="pt-1">
                <StatusStepper status={ord.status} lang={lang} />
              </div>
            </div>
          ))}

          {onOpenBill && (
            <div className="pt-2">
              <button
                type="button"
                onClick={onOpenBill}
                className="w-full min-h-[40px] rounded-xl bg-stone-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Receipt className="w-3.5 h-3.5 text-orange-400" />
                <span>{lang === 'hi' ? 'बिल देखें और अनुरोध भेजें' : 'View Bill & Req for Bill'}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </aside>
  )
}
