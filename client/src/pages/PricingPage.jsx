import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Check,
  Minus,
  ArrowLeft,
  ArrowRight,
  MessageCircle,
  ShieldCheck,
  ChevronDown,
  Sparkles,
  Clock,
  CreditCard,
  Headphones,
} from 'lucide-react'
import { WHATSAPP_URL } from '../content'

const PLANS = [
  {
    id: 'monthly',
    name: 'Monthly',
    tagline: 'Essential QR Ordering',
    monthlyPrice: 1499,
    billedLabel: 'Billed ₹1,499 every month',
    savingsLabel: null,
    badge: null,
    highlighted: false,
    limits: 'Up to 15 tables · 2 staff accounts',
    cta: 'Start with Monthly',
    features: [
      { label: 'Branded QR digital menu & photos', included: true },
      { label: 'Size, spice, add-ons, combos & allergy tags', included: true },
      { label: 'Direct table ordering (zero app download)', included: true },
      { label: 'Live Orders Counter & sound chime alerts', included: true },
      { label: 'Waiter Station & Service Bell', included: true },
      { label: 'Real-time stock toggle (In Stock / Sold Out)', included: true },
      { label: 'GST / Service Charge billing (UPI, Card, Cash)', included: true },
      { label: 'CSV sales report download', included: true },
      { label: '3 custom ordering screen banners', included: false },
      { label: 'Google Sheets live auto-sync', included: false },
      { label: 'WhatsApp CRM, offers & birthday wishes', included: false },
      { label: 'Free done-for-you menu & QR setup', included: false },
    ],
  },
  {
    id: 'annual',
    name: 'Annual',
    tagline: 'Complete Smart Cafe OS',
    monthlyPrice: 699,
    originalPrice: 1499,
    billedLabel: 'Billed ₹8,388 once a year',
    savingsLabel: 'Save ₹9,600 / year (53% OFF)',
    badge: 'Most Popular',
    highlighted: true,
    limits: 'Unlimited tables · Unlimited staff accounts',
    cta: 'Choose Annual Plan',
    features: [
      { label: 'Everything in Quarterly included', included: true },
      { label: 'Unlimited tables & unlimited staff accounts', included: true },
      { label: 'Free done-for-you menu & QR card setup', included: true },
      { label: 'Full branding (logo, color & Day/Night mode)', included: true },
      { label: '7-day revenue analytics & top dishes', included: true },
      { label: '3 custom ordering screen banners', included: true },
      { label: 'Google Sheets live auto-sync', included: true },
      { label: 'WhatsApp CRM, offers & birthday wishes', included: true },
      { label: 'Custom coupons (WELCOME20, BDAY25)', included: true },
      { label: 'Bill split, tip & 1-tap reorder', included: true },
      { label: 'Google Review link & free WiFi card', included: true },
      { label: 'Dedicated onboarding & priority support', included: true },
    ],
  },
  {
    id: 'quarterly',
    name: 'Quarterly',
    tagline: 'Growth & Repeat Guests',
    monthlyPrice: 999,
    originalPrice: 1499,
    billedLabel: 'Billed ₹2,997 every 3 months',
    savingsLabel: 'Save ₹1,500 / quarter (33% OFF)',
    badge: 'Best Value',
    highlighted: false,
    limits: 'Up to 30 tables · 5 staff accounts',
    cta: 'Choose Quarterly Plan',
    features: [
      { label: 'Everything in Monthly included', included: true },
      { label: 'Up to 30 tables & 5 staff accounts', included: true },
      { label: '3 custom ordering screen banners', included: true },
      { label: 'Google Sheets live auto-sync', included: true },
      { label: 'WhatsApp CRM (regular & lapsed guests)', included: true },
      { label: 'Birthday wishes & custom coupons', included: true },
      { label: 'Table bill split, tip & 1-tap reorder', included: true },
      { label: 'Google Review link & free WiFi card', included: true },
      { label: 'Priority WhatsApp support', included: true },
      { label: 'Free done-for-you menu & QR setup', included: false },
      { label: 'Unlimited tables & staff accounts', included: false },
      { label: 'Dedicated account onboarding', included: false },
    ],
  },
]

