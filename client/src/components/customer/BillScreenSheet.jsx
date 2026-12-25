import React, { useState, useEffect, useMemo } from 'react'
import { createPortal } from 'react-dom'
import {
  Receipt,
  User,
  Smartphone,
  Banknote,
  Check,
  Mail,
  Tag,
  HeartHandshake,
  X,
  Star,
  ExternalLink,
} from 'lucide-react'
import BottomSheet from '../ui/BottomSheet'
import api from '../../services/api'

const TIP_PRESETS = [10, 20, 30]

const PAYMENT_OPTIONS = [
  { id: 'upi', modeKey: 'upi', en: 'UPI', hi: 'UPI ऑनलाइन', desc: 'GPay / PhonePe / Paytm', icon: Smartphone },
  { id: 'cash', modeKey: 'cash', en: 'Cash', hi: 'कैश (Cash)', desc: 'Pay cash to staff', icon: Banknote },
]

function formatINR(value) {
  const num = Number(value) || 0
  return num.toLocaleString('en-IN', {
    minimumFractionDigits: Number.isInteger(num) ? 0 : 2,
    maximumFractionDigits: 2,
  })
}

export default function BillScreenSheet({
  isOpen = false,
  onClose,
  restaurantSlug,
  restaurant,
  tableNumber,
  sessionSummary = null,
  sessionToken = null,
  pastOrders = [],
  cartTotal = 0,
  customerName = '',
  customerPhone = '',
  appliedCoupon = null,
  onApplyCoupon,
  onRemoveCoupon,
  lang = 'en',
}) {
  // 1. Guest Details (Name, Phone, Email optional)
  const [guestName, setGuestName] = useState(customerName || '')
  const [guestPhone, setGuestPhone] = useState(customerPhone || '')
  const [guestEmail, setGuestEmail] = useState('')

  useEffect(() => {
    if (customerName?.trim() && !guestName) setGuestName(customerName.trim())
  }, [customerName, guestName])
  useEffect(() => {
    if (customerPhone?.trim() && !guestPhone) setGuestPhone(customerPhone.trim())
  }, [customerPhone, guestPhone])

  // 2. Tip
  const [tipAmount, setTipAmount] = useState(0)

  // 3. Payment Method (ONLY Cash & UPI)
  const enabledPaymentOptions = useMemo(() => {
    const pm = restaurant?.paymentModes || {}
    const filtered = PAYMENT_OPTIONS.filter((opt) => pm[opt.modeKey] !== false)
    return filtered.length > 0 ? filtered : PAYMENT_OPTIONS
  }, [restaurant?.paymentModes])

  const [selectedMethod, setSelectedMethod] = useState('upi')

  useEffect(() => {
    if (
      enabledPaymentOptions.length > 0 &&
      !enabledPaymentOptions.some((o) => o.id === selectedMethod)
    ) {
      setSelectedMethod(enabledPaymentOptions[0].id)
    }
  }, [enabledPaymentOptions, selectedMethod])

  // 4. Coupon
  const [couponInput, setCouponInput] = useState('')
  const [couponLoading, setCouponLoading] = useState(false)
  const [couponError, setCouponError] = useState(null)

  // 5. Request state
  const [paying, setPaying] = useState(false)
  const [paySuccess, setPaySuccess] = useState(null)
  const [payError, setPayError] = useState(null)
  const [showThankYouPopup, setShowThankYouPopup] = useState(false)
  const [selectedStars, setSelectedStars] = useState(5)

  const googleReviewHref = useMemo(() => {
    const direct = restaurant?.googleReviewUrl?.trim()
    if (direct) return direct
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${restaurant?.name || 'Cafe'} ${restaurant?.city || ''}`.trim()
    )}`
  }, [restaurant?.googleReviewUrl, restaurant?.name, restaurant?.city])

  // Totals
  const hasPlacedOrders = (pastOrders || []).filter((o) => o.status !== 'cancelled').length > 0
  const sessionOrdersFallback = useMemo(
    () =>
      (pastOrders || [])
        .filter((o) => o.status !== 'cancelled')
        .reduce((sum, o) => sum + (Number(o.total) || 0), 0),
    [pastOrders]
  )

  const baseBillTotal = hasPlacedOrders
    ? Number(sessionSummary?.total ?? sessionOrdersFallback) || 0
    : 0

  const amountToPay = useMemo(
    () => (hasPlacedOrders ? Number((baseBillTotal + tipAmount).toFixed(2)) : 0),
    [hasPlacedOrders, baseBillTotal, tipAmount]
  )

  const handleApplyCoupon = async (codeOverride) => {
    const code = (codeOverride || couponInput).trim().toUpperCase()
    if (!code || couponLoading) return
    setCouponError(null)
    setCouponLoading(true)
    try {
      await onApplyCoupon?.(code)
      setCouponInput('')
    } catch (err) {
      setCouponError(err.message || (lang === 'hi' ? 'अमान्य कूपन' : 'Invalid coupon code'))
    } finally {
      setCouponLoading(false)
    }
  }

  const handleRequestBill = async () => {
    if (paying) return
    setPayError(null)
    setPaySuccess(null)

    if (!guestName.trim()) {
      setPayError(lang === 'hi' ? 'कृपया अपना नाम लिखें।' : 'Please enter your name.')
      return
    }

    const cleanPhone = guestPhone.replace(/\D/g, '')
    if (cleanPhone && cleanPhone.length < 10) {
      setPayError(
        lang === 'hi' ? 'कृपया सही 10 अंकों का नंबर दर्ज करें।' : 'Please enter a valid 10-digit phone number.'
      )
      return
    }

    const trimmedEmail = guestEmail.trim()
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setPayError(
        lang === 'hi' ? 'कृपया सही ईमेल पता दर्ज करें या खाली छोड़ दें।' : 'Please enter a valid email address or leave it blank.'
      )
      return
    }

    setPaying(true)
    try {
      await api.post(`/api/public/${encodeURIComponent(restaurantSlug)}/bill-payment-request`, {
        tableNumber: tableNumber || '1',
        method: selectedMethod,
        tipAmount,
        amount: amountToPay,
        payerName: guestName.trim(),
        customerPhone: cleanPhone || '',
        customerEmail: trimmedEmail || '',
        sessionToken: sessionToken || undefined,
      })

      const methodLabel = selectedMethod === 'cash' ? 'Cash' : 'UPI'
      setPaySuccess(
        lang === 'hi'
          ? `टेबल ${tableNumber || ''} के लिए ₹${formatINR(amountToPay)} (${methodLabel}) का बिल अनुरोध भेजा गया है।${
              trimmedEmail ? ' भुगतान कन्फर्म होते ही रसीद ईमेल पर भेज दी जाएगी।' : ''
            }`
          : `Bill request sent for ₹${formatINR(amountToPay)} (${methodLabel}).${
              trimmedEmail ? ' Your receipt will be emailed automatically once payment is confirmed.' : ''
            }`
      )
      setShowThankYouPopup(true)
    } catch (err) {
      setPayError(
        err.response?.data?.message ||
          err.message ||
          (lang === 'hi' ? 'बिल अनुरोध भेजा नहीं जा सका।' : 'Unable to send bill request. Please try again.')
      )
    } finally {
      setPaying(false)
    }
  }

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title={lang === 'hi' ? 'बिल का अनुरोध' : 'Requesting for Bill'}
      subtitle={
        tableNumber
          ? `Table ${tableNumber} • ${restaurant?.name || ''}`
          : restaurant?.name || undefined
      }
      maxHeight="max-h-[92vh]"
    >
      <div className="space-y-4 pb-6">
        {/* ── Amount Strip ── */}
        <div className="rounded-xl bg-slate-900 text-white px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
              <Receipt className="w-4 h-4 text-amber-300" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                {lang === 'hi' ? 'कुल बिल' : 'Total Payable'}
              </p>
              <p className="text-[11px] text-slate-400 truncate tabular-nums">
                {hasPlacedOrders && sessionSummary
                  ? `Sub ₹${formatINR(sessionSummary.subtotal)}${
                      sessionSummary.tax > 0 ? ` · Tax ₹${formatINR(sessionSummary.tax)}` : ''
                    }${
                      sessionSummary.serviceCharge > 0
                        ? ` · Svc ₹${formatINR(sessionSummary.serviceCharge)}`
                        : ''
                    }${tipAmount > 0 ? ` · Tip ₹${formatINR(tipAmount)}` : ''}`
                  : !hasPlacedOrders
                  ? lang === 'hi'
                    ? 'अभी तक कोई ऑर्डर प्लेस नहीं हुआ'
                    : 'No order placed yet'
                  : `Table ${tableNumber || ''}`}
              </p>
            </div>
          </div>
          <span className="text-2xl font-extrabold tracking-tight tabular-nums shrink-0">
            ₹{formatINR(amountToPay)}
          </span>
        </div>

        {!hasPlacedOrders && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-4 text-center text-xs font-semibold text-amber-900">
            {lang === 'hi'
              ? 'बिल देखने और अनुरोध भेजने के लिए कृपया पहले कम से कम एक ऑर्डर प्लेस करें।'
              : 'No items in your bill yet. Items appear here only after an order is placed.'}
          </div>
        )}

        {/* ── 1. Your Details (Name, Phone, Email optional) ── */}
        <div className="space-y-2.5 pt-1">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            <User className="w-3.5 h-3.5" />
            <span>{lang === 'hi' ? 'आपकी जानकारी' : 'Your Details'}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={guestName}
              onChange={(e) => {
                setGuestName(e.target.value)
                setPayError(null)
              }}
              placeholder={lang === 'hi' ? 'आपका नाम *' : 'Your Name *'}
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-slate-900 focus:outline-none text-sm font-medium text-slate-900"
            />
            <input
              type="tel"
              value={guestPhone}
              onChange={(e) => {
                setGuestPhone(e.target.value)
                setPayError(null)
              }}
              placeholder={lang === 'hi' ? 'मोबाइल नंबर' : 'Phone Number'}
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-slate-900 focus:outline-none text-sm font-medium text-slate-900"
            />
          </div>

          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="email"
              value={guestEmail}
              onChange={(e) => {
                setGuestEmail(e.target.value)
                setPayError(null)
              }}
              placeholder={
                lang === 'hi'
                  ? 'ईमेल (वैकल्पिक — पेमेंट के बाद रसीद के लिए)'
                  : 'Email (optional — receipt sent after payment)'
              }
              className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-slate-900 focus:outline-none text-sm font-medium text-slate-900"
            />
          </div>
          <p className="text-[11px] text-slate-400">
            {lang === 'hi'
              ? 'भुगतान कन्फर्म होने के बाद ही रसीद ईमेल पर भेजी जाएगी।'
              : 'Receipt is emailed automatically only after your payment is confirmed.'}
          </p>
        </div>

        <hr className="border-slate-100" />

        {/* ── 2. Payment Request Method (ONLY Cash & UPI) ── */}
        <div className="space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            {lang === 'hi' ? 'भुगतान का तरीका चुनें' : 'Request Payment By'}
          </p>

          <div className="grid grid-cols-2 gap-2.5">
            {enabledPaymentOptions.map((opt) => {
              const Icon = opt.icon
              const active = selectedMethod === opt.id
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setSelectedMethod(opt.id)
                    setPaySuccess(null)
                    setPayError(null)
                  }}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                    active
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white hover:border-slate-300 text-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <Icon className={`w-4 h-4 ${active ? 'text-amber-300' : 'text-slate-600'}`} />
                    <span
                      className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                        active ? 'border-amber-300 bg-amber-300 text-slate-900' : 'border-slate-300'
                      }`}
                    >
                      {active && <Check className="w-2.5 h-2.5" strokeWidth={3} />}
                    </span>
                  </div>
                  <p className="text-sm font-bold leading-tight">
                    {lang === 'hi' ? opt.hi : opt.en}
                  </p>
                  <p className={`text-[11px] mt-0.5 ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                    {opt.desc}
                  </p>
                </button>
              )
            })}
          </div>
        </div>

        <hr className="border-slate-100" />

        {/* ── 3. Discount Coupon ── */}
        {(onApplyCoupon || sessionSummary?.couponCode) && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <Tag className="w-3.5 h-3.5" />
                <span>{lang === 'hi' ? 'डिस्काउंट कूपन' : 'Discount Coupon'}</span>
              </div>
              {appliedCoupon && onRemoveCoupon && !sessionSummary?.couponCode && (
                <button
                  type="button"
                  onClick={onRemoveCoupon}
                  className="text-[11px] font-bold text-rose-600 flex items-center gap-0.5 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  <span>Remove</span>
                </button>
              )}
            </div>

            {sessionSummary?.couponCode || appliedCoupon ? (
              <div className="px-3 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-between">
                <span>{sessionSummary?.couponCode || appliedCoupon?.code}</span>
                {sessionSummary?.discountAmount > 0 && (
                  <span className="tabular-nums">-₹{formatINR(sessionSummary.discountAmount)}</span>
                )}
              </div>
            ) : (
              <>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => {
                      setCouponInput(e.target.value.toUpperCase())
                      setCouponError(null)
                    }}
                    placeholder="ENTER CODE"
                    className="flex-1 h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-900 focus:bg-white focus:border-slate-900 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={couponLoading}
                    onClick={() => handleApplyCoupon()}
                    className="h-10 px-4 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    {couponLoading ? '...' : 'Apply'}
                  </button>
                </div>
                {restaurant?.coupons?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {restaurant.coupons.map((c) => (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => handleApplyCoupon(c.code)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-slate-700 cursor-pointer"
                      >
                        {c.code} · {c.type === 'flat' ? `₹${c.value} OFF` : `${c.value}% OFF`}
                      </button>
                    ))}
                  </div>
                )}
                {couponError && <p className="text-[11px] text-rose-600 font-medium">{couponError}</p>}
              </>
            )}
          </div>
        )}

        {/* ── 4. Add Tip ── */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              <HeartHandshake className="w-3.5 h-3.5" />
              <span>{lang === 'hi' ? 'टिप जोड़ें' : 'Add Tip'}</span>
            </div>
            {tipAmount > 0 && (
              <button
                type="button"
                onClick={() => setTipAmount(0)}
                className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {TIP_PRESETS.map((amt) => {
              const active = tipAmount === amt
              return (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setTipAmount((prev) => (prev === amt ? 0 : amt))}
                  className={`h-10 rounded-xl text-xs font-bold border transition cursor-pointer tabular-nums ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  ₹{amt}
                </button>
              )
            })}
          </div>
        </div>

        {/* ── Feedback & Submit CTA ── */}
        {payError && (
          <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
            {payError}
          </p>
        )}

        {paySuccess && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-3 text-xs font-semibold text-emerald-800 flex items-start gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>{paySuccess}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleRequestBill}
          disabled={paying || !hasPlacedOrders}
          className="w-full h-12 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
        >
          {paying ? (
            <>
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>{lang === 'hi' ? 'अनुरोध भेजा जा रहा है...' : 'Requesting bill...'}</span>
            </>
          ) : (
            <span>
              {lang === 'hi'
                ? `₹${formatINR(amountToPay)} का बिल अनुरोध भेजें (${selectedMethod === 'cash' ? 'Cash' : 'UPI'})`
                : `Request Bill · ₹${formatINR(amountToPay)} (${selectedMethod === 'cash' ? 'Cash' : 'UPI'})`}
            </span>
          )}
        </button>
      </div>

      {/* ── Thank You & Google Review Popup (shown immediately after bill request is sent) ── */}
      {showThankYouPopup &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[140] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowThankYouPopup(false)
            }}
          >
            <div className="w-full max-w-[340px] bg-white rounded-3xl p-6 shadow-2xl text-center relative animate-scale-in border border-slate-100">
              <button
                type="button"
                onClick={() => setShowThankYouPopup(false)}
                aria-label="Close"
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center absolute top-3.5 right-3.5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="w-14 h-14 mx-auto mb-3.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center">
                <Check className="w-7 h-7" strokeWidth={2.5} />
              </div>

              <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">
                {lang === 'hi' ? 'आने के लिए धन्यवाद!' : 'Thanks for coming!'}
              </h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                {lang === 'hi'
                  ? `आपका बिल अनुरोध ${restaurant?.name ? `${restaurant.name} ` : ''}स्टाफ को भेज दिया गया है। कृपया अपना अनुभव Google पर ज़रूर रेट करें!`
                  : `Your bill request has been sent to ${restaurant?.name || 'our team'}. We hope you loved dining with us — please rate us on Google!`}
              </p>

              {/* Interactive 5-Star Strip */}
              <div className="flex items-center justify-center gap-1.5 my-4">
                {[1, 2, 3, 4, 5].map((star) => (
                  <a
                    key={star}
                    href={googleReviewHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onMouseEnter={() => setSelectedStars(star)}
                    onClick={() => setSelectedStars(star)}
                    aria-label={`Rate ${star} stars on Google`}
                    className="p-1 transition-transform hover:scale-110"
                  >
                    <Star
                      className={`w-7 h-7 transition-colors ${
                        star <= selectedStars
                          ? 'text-amber-400 fill-amber-400'
                          : 'text-slate-200 fill-slate-200'
                      }`}
                    />
                  </a>
                ))}
              </div>

              <div className="space-y-2">
                <a
                  href={googleReviewHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setShowThankYouPopup(false)}
                  className="w-full h-11 rounded-full bg-[#1C1613] hover:bg-[#120E0C] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors shadow-sm"
                >
                  <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                  <span>{lang === 'hi' ? 'Google पर रेट करें' : 'Rate us on Google'}</span>
                  <ExternalLink className="w-3.5 h-3.5 text-slate-300" />
                </a>
                <button
                  type="button"
                  onClick={() => setShowThankYouPopup(false)}
                  className="w-full h-10 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                >
                  {lang === 'hi' ? 'बाद में' : 'Maybe later'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </BottomSheet>
  )
}
