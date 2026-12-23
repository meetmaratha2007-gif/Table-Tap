import React from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  Snowflake,
  Gift,
  Check,
  Smartphone,
  ChefHat,
  TrendingUp,
  IndianRupee,
  Zap,
  ShieldCheck,
  Repeat,
} from 'lucide-react'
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
  { left: '4%', size: 12, delay: '0s', duration: '11s', opacity: 0.42 },
  { left: '10%', size: 9, delay: '3.2s', duration: '13.5s', opacity: 0.34 },
  { left: '18%', size: 13, delay: '1.1s', duration: '15s', opacity: 0.3 },
  { left: '26%', size: 8, delay: '4.5s', duration: '12s', opacity: 0.28 },
  { left: '35%', size: 11, delay: '2.2s', duration: '14s', opacity: 0.24 },
  { left: '46%', size: 9, delay: '5.5s', duration: '16s', opacity: 0.22 },
  { left: '56%', size: 10, delay: '1.8s', duration: '13s', opacity: 0.25 },
  { left: '68%', size: 12, delay: '4s', duration: '15.5s', opacity: 0.28 },
  { left: '78%', size: 9, delay: '0.6s', duration: '12.5s', opacity: 0.32 },
  { left: '86%', size: 14, delay: '2.8s', duration: '14.5s', opacity: 0.36 },
  { left: '93%', size: 10, delay: '5s', duration: '11.5s', opacity: 0.4 },
  { left: '97%', size: 8, delay: '1.4s', duration: '13s', opacity: 0.3 },
]

const LEFT_ORNAMENTS = [
  { left: '3.5%', height: 108, size: 30, color: 'from-amber-200 via-amber-400 to-amber-700', delay: '0s' },
  { left: '8.5%', height: 158, size: 38, color: 'from-red-400 via-red-600 to-red-900', delay: '0.9s' },
  { left: '14%', height: 84, size: 22, color: 'from-emerald-300 via-emerald-600 to-emerald-950', delay: '1.6s' },
]

const RIGHT_ORNAMENTS = [
  { right: '3.5%', height: 124, size: 34, color: 'from-red-400 via-red-600 to-red-900', delay: '0.4s' },
  { right: '9%', height: 168, size: 38, color: 'from-amber-200 via-amber-400 to-amber-700', delay: '1.2s' },
  { right: '14.5%', height: 92, size: 24, color: 'from-emerald-300 via-emerald-600 to-emerald-950', delay: '2s' },
]

const DEMO_WHATSAPP_URL = `${WHATSAPP_URL}?text=${encodeURIComponent(
  'Hi TableTap! I would like a quick demo and details on the Christmas Special Offer.'
)}`

const OWNER_BENEFITS = [
  {
    title: 'Keep 100% Profit',
    desc: '₹0 commission on every table order — no middleman cut.',
    icon: IndianRupee,
    color: 'text-amber-300',
    bg: 'bg-amber-400/12 border-amber-400/30',
  },
  {
    title: 'Faster Table Turnover',
    desc: 'Guests scan, order & reorder without waiting for staff.',
    icon: Zap,
    color: 'text-emerald-300',
    bg: 'bg-emerald-400/12 border-emerald-400/30',
  },
  {
    title: 'Zero Order Confusion',
    desc: 'Exact spice, sizes & notes go cleanly straight to kitchen.',
    icon: ShieldCheck,
    color: 'text-sky-300',
    bg: 'bg-sky-400/12 border-sky-400/30',
  },
  {
    title: 'More Repeat Guests',
    desc: 'Auto-saved guest list for 1-click WhatsApp offers anytime.',
    icon: Repeat,
    color: 'text-red-300',
    bg: 'bg-red-400/12 border-red-400/30',
  },
]