const COMPARISON_ROWS = [
  { label: 'Order Commission', monthly: '₹0', quarterly: '₹0', annual: '₹0' },
  { label: 'Tables Included', monthly: 'Up to 15', quarterly: 'Up to 30', annual: 'Unlimited' },
  { label: 'Staff Accounts', monthly: 'Up to 2', quarterly: 'Up to 5', annual: 'Unlimited' },
  { label: 'QR Digital Menu & Photos', monthly: true, quarterly: true, annual: true },
  { label: 'Live Orders Counter & Chime', monthly: true, quarterly: true, annual: true },
  { label: 'Waiter Station & Service Bell', monthly: true, quarterly: true, annual: true },
  { label: 'GST / UPI / Card / Cash Billing', monthly: true, quarterly: true, annual: true },
  { label: 'CSV Sales Reports', monthly: true, quarterly: true, annual: true },
  { label: '3 Custom Ordering Banners', monthly: false, quarterly: true, annual: true },
  { label: 'Google Sheets Live Auto-Sync', monthly: false, quarterly: true, annual: true },
  { label: 'WhatsApp CRM & Birthday Coupons', monthly: false, quarterly: true, annual: true },
  { label: 'Bill Split, Tip & 1-Tap Reorder', monthly: false, quarterly: true, annual: true },
  { label: 'Google Review & WiFi Card', monthly: false, quarterly: true, annual: true },
  { label: 'Done-For-You Menu & QR Setup', monthly: false, quarterly: false, annual: true },
  { label: 'Support Level', monthly: 'Standard', quarterly: 'Priority', annual: 'Dedicated' },
]

const FAQS = [
  {
    q: 'How does the 14-day free pilot work?',
    a: 'You get full access to TableTap at your cafe for 14 days at ₹0 — no credit card or setup fee required. After 14 days, pick any plan to keep your table QR codes active.',
  },
  {
    q: 'Do you charge any commission per order?',
    a: 'No. Every TableTap plan comes with ₹0 per-order commission. 100% of your cafe sales go directly to you via UPI, card, or cash.',
  },
  {
    q: 'Can I upgrade or change my plan later?',
    a: 'Yes. You can start on Monthly or Quarterly and upgrade to Annual anytime to lock in the ₹699/mo rate and unlock unlimited tables and staff.',
  },
  {
    q: 'Can I cancel my subscription?',
    a: 'Yes, you can cancel anytime before your next renewal date with no lock-in contracts or cancellation penalties.',
  },
]

function CellValue({ val }) {
  if (val === true) {
    return (
      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-50 text-emerald-600">
        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
      </span>
    )
  }
  if (val === false) {
    return <Minus className="w-4 h-4 text-slate-300 mx-auto" />
  }
  return <span className="text-xs font-semibold text-slate-800">{val}</span>
}

