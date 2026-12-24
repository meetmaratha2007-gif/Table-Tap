import React from 'react'
import { Gamepad2 } from 'lucide-react'

const STATUS_STEPS = [
  { key: 'placed', en: 'Received', hi: 'प्राप्त हुआ' },
  { key: 'with_staff', en: 'In kitchen', hi: 'किचन में' },
  { key: 'ready', en: 'Ready', hi: 'तैयार' },
  { key: 'served', en: 'Served', hi: 'परोस दिया' },
]

export function StatusStepper({ status = 'placed', lang = 'en' }) {
  if (status === 'cancelled') {
    return (
      <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-center text-xs font-bold text-rose-700">
        {lang === 'hi' ? 'यह ऑर्डर रद्द कर दिया गया है' : 'This order has been cancelled'}
      </div>
    )
  }

  const stepOrder = ['placed', 'with_staff', 'ready', 'served']
  const currentIndex = Math.max(0, stepOrder.indexOf(status))

  return (
    <div className="py-1.5">
      <div className="flex items-center justify-between relative">
        {/* Continuous connector line */}
        <div className="absolute left-7 right-7 top-3.5 h-[2px] bg-[#E6E0D8] -z-0">
          <div
            className="h-full bg-[#10B981] transition-all duration-500"
            style={{
              width: `${(currentIndex / (STATUS_STEPS.length - 1)) * 100}%`,
            }}
          />
        </div>

        {STATUS_STEPS.map((step, idx) => {
          const isDone = idx <= currentIndex
          const isCurrent = idx === currentIndex

          return (
            <div key={step.key} className="flex flex-col items-center relative z-10 min-w-[54px]">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold transition-all duration-300 ${
                  isDone
                    ? 'bg-[#10B981] text-white'
                    : 'bg-white border-2 border-[#D9D3CA] text-[#8C847B]'
                } ${isCurrent ? 'ring-4 ring-[#D1FAE5]' : ''}`}
              >
                {isDone ? '✓' : idx + 1}
              </div>
              <span
                className={`text-[11px] mt-1.5 text-center whitespace-nowrap ${
                  isCurrent
                    ? 'font-bold text-[#10B981]'
                    : isDone
                    ? 'font-semibold text-[#1A1512]'
                    : 'font-medium text-[#8C847B]'
                }`}
              >
                {lang === 'hi' ? step.hi : step.en}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default function OrderStatusScreen({
  order,
  tableNumber,
  onDismiss,
  onOpenGames,
  lang = 'en',
}) {
  if (!order) return null

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl text-center animate-scale-in">
        {/* ── Animated Checkmark Icon ── */}
        <div className="w-16 h-16 mx-auto mb-3">
          <svg className="w-16 h-16 text-emerald-500" viewBox="0 0 48 48" fill="none">
            <circle
              cx="24"
              cy="24"
              r="21"
              className="stroke-emerald-100"
              strokeWidth="3.5"
            />
            <path
              d="M14 24l7 7 13-13"
              className="stroke-emerald-500 animate-check-draw"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="48"
              strokeDashoffset="48"
            />
          </svg>
        </div>

        <h3 className="font-bold text-lg text-slate-900 mb-1">
          {lang === 'hi' ? 'ऑर्डर दर्ज हो गया!' : 'Order Placed!'}
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          {lang === 'hi'
            ? `ऑर्डर #${order.orderNumber} किचन में भेजा जा रहा है।`
            : `Order #${order.orderNumber} sent to kitchen.`}
        </p>

        {/* ── Live Status Stepper ── */}
        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 mb-4 text-left">
          <div className="flex justify-between items-center mb-3 pb-2 border-b border-slate-200/60 text-xs">
            <span className="font-bold text-slate-800">
              Order #{order.orderNumber}
            </span>
            <span className="text-slate-500 font-semibold">
              Table {order.tableNumber || tableNumber}
            </span>
          </div>

          <StatusStepper status={order.status} lang={lang} />

          <div className="flex justify-between border-t border-slate-200/60 pt-2.5 mt-2 font-bold text-slate-900 text-xs">
            <span>{lang === 'hi' ? 'कुल राशि' : 'Order Total'}</span>
            <span className="text-sm font-extrabold text-orange-600">₹{order.total}</span>
          </div>
        </div>

        {/* ── Action Buttons ── */}
        <div className="space-y-2">
          {onOpenGames && (
            <button
              type="button"
              onClick={onOpenGames}
              className="w-full min-h-[46px] bg-slate-900 hover:bg-slate-800 text-amber-300 font-bold rounded-2xl text-xs flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer select-none"
            >
              <Gamepad2 className="w-4 h-4" />
              <span>
                {lang === 'hi'
                  ? 'इंतज़ार में गेम खेलें (टेबल / कैफे)'
                  : 'Play Games While Waiting'}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            className="w-full min-h-[46px] bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-2xl text-xs transition-all shadow-sm cursor-pointer select-none"
          >
            {lang === 'hi' ? 'और व्यंजन देखें' : 'Order More Items'}
          </button>
        </div>
      </div>
    </div>
  )
}
