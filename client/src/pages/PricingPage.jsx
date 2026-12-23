import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Snowflake, Gift } from 'lucide-react'
import { WHATSAPP_URL } from '../content'

const PLANS = [
  {
    id: 'monthly',
    topBar: 'Flexible · 50% OFF',
    name: 'Monthly',
    originalPrice: '₹2,999',
    price: '₹1,499',
    billed: 'Billed every month',
    savings: 'Christmas price · Save ₹1,500/mo',
    featured: false,
    mobileOrder: 'order-2 md:order-1',
    msg: 'Hi TableTap! I want to claim the Christmas Special Offer for the Monthly plan (₹1,499/mo, regular ₹2,999/mo) with the 14-day free trial.',
  },
  {
    id: 'annually',
    topBar: 'Best value · 67% OFF',
    name: 'Annually',
    originalPrice: '₹1,499',
    price: '₹499',
    billed: 'Billed ₹5,988/year',
    wasBilled: '₹17,988/year',
    savings: 'Save ₹12,000 this Christmas',
    featured: true,
    mobileOrder: 'order-1 md:order-2',
    msg: 'Hi TableTap! I want to claim the Christmas Special Offer for the Annual plan (₹499/mo · ₹5,988/year, regular ₹1,499/mo) with the 14-day free trial.',
  },
  {
    id: 'quarterly',
    topBar: '3 months · 60% OFF',
    name: 'Quarterly',
    originalPrice: '₹1,999',
    price: '₹799',
    billed: 'Billed ₹2,397/quarter',
    wasBilled: '₹5,997/quarter',
    savings: 'Save ₹3,600 this Christmas',
    featured: false,
    mobileOrder: 'order-3 md:order-3',
    msg: 'Hi TableTap! I want to claim the Christmas Special Offer for the Quarterly plan (₹799/mo · ₹2,397/quarter, regular ₹1,999/mo) with the 14-day free trial.',
  },
]

const SNOWFLAKES = [
  { left: '5%', size: 12, delay: '0s', duration: '11s', opacity: 0.35 },
  { left: '14%', size: 8, delay: '3s', duration: '14s', opacity: 0.25 },
  { left: '24%', size: 10, delay: '1.5s', duration: '12s', opacity: 0.3 },
  { left: '36%', size: 14, delay: '5s', duration: '16s', opacity: 0.2 },
  { left: '48%', size: 9, delay: '2s', duration: '13s', opacity: 0.28 },
  { left: '60%', size: 11, delay: '4s', duration: '15s', opacity: 0.24 },
  { left: '72%', size: 13, delay: '0.8s', duration: '12.5s', opacity: 0.32 },
  { left: '83%', size: 8, delay: '6s', duration: '14.5s', opacity: 0.26 },
  { left: '92%', size: 12, delay: '2.5s', duration: '13.5s', opacity: 0.3 },
]

const DEMO_WHATSAPP_URL = `${WHATSAPP_URL}?text=${encodeURIComponent(
  'Hi TableTap! I would like a quick demo and details on the Christmas Special Offer.'
)}`

