import React, { useState } from 'react'
import { Receipt, ChevronUp } from 'lucide-react'
import { StatusStepper } from './OrderStatusScreen'

export default function PastOrdersPanel({
  orders = [],
  lang = 'en',
  onOpenBill,
}) {
  const [isOpen, setIsOpen] = useState(true)

  const visibleOrders = (orders || []).filter((o) => o.status !== 'cancelled')
  if (visibleOrders.length === 0) return null

  return (
    <aside className="mx-4 mt-2.5 bg-white rounded-2xl border border-[#EAE4DC] overflow-hidden shadow-[0_1px_4px_rgba(26,21,18,0.03)]">
      {/* Header bar */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-4 py-3 bg-[#F8F5F0] border-b border-[#EFEAE2] cursor-pointer min-h-[44px] text-left"
        aria-expanded={isOpen}
      >
        <div className="flex items-center gap-2">
          <svg
            className="w-4 h-4 text-[#0284C7] shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="1.9"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
            />
          </svg>
          <h2 className="font-bold text-[13px] text-[#1A1512]">
            {lang === 'hi' ? 'टेबल पर आपके वर्तमान ऑर्डर' : 'Your orders at this table'}
          </h2>
          <span className="w-5 h-5 rounded-full bg-[#0284C7] text-white text-[11px] font-bold font-mono flex items-center justify-center tabular-nums">
            {visibleOrders.length}
          </span>
        </div>
        <ChevronUp
          className={`w-4 h-4 text-[#0284C7] transition-transform duration-200 ${
            isOpen ? 'rotate-0' : 'rotate-180'
          }`}
        />
      </button>

      {/* Body with stepper for each active order */}
      {isOpen && (
        <div className="p-4 divide-y divide-[#EFEAE2] space-y-3">
          {visibleOrders.map((ord, idx) => (
            <div key={ord.orderNumber || idx} className="pt-3 first:pt-0 space-y-2">
              <div className="flex items-center justify-between text-[13.5px]">
                <span className="font-bold text-[#1A1512]">
                  Order #{ord.orderNumber}
                </span>
                <span className="font-bold text-[#1A1512] font-mono tabular-nums">
                  ₹{ord.total}
                </span>
              </div>

              <ul className="space-y-0.5">
                {ord.items?.map((it, itemIdx) => (
                  <li key={itemIdx} className="flex justify-between text-[12.5px]">
                    <span className="text-[#6E675F] truncate pr-2">{it.name}</span>
                    <span className="font-medium text-[#6E675F] font-mono shrink-0 tabular-nums">
                      ×{it.quantity}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="pt-1.5">
                <StatusStepper status={ord.status} lang={lang} />
              </div>
            </div>
          ))}

          {onOpenBill && (
            <div className="pt-3.5">
              <button
                type="button"
                onClick={onOpenBill}
                className="w-full h-11 rounded-full bg-[#1C1613] hover:bg-[#120E0C] text-white text-[13px] font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-[0_2px_8px_rgba(26,21,18,0.14)]"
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