const FEATURE_GROUPS = [
  {
    id: 'guests',
    label: 'For Guests',
    sub: 'Effortless table experience',
    icon: Smartphone,
    accent: 'text-amber-300',
    iconBg: 'bg-amber-400/12 border-amber-400/30',
    items: [
      { title: 'QR Table Ordering', desc: 'Scan & order — no app download' },
      { title: 'Custom Choices & Combos', desc: 'Spice, sizes, extras & kitchen notes' },
      { title: '1-Tap Reorder', desc: 'Repeat items without calling staff' },
      { title: 'Wait-Time Games & WiFi', desc: 'Keep guests engaged during prep' },
    ],
  },
  {
    id: 'operations',
    label: 'Kitchen & Floor',
    sub: 'Fast, mistake-free service',
    icon: ChefHat,
    accent: 'text-emerald-300',
    iconBg: 'bg-emerald-400/12 border-emerald-400/30',
    items: [
      { title: 'Live Kitchen Alerts', desc: 'Instant table-wise orders & timers' },
      { title: 'Live Menu & Stock', desc: 'Toggle dishes & edit banners anytime' },
      { title: 'Easy Table Billing', desc: 'UPI, card or cash with GST & split' },
      { title: 'Mobile Admin App', desc: 'Run orders & tables from your phone' },
    ],
  },
  {
    id: 'owners',
    label: 'Owners & Growth',
    sub: 'Save time, keep more profit',
    icon: TrendingUp,
    accent: 'text-red-300',
    iconBg: 'bg-red-400/12 border-red-400/30',
    items: [
      { title: 'Google Sheets Auto-Sync', desc: 'Every order & bill saved live' },
      { title: '1-Click WhatsApp Offers', desc: 'Message repeat guests from admin' },
      { title: 'Sales & Peak Reports', desc: 'Revenue, peak hours & top dishes' },
      { title: '₹0 Order Commission', desc: 'Keep 100% of every order you serve' },
    ],
  },
]

function PineCorner({ className = '' }) {
  return (
    <svg
      viewBox="0 0 220 260"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Subtle geometric Christmas pine silhouette */}
      <path
        d="M110 18L142 74H122L158 134H132L176 202H44L88 134H62L98 74H78L110 18Z"
        fill="url(#pineGrad)"
        fillOpacity="0.34"
        stroke="#34d399"
        strokeOpacity="0.16"
        strokeWidth="1.2"
      />
      <rect x="101" y="202" width="18" height="28" rx="3" fill="#92400e" fillOpacity="0.4" />
      {/* Top star */}
      <path
        d="M110 4L114 14L124 15L116 21L119 31L110 25L101 31L104 21L96 15L106 14L110 4Z"
        fill="#fbbf24"
        fillOpacity="0.7"
      />
      {/* Warm ornament dots */}
      <circle cx="94" cy="96" r="4.5" fill="#ef4444" fillOpacity="0.75" />
      <circle cx="128" cy="112" r="4" fill="#fbbf24" fillOpacity="0.85" />
      <circle cx="80" cy="154" r="5" fill="#fbbf24" fillOpacity="0.8" />
      <circle cx="116" cy="148" r="4.5" fill="#f87171" fillOpacity="0.8" />
      <circle cx="144" cy="178" r="5" fill="#ef4444" fillOpacity="0.75" />
      <circle cx="92" cy="184" r="4" fill="#fef08a" fillOpacity="0.75" />
      <defs>
        <linearGradient id="pineGrad" x1="110" y1="18" x2="110" y2="202" gradientUnits="userSpaceOnUse">
          <stop stopColor="#10b981" />
          <stop offset="1" stopColor="#064e3b" />
        </linearGradient>
      </defs>
    </svg>
  )
}

