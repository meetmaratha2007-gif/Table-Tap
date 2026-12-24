import React, { useState } from 'react'
import { Receipt, ChevronUp, ChevronDown } from 'lucide-react'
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
    <aside className="mx-4 mt-3 bg-white rounded-2xl border border-[#EAE5DD] overflow-hidden">
      {/* Header bar */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-4 py-3 border-b border-[#F2EEE8] cursor-pointer min-h-[44px] text-left"
        aria-expanded={isOpen}
      >
        <div className="flex items-center gap-2">
          <svg
            className="w-4 h-4 text-[#0284C7]"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
            />
          </svg>
          <h2 className="font-bold text-[13px] text-[#161412]">
            {lang === 'hi' ? 'टेबल पर आपके वर्तमान ऑर्डर' : 'Your orders at this table'}
          </h2>
          <span className="bg-[#0284C7] text-white text-[10px] font-bold px-2 py-0.5 rounded-full tabular-nums">
            {visibleOrders.length}
          </span>
        </div>
        {isOpen ? (
          <ChevronUp className="w-4 h-4 text-[#0284C7]" />
        ) : (
          <ChevronDown className="w-4 h-4 text-[#0284C7]" />
        )}
      </button>

      {/* Body with stepper for each active order */}
      {isOpen && (
        <div className="p-3.5 divide-y divide-[#F2EEE8] space-y-3">
          {visibleOrders.map((ord, idx) => (
            <div key={ord.orderNumber || idx} className="pt-2.5 first:pt-0 space-y-2">
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-extrabold text-[#161412]">
                  Order #{ord.orderNumber}
                </span>
                <span className="font-bold text-[#161412] tabular-nums">
                  ₹{ord.total}
                </span>
              </div>

              <ul className="space-y-0.5">
                {ord.items?.map((it, itemIdx) => (
                  <li key={itemIdx} className="flex justify-between text-xs">
                    <span className="text-[#57534E] truncate pr-2">{it.name}</span>
                    <span className="font-semibold text-[#78716C] shrink-0 tabular-nums">
                      ×{it.quantity}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="pt-1">
                <StatusStepper status={ord.status} lang={lang} />
              </div>
            </div>
          ))}

          {onOpenBill && (
            <div className="pt-3">
              <button
                type="button"
                onClick={onOpenBill}
                className="w-full h-11 rounded-xl bg-[#1E1A16] hover:bg-[#14110E] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Receipt className="w-4 h-4 text-[#F59E0B]" />
                <span>{lang === 'hi' ? 'बिल देखें और अनुरोध भेजें' : 'View Bill & Req for Bill'}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </aside>
  )
}