export default function PricingPage() {
  const [selectedId, setSelectedId] = useState('annual')
  const [openFaq, setOpenFaq] = useState(0)

  const selectedPlan = PLANS.find((p) => p.id === selectedId) || PLANS[1]

  const buildWhatsAppLink = (plan) => {
    const msg = `Hi TableTap! I am interested in the ${plan.name} Plan (₹${plan.monthlyPrice}/mo - ${plan.billedLabel}) for my cafe. Please share setup details.`
    return `${WHATSAPP_URL}?text=${encodeURIComponent(msg)}`
  }

  return (
    <div className="superadmin-root min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Minimal Top Bar */}
      <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto h-16 px-4 sm:px-6 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2.5">
            <img
              src="/tabletap-logo.png"
              alt="TableTap"
              className="w-8 h-8 rounded-lg shrink-0"
            />
            <span className="font-bold text-base tracking-tight text-slate-900">
              Table<span className="text-orange-500">Tap</span>
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to website</span>
            </Link>
            <a
              href={buildWhatsAppLink(selectedPlan)}
              target="_blank"
              rel="noreferrer"
              className="h-9 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Talk to us</span>
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-16">
        {/* Hero */}
        <section className="text-center max-w-2xl mx-auto space-y-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 border border-orange-200/80 text-orange-700 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>14-Day Free Pilot · No Credit Card Needed</span>
          </span>

          <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight leading-[1.08]">
            Simple, transparent pricing for cafes.
          </h1>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Every plan includes <strong className="text-slate-900">₹0 order commission</strong>, instant QR table ordering, and zero app download for guests. Pick the plan that fits your cafe.
          </p>

          <div className="pt-2 flex items-center justify-center gap-x-6 gap-y-2 flex-wrap text-xs text-slate-500 font-medium">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              Setup in 30 mins
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-slate-400" />
              ₹0 commission per order
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
              Cancel anytime
            </span>
          </div>
        </section>

        {/* 3 Pricing Cards */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {PLANS.map((plan) => {
            const isSelected = selectedId === plan.id
            return (
              <div
                key={plan.id}
                onClick={() => setSelectedId(plan.id)}
                className={`relative bg-white rounded-2xl p-6 sm:p-7 flex flex-col justify-between transition-all cursor-pointer border ${
                  plan.highlighted
                    ? 'border-orange-500 shadow-[0_12px_36px_-12px_rgba(249,115,22,0.28)] ring-1 ring-orange-500/30 lg:-translate-y-2'
                    : isSelected
                    ? 'border-slate-900 shadow-md'
                    : 'border-slate-200/90 hover:border-slate-300 shadow-[0_1px_3px_rgba(15,23,42,0.04)]'
                }`}
              >
                {plan.badge && (
                  <span
                    className={`absolute -top-3 left-6 px-3 py-0.5 rounded-full text-[11px] font-bold tracking-wide uppercase ${
                      plan.highlighted
                        ? 'bg-orange-500 text-white shadow-sm'
                        : 'bg-slate-900 text-white'
                    }`}
                  >
                    {plan.badge}
                  </span>
                )}

                <div>
                  <div className="mb-5">
                    <h2 className="text-lg font-bold text-slate-900">{plan.name}</h2>
                    <p className="text-xs text-slate-500 mt-0.5">{plan.tagline}</p>
                  </div>

                  {/* Price */}
                  <div className="pb-5 mb-5 border-b border-slate-100">
                    <div className="flex items-baseline gap-2">
                      <span className="text-4xl font-extrabold text-slate-900 tracking-tight tabular-nums">
                        ₹{plan.monthlyPrice.toLocaleString('en-IN')}
                      </span>
                      <span className="text-sm font-medium text-slate-500">/mo</span>
                      {plan.originalPrice && (
                        <span className="text-sm text-slate-400 line-through tabular-nums ml-1">
                          ₹{plan.originalPrice.toLocaleString('en-IN')}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-1.5">{plan.billedLabel}</p>
                    {plan.savingsLabel && (
                      <p className="text-xs font-semibold text-emerald-700 mt-1.5">
                        {plan.savingsLabel}
                      </p>
                    )}
                    <p className="text-[11px] font-semibold text-slate-700 mt-3 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200/70 inline-block">
                      {plan.limits}
                    </p>
                  </div>

                  {/* Feature List */}
                  <ul className="space-y-2.5 mb-7">
                    {plan.features.map((feat) => (
                      <li
                        key={feat.label}
                        className={`flex items-start gap-2.5 text-[13px] leading-snug ${
                          feat.included ? 'text-slate-700' : 'text-slate-400'
                        }`}
                      >
                        {feat.included ? (
                          <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <Minus className="w-4 h-4 text-slate-300 shrink-0 mt-0.5" />
                        )}
                        <span className={feat.included ? '' : 'line-through decoration-slate-300'}>
                          {feat.label}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <a
                  href={buildWhatsAppLink(plan)}
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className={`w-full h-11 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition ${
                    plan.highlighted
                      ? 'bg-orange-500 hover:bg-orange-600 text-white shadow-sm'
                      : 'bg-slate-900 hover:bg-slate-800 text-white'
                  }`}
                >
                  <span>{plan.cta}</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            )
          })}
        </section>

        {/* Free Pilot Callout Strip */}
        <section className="bg-slate-900 text-white rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-orange-400">
              Try Risk-Free First
            </p>
            <h3 className="text-xl sm:text-2xl font-bold tracking-tight">
              Start your 14-day free pilot at ₹0
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 max-w-xl">
              Test QR ordering, live kitchen alerts, Google Sheets sync, and WhatsApp CRM at your cafe before paying a single rupee.
            </p>
          </div>
          <Link
            to="/#pilot"
            className="h-11 px-6 rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 transition"
          >
            <span>Book Free Pilot</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </section>

        {/* Clean Feature Comparison Table */}
        <section className="space-y-5">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
              Compare plans
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Clear breakdown of every TableTap feature
            </p>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[540px]">
                <thead>
                  <tr className="border-b border-slate-200/80 bg-slate-50/70">
                    <th className="py-3.5 px-5 font-semibold text-slate-600">Feature</th>
                    <th className="py-3.5 px-4 text-center font-semibold text-slate-700">
                      Monthly<span className="block text-[11px] font-normal text-slate-500">₹1,499/mo</span>
                    </th>
                    <th className="py-3.5 px-4 text-center font-semibold text-slate-700">
                      Quarterly<span className="block text-[11px] font-normal text-slate-500">₹999/mo</span>
                    </th>
                    <th className="py-3.5 px-4 text-center font-bold text-orange-600 bg-orange-50/60">
                      Annual<span className="block text-[11px] font-semibold text-orange-500">₹699/mo</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.label} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-5 font-medium text-slate-800">{row.label}</td>
                      <td className="py-3.5 px-4 text-center">
                        <CellValue val={row.monthly} />
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <CellValue val={row.quarterly} />
                      </td>
                      <td className="py-3.5 px-4 text-center bg-orange-50/30">
                        <CellValue val={row.annual} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="max-w-3xl mx-auto space-y-5">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
              Frequently asked questions
            </h2>
          </div>

          <div className="border-t border-slate-200 divide-y divide-slate-200">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <span className="text-sm font-semibold text-slate-900">{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180 text-slate-900' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="pb-4 text-xs sm:text-sm text-slate-600 leading-relaxed pr-6">
                      {item.a}
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        </section>

        {/* Bottom Support Note */}
        <footer className="pt-6 border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <Headphones className="w-3.5 h-3.5 text-slate-400" />
            Need a custom multi-branch plan? Message us on WhatsApp.
          </span>
          <span>© {new Date().getFullYear()} TableTap. All prices in INR.</span>
        </footer>
      </main>
    </div>
  )
}
