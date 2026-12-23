import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { WHATSAPP_URL } from '../content'

const PLANS = [
  {
    id: 'monthly',
    topBar: 'Flexible',
    name: 'Monthly',
    price: '₹1,499',
    billed: 'Billed every month',
    savings: null,
    featured: false,
    mobileOrder: 'order-2 md:order-1',
    msg: 'Hi TableTap! I want to start the 14-day free trial for the Monthly plan (₹1,499/mo).',
  },
  {
    id: 'annually',
    topBar: 'Best value',
    name: 'Annually',
    price: '₹499',
    billed: 'Billed ₹5,988 every year',
    savings: 'Save 67% vs monthly',
    featured: true,
    mobileOrder: 'order-1 md:order-2',
    msg: 'Hi TableTap! I want to start the 14-day free trial for the Annual plan (₹499/mo, ₹5,988/year).',
  },
  {
    id: 'quarterly',
    topBar: '3 months',
    name: 'Quarterly',
    price: '₹799',
    billed: 'Billed ₹2,397 every quarter',
    savings: 'Save 47% vs monthly',
    featured: false,
    mobileOrder: 'order-3 md:order-3',
    msg: 'Hi TableTap! I want to start the 14-day free trial for the Quarterly plan (₹799/mo, ₹2,397/quarter).',
  },
]

const DEMO_WHATSAPP_URL = `${WHATSAPP_URL}?text=${encodeURIComponent(
  'Hi TableTap! I would like a quick demo for my cafe.'
)}`

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col justify-between antialiased selection:bg-amber-500 selection:text-black">
      {/* Subtle Top Bar */}
      <header className="w-full max-w-4xl mx-auto px-5 pt-5 flex items-center justify-between">
        <Link to="/" className="inline-flex items-center gap-2.5">
          <img
            src="/tabletap-logo.png"
            alt="TableTap"
            className="w-7 h-7 rounded-lg shrink-0"
          />
          <span className="text-sm font-bold tracking-tight text-white">
            Table<span className="text-amber-400">Tap</span>
          </span>
        </Link>

        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-white/55 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Home</span>
        </Link>
      </header>

      {/* Main Centered Pricing Layout */}
      <main className="w-full max-w-4xl mx-auto px-5 py-12 sm:py-16 flex-1 flex flex-col justify-center">
        {/* Title */}
        <div className="text-center mb-10 sm:mb-12">
          <p className="text-amber-400 text-xs sm:text-[13px] font-semibold tracking-wide mb-2">
            TableTap · ₹0 commission
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Choose your plan
          </h1>
        </div>

        {/* 3 Compact Cards (Annually first on mobile, center & elevated on desktop) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          {PLANS.map((plan) => {
            const waHref = `${WHATSAPP_URL}?text=${encodeURIComponent(plan.msg)}`
            return (
              <div
                key={plan.id}
                className={`${plan.mobileOrder} rounded-2xl overflow-hidden flex flex-col transition-all ${
                  plan.featured
                    ? 'bg-[#15120d] border border-amber-400 shadow-[0_0_50px_-18px_rgba(245,158,11,0.5)] md:scale-[1.03]'
                    : 'bg-[#141414] border border-white/[0.1] hover:border-white/[0.2]'
                }`}
              >
                {/* Top Label Bar */}
                <div
                  className={`py-2 px-4 text-center text-xs font-semibold tracking-wide ${
                    plan.featured
                      ? 'bg-amber-400 text-black'
                      : 'bg-white/[0.06] text-white/75 border-b border-white/[0.06]'
                  }`}
                >
                  {plan.topBar}
                </div>

                {/* Card Body */}
                <div className="px-6 py-7 flex flex-col items-center text-center">
                  <h2 className="text-lg font-bold text-white tracking-tight">
                    {plan.name}
                  </h2>

                  <div className="mt-3 flex items-baseline justify-center gap-1">
                    <span className="text-4xl sm:text-[42px] font-extrabold text-white tracking-tight tabular-nums leading-none">
                      {plan.price}
                    </span>
                    <span className="text-sm text-white/55 font-medium">/mo</span>
                  </div>

                  <p className="text-xs text-white/50 mt-2.5">{plan.billed}</p>

                  {plan.savings ? (
                    <span className="mt-3 inline-block px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-300 text-[11px] font-semibold">
                      {plan.savings}
                    </span>
                  ) : (
                    <span className="mt-3 h-6 hidden md:block" aria-hidden="true" />
                  )}

                  <a
                    href={waHref}
                    target="_blank"
                    rel="noreferrer"
                    className={`mt-6 w-full h-11 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center transition ${
                      plan.featured
                        ? 'bg-amber-400 hover:bg-amber-300 text-black'
                        : 'bg-transparent hover:bg-amber-400/10 border border-amber-400/45 text-amber-300'
                    }`}
                  >
                    Start free trial
                  </a>
                </div>
              </div>
            )
          })}
        </div>

        {/* Clean 2-Line Footnote */}
        <div className="text-center mt-9 space-y-2 text-xs sm:text-[13px]">
          <p className="text-white/65">
            Every plan: QR table ordering · Live kitchen alerts · WhatsApp CRM · Google Sheets billing
          </p>
          <p className="text-white/50">
            14-day free trial · No card needed ·{' '}
            <a
              href={DEMO_WHATSAPP_URL}
              target="_blank"
              rel="noreferrer"
              className="text-amber-400 hover:text-amber-300 underline underline-offset-4 transition-colors"
            >
              WhatsApp demo
            </a>
          </p>
        </div>
      </main>

      <footer className="pb-5 text-center text-[11px] text-white/25">
        © {new Date().getFullYear()} TableTap
      </footer>
    </div>
  )
}