export default function PricingPage() {
  return (
    <div className="relative min-h-screen bg-[#0a0a0a] text-white flex flex-col justify-between overflow-x-clip antialiased selection:bg-amber-500 selection:text-black">
      {/* Subtle Pure-CSS Snowfall Keyframes */}
      <style>{`
        @keyframes ttSnowfall {
          0% { transform: translateY(-20px) translateX(0px) rotate(0deg); }
          50% { transform: translateY(50vh) translateX(14px) rotate(180deg); }
          100% { transform: translateY(105vh) translateX(-10px) rotate(360deg); }
        }
        @keyframes ttSleighFloat {
          0%, 100% { transform: translateY(0px) rotate(-0.8deg); }
          50% { transform: translateY(-6px) rotate(0.8deg); }
        }
        .tt-snowflake {
          animation-name: ttSnowfall;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
        }
        .tt-sleigh-float {
          animation: ttSleighFloat 4.5s ease-in-out infinite;
        }
      `}</style>

      {/* Festive Ambient Background Glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
        <div className="absolute -top-24 -left-24 w-[420px] h-[420px] rounded-full bg-red-600/12 blur-[120px]" />
        <div className="absolute -top-20 -right-20 w-[420px] h-[420px] rounded-full bg-emerald-600/10 blur-[120px]" />
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[560px] h-[260px] rounded-full bg-amber-500/8 blur-[130px]" />

        {SNOWFLAKES.map((f, i) => (
          <Snowflake
            key={i}
            className="tt-snowflake absolute -top-6 text-white"
            style={{
              left: f.left,
              width: f.size,
              height: f.size,
              opacity: f.opacity,
              animationDelay: f.delay,
              animationDuration: f.duration,
            }}
          />
        ))}
      </div>

      {/* Top Christmas Offer Ribbon */}
      <div className="relative z-10 w-full bg-gradient-to-r from-[#7f1d1d] via-[#991b1b] to-[#14532d] border-b border-amber-400/25">
        <div className="max-w-4xl mx-auto px-4 py-2 flex items-center justify-center gap-2 text-[11px] sm:text-xs font-semibold tracking-wide text-amber-100">
          <Gift className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span>Christmas Special Sale — Up to 67% OFF on TableTap Plans</span>
          <Snowflake className="w-3.5 h-3.5 text-amber-200/80 shrink-0 hidden sm:inline" />
        </div>
      </div>

      {/* Subtle Top Bar */}
      <header className="relative z-10 w-full max-w-4xl mx-auto px-5 pt-5 flex items-center justify-between">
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
      <main className="relative z-10 w-full max-w-4xl mx-auto px-5 py-6 sm:py-8 flex-1 flex flex-col justify-center">
        {/* Santa Sleigh + Title */}
        <div className="flex flex-col items-center text-center mb-8 sm:mb-10">
          <div className="relative mb-3 sm:mb-4 flex items-center justify-center">
            <div
              className="pointer-events-none absolute inset-0 rounded-full bg-amber-400/10 blur-2xl scale-90"
              aria-hidden="true"
            />
            <img
              src="/santa-sleigh.png"
              alt="Santa sleigh delivering Christmas offers"
              width={322}
              height={138}
              className="tt-sleigh-float relative w-52 sm:w-64 md:w-72 h-auto object-contain select-none pointer-events-none drop-shadow-[0_10px_24px_rgba(245,158,11,0.22)]"
            />
          </div>

          <p className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/15 border border-red-400/30 text-amber-300 text-[11px] sm:text-xs font-semibold tracking-wide mb-3">
            <Snowflake className="w-3 h-3 text-amber-300" />
            <span>Christmas Offer · ₹0 commission</span>
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Choose your plan
          </h1>
          <p className="text-white/50 text-xs sm:text-sm mt-2">
            Limited-time festive rates locked for your cafe
          </p>
        </div>

        {/* 3 Compact Festive Cards (Annually first on mobile, center & elevated on desktop) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          {PLANS.map((plan) => {
            const waHref = `${WHATSAPP_URL}?text=${encodeURIComponent(plan.msg)}`
            return (
              <div
                key={plan.id}
                className={`${plan.mobileOrder} rounded-2xl overflow-hidden flex flex-col transition-all ${
                  plan.featured
                    ? 'bg-gradient-to-b from-[#1a120b] to-[#12100d] border border-amber-400 shadow-[0_0_55px_-16px_rgba(245,158,11,0.5)] md:scale-[1.04]'
                    : 'bg-[#141414]/95 border border-white/[0.1] hover:border-amber-400/30'
                }`}
              >
                {/* Top Label Bar */}
                <div
                  className={`py-2 px-4 text-center text-xs font-semibold tracking-wide flex items-center justify-center gap-1.5 ${
                    plan.featured
                      ? 'bg-gradient-to-r from-red-700 via-amber-400 to-amber-500 text-black'
                      : 'bg-white/[0.06] text-white/80 border-b border-white/[0.06]'
                  }`}
                >
                  {plan.featured && <Gift className="w-3.5 h-3.5 shrink-0" />}
                  <span>{plan.topBar}</span>
                </div>

                {/* Card Body */}
                <div className="px-6 py-7 flex flex-col items-center text-center">
                  <h2 className="text-lg font-bold text-white tracking-tight">
                    {plan.name}
                  </h2>

                  {/* Strikethrough Regular Price */}
                  <div className="mt-3 flex items-center justify-center gap-1.5 text-xs sm:text-sm">
                    <span className="text-white/40 line-through decoration-red-500 decoration-2 tabular-nums">
                      {plan.originalPrice}/mo
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-red-400">
                      Xmas Deal
                    </span>
                  </div>

                  {/* Special Christmas Price */}
                  <div className="mt-1 flex items-baseline justify-center gap-1">
                    <span className="text-4xl sm:text-[42px] font-extrabold text-white tracking-tight tabular-nums leading-none">
                      {plan.price}
                    </span>
                    <span className="text-sm text-white/55 font-medium">/mo</span>
                  </div>

                  <p className="text-xs text-white/55 mt-2.5">
                    {plan.billed}
                    {plan.wasBilled && (
                      <span className="ml-1.5 text-white/35 line-through decoration-red-500/80 tabular-nums">
                        {plan.wasBilled}
                      </span>
                    )}
                  </p>

                  <span
                    className={`mt-3 inline-block px-3 py-1 rounded-full text-[11px] font-semibold border ${
                      plan.featured
                        ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                        : 'bg-amber-400/12 border-amber-400/25 text-amber-300'
                    }`}
                  >
                    {plan.savings}
                  </span>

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
                    Claim Christmas Offer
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

      <footer className="relative z-10 pb-5 text-center text-[11px] text-white/25">
        © {new Date().getFullYear()} TableTap
      </footer>
    </div>
  )
}
