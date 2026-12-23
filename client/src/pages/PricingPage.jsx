import React from 'react'
import { Link } from 'react-router-dom'
import { Star, ArrowLeft } from 'lucide-react'
import { WHATSAPP_URL } from '../content'

const PLANS = [
  {
    id: 'starter',
    name: 'Starter',
    price: '₹599',
    yearly: 'or ₹5,990/year',
    recommended: false,
    mobileOrder: 'order-2 lg:order-1',
    features: [
      'Up to 8 tables',
      'QR menu & table ordering',
      'Live Orders Counter & chime',
      'Waiter Station & Service Bell',
      'GST, UPI, card & cash billing',
    ],
  },
  {
    id: 'growth',
    name: 'Growth',
    price: '₹999',
    yearly: 'or ₹9,990/year · about ₹33 a day',
    recommended: true,
    mobileOrder: 'order-1 lg:order-2',
    features: [
      'Up to 25 tables & 5 staff',
      'Everything in Starter',
      'Google Sheets auto-sync',
      'WhatsApp CRM & birthday offers',
      'Custom banners, coupons & tips',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: '₹1,999',
    yearly: 'or ₹19,990/year',
    recommended: false,
    mobileOrder: 'order-3 lg:order-3',
    features: [
      'Unlimited tables & staff',
      'Everything in Growth',
      'Menu & A4 QR card setup',
      'Full brand colors & dark mode',
      '7-day analytics & priority support',
    ],
  },
]

const buildPlanWhatsappUrl = (plan) => {
  const msg = `Hi TableTap! I want to start the 14-day free trial for the ${plan.name} plan (${plan.price}/month) for my cafe.`
  return `${WHATSAPP_URL}?text=${encodeURIComponent(msg)}`
}

const DEMO_WHATSAPP_URL = `${WHATSAPP_URL}?text=${encodeURIComponent(
  'Hi TableTap! I would like a quick demo for my cafe.'
)}`

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col justify-between antialiased selection:bg-amber-500 selection:text-black">
      {/* Subtle Top Bar */}
      <header className="w-full max-w-5xl mx-auto px-5 sm:px-6 pt-5 flex items-center justify-between">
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
      <main className="w-full max-w-5xl mx-auto px-5 sm:px-6 pt-10 pb-28 lg:py-14 flex-1 flex flex-col justify-center">
        {/* Heading Block */}
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
          <p className="text-amber-400 text-xs sm:text-[13px] font-semibold tracking-wide mb-3">
            TableTap · ₹0 commission
          </p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold text-white tracking-tight leading-[1.12]">
            Orders from the table, straight to the kitchen
          </h1>
          <p className="text-white/55 text-xs sm:text-sm mt-3.5">
            14-day free trial · No card needed · 2 months free on yearly plans
          </p>
        </div>

        {/* 3 Clean Plan Cards (Growth first on mobile, center on desktop) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5 items-stretch">
          {PLANS.map((plan) => (
            <div
              key={plan.id}
              className={`${plan.mobileOrder} rounded-2xl p-6 sm:p-7 flex flex-col justify-between transition-all ${
                plan.recommended
                  ? 'bg-[#14110c] border border-amber-400/80 shadow-[0_0_45px_-18px_rgba(245,158,11,0.45)]'
                  : 'bg-[#121212] border border-white/[0.08] hover:border-white/[0.16]'
              }`}
            >
              <div>
                {plan.recommended && (
                  <div className="inline-flex items-center gap-1.5 text-amber-400 text-xs font-semibold mb-3">
                    <Star className="w-3.5 h-3.5 fill-amber-400" />
                    <span>Recommended</span>
                  </div>
                )}

                <h2 className="text-xl font-bold text-white tracking-tight">
                  {plan.name}
                </h2>

                <div className="mt-4">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-4xl font-extrabold text-white tracking-tight tabular-nums">
                      {plan.price}
                    </span>
                    <span className="text-sm text-white/55 font-medium">/month</span>
                  </div>
                  <p className="text-xs text-white/45 mt-1.5">{plan.yearly}</p>
                </div>

                <ul className="mt-6 mb-8 space-y-2.5">
                  {plan.features.map((feat) => (
                    <li
                      key={feat}
                      className="flex items-center gap-2.5 text-[13px] sm:text-sm text-white/80"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-white/55 shrink-0" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <a
                href={buildPlanWhatsappUrl(plan)}
                target="_blank"
                rel="noreferrer"
                className={`w-full h-11 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center transition ${
                  plan.recommended
                    ? 'bg-amber-400 hover:bg-amber-300 text-black'
                    : 'bg-transparent hover:bg-amber-400/10 border border-amber-400/45 text-amber-300'
                }`}
              >
                Start free trial
              </a>
            </div>
          ))}
        </div>

        {/* Bottom Footnote */}
        <p className="text-center text-xs sm:text-[13px] text-white/55 mt-8">
          Customers need no app ·{' '}
          <a
            href={DEMO_WHATSAPP_URL}
            target="_blank"
            rel="noreferrer"
            className="text-amber-400 hover:text-amber-300 underline underline-offset-4 transition-colors"
          >
            Get a demo on WhatsApp
          </a>
        </p>
      </main>

      {/* Sticky Mobile Bottom CTA */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 p-3.5 pb-[max(0.9rem,env(safe-area-inset-bottom))] bg-[#0a0a0a]/95 backdrop-blur-md border-t border-white/[0.08]">
        <a
          href={buildPlanWhatsappUrl(PLANS[1])}
          target="_blank"
          rel="noreferrer"
          className="w-full h-12 rounded-xl bg-amber-400 hover:bg-amber-300 text-black text-sm font-bold inline-flex items-center justify-center transition"
        >
          Start 14-day free trial
        </a>
      </div>
    </div>
  )
}
