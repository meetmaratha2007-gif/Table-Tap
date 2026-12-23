import React, { useState, useEffect, useMemo } from 'react'
import {
  Receipt,
  User,
  Users,
  Smartphone,
  Banknote,
  Check,
  Copy,
  Mail,
  MessageCircle,
  ExternalLink,
  Tag,
  HeartHandshake,
  X,
} from 'lucide-react'
import BottomSheet from '../ui/BottomSheet'
import api from '../../services/api'

const DEFAULT_SPLIT_NAMES = ['Guest 1', 'Guest 2', 'Guest 3', 'Guest 4']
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

  // 2. Split & Tip
  const [splitWays, setSplitWays] = useState(1)
  const [splitNames, setSplitNames] = useState(() => [
    customerName?.trim() || DEFAULT_SPLIT_NAMES[0],
    DEFAULT_SPLIT_NAMES[1],
    DEFAULT_SPLIT_NAMES[2],
    DEFAULT_SPLIT_NAMES[3],
  ])
  const [selectedShareIdx, setSelectedShareIdx] = useState(null)
  const [tipAmount, setTipAmount] = useState(0)

  // 3. Payment Method (ONLY Cash & UPI — no Card, no Bank Transfer)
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

  // 5. Request & Email Receipt states
  const [paying, setPaying] = useState(false)
  const [paySuccess, setPaySuccess] = useState(null)
  const [payError, setPayError] = useState(null)
  const [copiedUpi, setCopiedUpi] = useState(false)

  const [receiptSending, setReceiptSending] = useState(false)
  const [receiptMsg, setReceiptMsg] = useState(null)
  const [receiptErr, setReceiptErr] = useState(null)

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
    : Number(cartTotal) || 0

  const grandTotal = useMemo(
    () => Number((baseBillTotal + tipAmount).toFixed(2)),
    [baseBillTotal, tipAmount]
  )

  const splitShares = useMemo(() => {
    const count = Math.max(1, splitWays)
    const totalPaise = Math.round(grandTotal * 100)
    const basePaise = Math.floor(totalPaise / count)
    const remainder = totalPaise - basePaise * count
    return Array.from({ length: count }, (_, idx) => ({
      index: idx,
      name: splitNames[idx] || (idx === 0 && guestName.trim() ? guestName.trim() : `Guest ${idx + 1}`),
      amount: Number(((basePaise + (idx < remainder ? 1 : 0)) / 100).toFixed(2)),
    }))
  }, [grandTotal, splitWays, splitNames, guestName])

  useEffect(() => {
    if (splitWays === 1) setSelectedShareIdx(null)
    else if (selectedShareIdx !== null && selectedShareIdx >= splitWays) setSelectedShareIdx(null)
  }, [splitWays, selectedShareIdx])

  const activeShare =
    splitWays > 1 && selectedShareIdx !== null ? splitShares[selectedShareIdx] : null
  const amountToPay = activeShare ? activeShare.amount : grandTotal

  const upiId = restaurant?.upiId?.trim() || ''
  const buildUpiUrl = (scheme, amt, note) =>
    upiId && amt > 0
      ? `${scheme}://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
          restaurant?.name || 'TableTap Cafe'
        )}&am=${Number(amt).toFixed(2)}&cu=INR&tn=${encodeURIComponent(note)}`
      : ''

  const upiDeepLink = buildUpiUrl('upi', amountToPay, `Table ${tableNumber || ''} Bill`)
  const paytmDeepLink = buildUpiUrl(
    'paytmmp',
    amountToPay,
    `Table ${tableNumber || ''}${activeShare ? ` ${activeShare.name}` : ''} Split`
  )

  const shareSplitText = useMemo(() => {
    const lines = [
      `${restaurant?.name || 'Cafe'} — Table ${tableNumber || ''} Bill Split`,
      `Total: ₹${formatINR(grandTotal)}${tipAmount > 0 ? ` (incl. ₹${formatINR(tipAmount)} tip)` : ''}`,
      '',
      ...splitShares.map((s) => `• ${s.name}: ₹${formatINR(s.amount)}`),
    ]
    if (upiId) {
      lines.push('', `Pay via Paytm / GPay / PhonePe: ${upiId}`)
    }
    return lines.join('\n')
  }, [restaurant?.name, tableNumber, grandTotal, tipAmount, splitShares, upiId])

  const handleCopyUpi = async () => {
    if (!upiId) return
    try {
      await navigator.clipboard.writeText(upiId)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = upiId
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      try {
        document.execCommand('copy')
      } catch {}
      document.body.removeChild(ta)
    }
    setCopiedUpi(true)
    setTimeout(() => setCopiedUpi(false), 1800)
  }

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

  const handleSendReceiptEmail = async (emailOverride) => {
    const trimmed = String(emailOverride ?? guestEmail).trim()
    setReceiptErr(null)
    setReceiptMsg(null)
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setReceiptErr(lang === 'hi' ? 'सही ईमेल पता डालें।' : 'Please enter a valid email.')
      return
    }
    setReceiptSending(true)
    try {
      const res = await api.post(
        `/api/public/${encodeURIComponent(restaurantSlug)}/send-receipt`,
        {
          email: trimmed,
          tableNumber: tableNumber || '1',
          sessionToken: sessionToken || undefined,
          tipAmount,
          paymentMethod: selectedMethod,
          customerName: guestName.trim(),
          fallbackTotal: grandTotal,
          fallbackOrders: pastOrders,
        }
      )
      setReceiptMsg(
        res.data?.message ||
          (lang === 'hi' ? `रसीद ${trimmed} पर भेजी गई` : `Receipt sent to ${trimmed}`)
      )
    } catch (err) {
      setReceiptErr(
        err.response?.data?.message ||
          err.message ||
          (lang === 'hi' ? 'ईमेल रसीद अभी उपलब्ध नहीं है।' : 'Email receipt could not be sent right now.')
      )
    } finally {
      setReceiptSending(false)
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

    setPaying(true)
    try {
      await api.post(`/api/public/${encodeURIComponent(restaurantSlug)}/bill-payment-request`, {
        tableNumber: tableNumber || '1',
        method: selectedMethod,
        tipAmount,
        amount: amountToPay,
        splitWays,
        payerName: activeShare ? activeShare.name : guestName.trim(),
        sessionToken: sessionToken || undefined,
      })

      const methodLabel = selectedMethod === 'cash' ? 'Cash' : 'UPI'
      setPaySuccess(
        lang === 'hi'
          ? `टेबल ${tableNumber || ''} के लिए ₹${formatINR(amountToPay)} (${methodLabel}) का बिल अनुरोध स्टाफ को भेज दिया गया है।`
          : `Bill request sent for ₹${formatINR(amountToPay)} (${methodLabel}). Staff will reach Table ${tableNumber || ''} shortly.`
      )

      // Auto-send receipt if customer entered an optional email
      const trimmedEmail = guestEmail.trim()
      if (trimmedEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        void handleSendReceiptEmail(trimmedEmail)
      }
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
                {activeShare ? `${activeShare.name}'s Share` : lang === 'hi' ? 'कुल बिल' : 'Total Payable'}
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
                  : tipAmount > 0
                  ? `Bill ₹${formatINR(baseBillTotal)} + Tip ₹${formatINR(tipAmount)}`
                  : `Table ${tableNumber || ''}`}
              </p>
            </div>
          </div>
          <span className="text-2xl font-extrabold tracking-tight tabular-nums shrink-0">
            ₹{formatINR(amountToPay)}
          </span>
        </div>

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
                setReceiptErr(null)
                setReceiptMsg(null)
              }}
              placeholder={lang === 'hi' ? 'ईमेल (वैकल्पिक — रसीद के लिए)' : 'Email (optional — for digital receipt)'}
              className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-slate-900 focus:outline-none text-sm font-medium text-slate-900"
            />
          </div>
          {receiptMsg && (
            <p className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
              <Check className="w-3.5 h-3.5" />
              <span>{receiptMsg}</span>
            </p>
          )}
          {receiptErr && <p className="text-[11px] font-medium text-rose-600">{receiptErr}</p>}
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

          {/* UPI quick copy / open app */}
          {selectedMethod === 'upi' && upiId && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                  Cafe UPI ID
                </p>
                <p className="text-xs font-bold text-slate-800 truncate">{upiId}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyUpi}
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 flex items-center gap-1 cursor-pointer"
                >
                  {copiedUpi ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
                {paytmDeepLink && (
                  <a
                    href={paytmDeepLink}
                    className="px-2.5 py-1.5 rounded-lg bg-[#002970] text-white text-[11px] font-semibold hover:bg-[#001d52] flex items-center gap-1"
                  >
                    <span>Paytm</span>
                    <ExternalLink className="w-3 h-3 text-[#00BAF2]" />
                  </a>
                )}
                {upiDeepLink && (
                  <a
                    href={upiDeepLink}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] font-semibold hover:bg-slate-800 flex items-center gap-1"
                  >
                    <span>UPI App</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          )}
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

        {/* ── 5. Split Bill (Compact) ── */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              <Users className="w-3.5 h-3.5" />
              <span>{lang === 'hi' ? 'बिल स्प्लिट करें' : 'Split Bill'}</span>
            </div>
            <div className="flex items-center border border-slate-200 bg-slate-50 rounded-lg overflow-hidden">
              <button
                type="button"
                onClick={() => setSplitWays((n) => Math.max(1, n - 1))}
                className="w-7 h-7 text-sm font-bold text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                −
              </button>
              <span className="px-2.5 text-xs font-bold text-slate-900 tabular-nums">
                {splitWays} {splitWays === 1 ? 'person' : 'people'}
              </span>
              <button
                type="button"
                onClick={() => setSplitWays((n) => Math.min(10, n + 1))}
                className="w-7 h-7 text-sm font-bold text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                +
              </button>
            </div>
          </div>

          {splitWays > 1 && (
            <div className="space-y-2 pt-1">
              <div className="grid grid-cols-2 gap-2">
                {splitShares.map((p) => {
                  const sel = selectedShareIdx === p.index
                  return (
                    <button
                      key={p.index}
                      type="button"
                      onClick={() => setSelectedShareIdx((prev) => (prev === p.index ? null : p.index))}
                      className={`px-3 py-2 rounded-xl border text-left transition cursor-pointer ${
                        sel
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-800'
                      }`}
                    >
                      <p className="text-[11px] font-semibold truncate opacity-80">{p.name}</p>
                      <p className="text-sm font-extrabold tabular-nums">₹{formatINR(p.amount)}</p>
                    </button>
                  )
                })}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {upiId && (
                  <a
                    href={paytmDeepLink}
                    className="w-full h-10 rounded-xl bg-[#002970] hover:bg-[#001d52] text-white text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <Smartphone className="w-3.5 h-3.5 text-[#00BAF2]" />
                    <span>
                      Pay ₹{formatINR(amountToPay)} in Paytm
                    </span>
                  </a>
                )}
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(shareSplitText)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-10 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Share Split on WhatsApp</span>
                </a>
              </div>
            </div>
          )}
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
          disabled={paying}
          className="w-full h-12 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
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

        {guestEmail.trim() && !receiptMsg && (
          <button
            type="button"
            disabled={receiptSending}
            onClick={() => handleSendReceiptEmail()}
            className="w-full h-10 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>{receiptSending ? 'Sending...' : 'Email Digital Receipt Now'}</span>
          </button>
        )}
      </div>
    </BottomSheet>
  )
}