export default function PricingPage() {
  return (
    <div className="relative min-h-screen bg-[#0a0a0a] text-white flex flex-col justify-between overflow-x-clip antialiased selection:bg-amber-500 selection:text-black">
      {/* Pure-CSS Festive Animations */}
      <style>{`
        @keyframes ttSnowfall {
          0% { transform: translateY(-24px) translateX(0px) rotate(0deg); }
          50% { transform: translateY(50vh) translateX(14px) rotate(180deg); }
          100% { transform: translateY(105vh) translateX(-10px) rotate(360deg); }
        }
        @keyframes ttSleighFloat {
          0%, 100% { transform: translateY(0px) rotate(-0.8deg); }
          50% { transform: translateY(-5px) rotate(0.8deg); }
        }
        @keyframes ttOrnamentSway {
          0%, 100% { transform: rotate(-2.2deg); }
          50% { transform: rotate(2.2deg); }
        }
        @keyframes ttLightTwinkle {
          0%, 100% { opacity: 0.45; transform: scale(0.9); }
          50% { opacity: 1; transform: scale(1.15); }
        }
        .tt-snowflake {
          animation-name: ttSnowfall;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
        }
        .tt-sleigh-float {
          animation: ttSleighFloat 4.5s ease-in-out infinite;
        }
        .tt-ornament {
          transform-origin: top center;
          animation: ttOrnamentSway 5.5s ease-in-out infinite;
        }
        .tt-light {
          animation: ttLightTwinkle 3.2s ease-in-out infinite;
        }
      `}</style>

      {/* Festive Ambient Background Layer */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
        {/* Warm rich glows filling left, right, and center */}
        <div className="absolute -top-16 -left-24 w-[480px] h-[480px] rounded-full bg-red-700/18 blur-[130px]" />
        <div className="absolute -top-16 -right-24 w-[480px] h-[480px] rounded-full bg-emerald-700/16 blur-[130px]" />
        <div className="absolute top-[28%] left-[4%] w-[260px] h-[260px] rounded-full bg-amber-500/8 blur-[110px]" />
        <div className="absolute top-[28%] right-[4%] w-[260px] h-[260px] rounded-full bg-amber-500/8 blur-[110px]" />
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[620px] h-[220px] rounded-full bg-amber-500/8 blur-[130px]" />

        {/* Draped Golden Fairy Lights (Top Corners) */}
        <svg
          className="hidden lg:block absolute top-9 left-0 w-[340px] h-[120px] opacity-80"
          viewBox="0 0 340 120"
          fill="none"
        >
          <path d="M-10 10 Q 120 110 310 12" stroke="#f59e0b" strokeOpacity="0.28" strokeWidth="1.2" />
          {[
            { cx: 28, cy: 36, c: '#fbbf24', d: '0s' },
            { cx: 74, cy: 61, c: '#f87171', d: '0.6s' },
            { cx: 126, cy: 71, c: '#fde68a', d: '1.2s' },
            { cx: 180, cy: 65, c: '#34d399', d: '1.8s' },
            { cx: 232, cy: 48, c: '#fbbf24', d: '0.4s' },
            { cx: 278, cy: 27, c: '#f87171', d: '1s' },
          ].map((b, i) => (
            <circle
              key={i}
              cx={b.cx}
              cy={b.cy}
              r="3.2"
              fill={b.c}
              className="tt-light"
              style={{ animationDelay: b.d, filter: `drop-shadow(0 0 6px ${b.c})` }}
            />
          ))}
        </svg>

        <svg
          className="hidden lg:block absolute top-9 right-0 w-[340px] h-[120px] opacity-80"
          viewBox="0 0 340 120"
          fill="none"
        >
          <path d="M350 10 Q 220 110 30 12" stroke="#f59e0b" strokeOpacity="0.28" strokeWidth="1.2" />
          {[
            { cx: 62, cy: 27, c: '#fbbf24', d: '0.3s' },
            { cx: 108, cy: 48, c: '#34d399', d: '0.9s' },
            { cx: 160, cy: 65, c: '#fde68a', d: '1.5s' },
            { cx: 214, cy: 71, c: '#f87171', d: '2.1s' },
            { cx: 266, cy: 61, c: '#fbbf24', d: '0.7s' },
            { cx: 312, cy: 36, c: '#f87171', d: '1.3s' },
          ].map((b, i) => (
            <circle
              key={i}
              cx={b.cx}
              cy={b.cy}
              r="3.2"
              fill={b.c}
              className="tt-light"
              style={{ animationDelay: b.d, filter: `drop-shadow(0 0 6px ${b.c})` }}
            />
          ))}
        </svg>

        {/* Hanging Christmas Baubles (Left & Right Desktop Margins) */}
        <div className="hidden lg:block">
          {LEFT_ORNAMENTS.map((o, i) => (
            <div
              key={i}
              className="tt-ornament absolute top-9 flex flex-col items-center"
              style={{ left: o.left, animationDelay: o.delay }}
            >
              <div
                className="w-px bg-gradient-to-b from-amber-300/60 to-amber-200/35"
                style={{ height: `${o.height}px` }}
              />
              <div className="w-2.5 h-1.5 rounded-t-sm bg-amber-300/85 border border-amber-200/60 -mb-0.5" />
              <div
                className={`rounded-full bg-gradient-to-br ${o.color} border border-white/25 shadow-[0_0_24px_-4px_rgba(245,158,11,0.45)] relative overflow-hidden`}
                style={{ width: `${o.size}px`, height: `${o.size}px` }}
              >
                <div className="absolute top-1.5 left-2 w-2 h-2 rounded-full bg-white/45 blur-[1px]" />
              </div>
            </div>
          ))}

          {RIGHT_ORNAMENTS.map((o, i) => (
            <div
              key={i}
              className="tt-ornament absolute top-9 flex flex-col items-center"
              style={{ right: o.right, animationDelay: o.delay }}
            >
              <div
                className="w-px bg-gradient-to-b from-amber-300/60 to-amber-200/35"
                style={{ height: `${o.height}px` }}
              />
              <div className="w-2.5 h-1.5 rounded-t-sm bg-amber-300/85 border border-amber-200/60 -mb-0.5" />
              <div
                className={`rounded-full bg-gradient-to-br ${o.color} border border-white/25 shadow-[0_0_24px_-4px_rgba(245,158,11,0.45)] relative overflow-hidden`}
                style={{ width: `${o.size}px`, height: `${o.size}px` }}
              >
                <div className="absolute top-1.5 left-2 w-2 h-2 rounded-full bg-white/45 blur-[1px]" />
              </div>
            </div>
          ))}
        </div>

        {/* Subtle Pine Trees Framing Bottom Left & Right */}
        <PineCorner className="hidden xl:block absolute bottom-0 left-3 w-48 h-auto opacity-75" />
        <PineCorner className="hidden xl:block absolute bottom-0 right-3 w-48 h-auto opacity-75 scale-x-[-1]" />

        {/* Falling Snowflakes */}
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
      <div className="relative z-10 w-full bg-gradient-to-r from-[#7f1d1d] via-[#991b1b] to-[#14532d] border-b border-amber-400/30 shadow-[0_4px_24px_-8px_rgba(185,28,28,0.65)]">
        <div className="max-w-5xl mx-auto px-4 py-2 flex items-center justify-center gap-2 text-[11px] sm:text-xs font-semibold tracking-wide text-amber-100">
          <Gift className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span>Christmas Special Sale — Up to 67% OFF on TableTap Plans</span>
          <Snowflake className="w-3.5 h-3.5 text-amber-200/80 shrink-0 hidden sm:inline" />
        </div>
      </div>

      {/* Subtle Top Bar */}
      <header className="relative z-10 w-full max-w-5xl mx-auto px-5 pt-4 flex items-center justify-between">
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
          className="inline-flex items-center gap-1.5 text-xs font-medium text-white/60 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Home</span>
        </Link>
      </header>

      {/* Main Centered Pricing Layout */}
      <main className="relative z-10 w-full max-w-5xl mx-auto px-5 py-4 sm:py-6 flex-1 flex flex-col justify-center">
        {/* Santa Sleigh + Title */}
        <div className="flex flex-col items-center text-center mb-7 sm:mb-8">
          <div className="relative mb-2 sm:mb-3 flex items-center justify-center">
            <div
              className="pointer-events-none absolute inset-0 rounded-full bg-amber-400/12 blur-2xl scale-95"
              aria-hidden="true"
            />
            <img
              src="/santa-sleigh.png"
              alt="Santa sleigh delivering Christmas offers"
              width={322}
              height={138}
              className="tt-sleigh-float relative w-44 sm:w-52 md:w-56 h-auto object-contain select-none pointer-events-none drop-shadow-[0_10px_24px_rgba(245,158,11,0.28)]"
            />
          </div>

          <p className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/15 border border-red-400/30 text-amber-300 text-[11px] sm:text-xs font-semibold tracking-wide mb-2.5">
            <Snowflake className="w-3 h-3 text-amber-300" />
            <span>Christmas Offer · ₹0 commission</span>
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Choose your plan
          </h1>
          <p className="text-white/55 text-xs sm:text-sm mt-1.5">
            Limited-time festive rates locked for your cafe
          </p>
        </div>

        {/* 3 Balanced Festive Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-5 items-center">
          {PLANS.map((plan) => {
            const waHref = `${WHATSAPP_URL}?text=${encodeURIComponent(plan.msg)}`
            return (
              <div
                key={plan.id}
                className={`${plan.mobileOrder} rounded-2xl overflow-hidden flex flex-col transition-all backdrop-blur-sm ${
                  plan.featured
                    ? 'bg-gradient-to-b from-[#1a120b]/95 to-[#12100d]/95 border border-amber-400 shadow-[0_0_55px_-16px_rgba(245,158,11,0.55)] md:scale-[1.03]'
                    : 'bg-[#141414]/90 border border-white/[0.11] hover:border-amber-400/35'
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
                <div className="px-5 sm:px-6 py-5 sm:py-6 flex flex-col items-center text-center">
                  <h2 className="text-lg font-bold text-white tracking-tight">
                    {plan.name}
                  </h2>

                  {/* Strikethrough Regular Price */}
                  <div className="mt-2.5 flex items-center justify-center gap-1.5 text-xs sm:text-sm">
                    <span className="text-white/40 line-through decoration-red-500 decoration-2 tabular-nums">
                      {plan.originalPrice}/mo
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-red-400">
                      Xmas Deal
                    </span>
                  </div>

                  {/* Special Christmas Price */}
                  <div className="mt-1 flex items-baseline justify-center gap-1">
                    <span className="text-4xl font-extrabold text-white tracking-tight tabular-nums leading-none">
                      {plan.price}
                    </span>
                    <span className="text-sm text-white/55 font-medium">/mo</span>
                  </div>

                  <p className="text-xs text-white/55 mt-2">
                    {plan.billed}
                    {plan.wasBilled && (
                      <span className="ml-1.5 text-white/35 line-through decoration-red-500/80 tabular-nums">
                        {plan.wasBilled}
                      </span>
                    )}
                  </p>

                  <span
                    className={`mt-2.5 inline-block px-3 py-1 rounded-full text-[11px] font-semibold border ${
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
                    className={`mt-5 w-full h-10 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center transition ${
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
        <div className="text-center mt-7 space-y-1.5 text-xs sm:text-[13px]">
          <p className="text-white/65">
            Every plan includes all features below · Setup in 30 minutes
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

        {/* Why Owners Choose TableTap (Benefits Strip) */}
        <section
          aria-label="Benefits for cafe owners"
          className="mt-10 sm:mt-12"
        >
          <div className="text-center mb-5 sm:mb-6">
            <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
              How TableTap helps your cafe grow
            </h2>
            <p className="text-xs sm:text-[13px] text-white/50 mt-1">
              Less rush-hour stress for your team, more revenue from every table
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {OWNER_BENEFITS.map((b) => {
              const Icon = b.icon
              return (
                <div
                  key={b.title}
                  className="rounded-2xl border border-white/[0.09] bg-[#121212]/85 backdrop-blur-sm p-5 flex flex-col items-start transition hover:border-white/[0.18]"
                >
                  <span
                    className={`w-9 h-9 rounded-xl border flex items-center justify-center mb-3.5 ${b.bg}`}
                  >
                    <Icon className={`w-4 h-4 ${b.color}`} strokeWidth={2.3} />
                  </span>
                  <h3 className="text-sm font-bold text-white tracking-tight">
                    {b.title}
                  </h3>
                  <p className="text-xs text-white/50 leading-relaxed mt-1">
                    {b.desc}
                  </p>
                </div>
              )
            })}
          </div>
        </section>

        {/* Structured 3-Pillar Features Breakdown */}
        <section
          aria-label="Included features"
          className="mt-10 sm:mt-12"
        >
          <div className="text-center mb-6 sm:mb-7">
            <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
              Everything included in every plan
            </h2>
            <p className="text-xs sm:text-[13px] text-white/50 mt-1">
              One complete system for your guests, kitchen, and accounts — zero add-on charges
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.1] bg-[#121212]/85 backdrop-blur-sm overflow-hidden grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/[0.08]">
            {FEATURE_GROUPS.map((group) => {
              const Icon = group.icon
              return (
                <div key={group.id} className="p-6 sm:p-7 flex flex-col">
                  <div className="flex items-center gap-3 pb-4 mb-4 border-b border-white/[0.07]">
                    <span
                      className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${group.iconBg}`}
                    >
                      <Icon className={`w-4 h-4 ${group.accent}`} strokeWidth={2.2} />
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-white leading-tight">
                        {group.label}
                      </h3>
                      <p className="text-[11px] text-white/45 mt-0.5 leading-tight">
                        {group.sub}
                      </p>
                    </div>
                  </div>

                  <ul className="space-y-3.5">
                    {group.items.map((item) => (
                      <li key={item.title} className="flex items-start gap-2.5">
                        <Check
                          className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${group.accent}`}
                          strokeWidth={2.75}
                        />
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold text-white/95 leading-snug">
                            {item.title}
                          </p>
                          <p className="text-[11.5px] text-white/45 leading-snug mt-0.5">
                            {item.desc}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>
        </section>
      </main>

      <footer className="relative z-10 pb-4 text-center text-[11px] text-white/30">
        © {new Date().getFullYear()} TableTap
      </footer>
    </div>
  )
}
