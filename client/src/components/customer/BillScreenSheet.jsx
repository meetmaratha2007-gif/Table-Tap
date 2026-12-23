import React, { useState, useEffect, useMemo } from 'react'
import {
  Receipt,
  Users,
  HeartHandshake,
  Smartphone,
  CreditCard,
  Banknote,
  Landmark,
  Check,
  Copy,
  Star,
  Mail,
  MessageCircle,
  ExternalLink,
  Tag,
  X,
} from 'lucide-react'
import BottomSheet from '../ui/BottomSheet'
import api from '../../services/api'

const DEFAULT_SPLIT_NAMES = ['Aman', 'Riya', 'Guest 3', 'Guest 4']
const TIP_PRESETS = [10, 20, 30]

const PAYMENT_OPTIONS = [
  { id: 'upi', modeKey: 'upi', en: 'UPI', hi: 'यूपीआई (UPI)', icon: Smartphone },
  { id: 'card', modeKey: 'card', en: 'Card', hi: 'कार्ड (Card)', icon: CreditCard },
  { id: 'cash', modeKey: 'cash', en: 'Cash', hi: 'कैश (Cash)', icon: Banknote },
  {
    id: 'bank_transfer',
    modeKey: 'bankTransfer',
    en: 'Bank Transfer',
    hi: 'बैंक ट्रांसफर',
    icon: Landmark,
  },
]

function formatINR(value) {
  const num = Number(value) || 0
  return num.toLocaleString('en-IN', {
    minimumFractionDigits: Number.isInteger(num) ? 0 : 2,
    maximumFractionDigits: 2,
  })
}

function normalizeWhatsAppPhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '')
  if (!digits) return ''
  if (digits.length === 10) return `91${digits}`
  return digits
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
  appliedCoupon = null,
  onApplyCoupon,
  onRemoveCoupon,
  lang = 'en',
}) {
  const [splitWays, setSplitWays] = useState(2)
  const [splitNames, setSplitNames] = useState(() => [
    customerName?.trim() || DEFAULT_SPLIT_NAMES[0],
    DEFAULT_SPLIT_NAMES[1],
    DEFAULT_SPLIT_NAMES[2],
    DEFAULT_SPLIT_NAMES[3],
  ])
  const [selectedShareIdx, setSelectedShareIdx] = useState(null) // null = pay full bill
  const [tipAmount, setTipAmount] = useState(0)

  const enabledPaymentOptions = useMemo(() => {
    const pm = restaurant?.paymentModes || {}
    return PAYMENT_OPTIONS.filter((opt) => pm[opt.modeKey] !== false)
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

  const [couponInput, setCouponInput] = useState('')
  const [couponLoading, setCouponLoading] = useState(false)
  const [couponError, setCouponError] = useState(null)

  const [receiptEmail, setReceiptEmail] = useState('')
  const [receiptSending, setReceiptSending] = useState(false)
  const [receiptMsg, setReceiptMsg] = useState(null)
  const [receiptErr, setReceiptErr] = useState(null)

  const [paying, setPaying] = useState(false)
  const [paySuccess, setPaySuccess] = useState(null)
  const [payError, setPayError] = useState(null)
  const [copiedField, setCopiedField] = useState(null)

  useEffect(() => {
    if (customerName?.trim()) {
      setSplitNames((prev) => {
        const next = [...prev]
        if (next[0] === DEFAULT_SPLIT_NAMES[0] || !next[0]) {
          next[0] = customerName.trim()
        }
        return next
      })
    }
  }, [customerName])

  // Base bill comes from active session total; if no placed orders yet, preview cartTotal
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

  // Compute exact shares in paise so shares always sum up to grandTotal
  const splitShares = useMemo(() => {
    const count = Math.max(1, splitWays)
    const totalPaise = Math.round(grandTotal * 100)
    const basePaise = Math.floor(totalPaise / count)
    const remainder = totalPaise - basePaise * count

    return Array.from({ length: count }, (_, idx) => {
      const paise = basePaise + (idx < remainder ? 1 : 0)
      return {
        index: idx,
        name: splitNames[idx] || `Guest ${idx + 1}`,
        amount: Number((paise / 100).toFixed(2)),
      }
    })
  }, [grandTotal, splitWays, splitNames])

  useEffect(() => {
    if (splitWays === 1) {
      setSelectedShareIdx(null)
    } else if (selectedShareIdx !== null && selectedShareIdx >= splitWays) {
      setSelectedShareIdx(null)
    }
  }, [splitWays, selectedShareIdx])

  const activeShare =
    splitWays > 1 && selectedShareIdx !== null ? splitShares[selectedShareIdx] : null
  const amountToPay = activeShare ? activeShare.amount : grandTotal

  const handleCopyText = async (key, text) => {
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      try {
        document.execCommand('copy')
      } catch {}
      document.body.removeChild(ta)
    }
    setCopiedField(key)
    setTimeout(() => setCopiedField(null), 2000)
  }

  const handleBillApplyCoupon = async (codeOverride) => {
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

  const handlePayAtTable = async () => {
    if (paying) return
    setPayError(null)
    setPaySuccess(null)
    setPaying(true)

    try {
      await api.post(`/api/public/${encodeURIComponent(restaurantSlug)}/bill-payment-request`, {
        tableNumber: tableNumber || '1',
        method: selectedMethod,
        tipAmount,
        amount: amountToPay,
        splitWays,
        payerName: activeShare ? activeShare.name : '',
        sessionToken: sessionToken || undefined,
      })

      const methodLabel =
        PAYMENT_OPTIONS.find((m) => m.id === selectedMethod)?.[lang === 'hi' ? 'hi' : 'en'] ||
        selectedMethod.toUpperCase()

      setPaySuccess(
        lang === 'hi'
          ? `टेबल ${tableNumber || ''} के लिए ₹${formatINR(amountToPay)} (${methodLabel}) का भुगतान अनुरोध स्टाफ को भेज दिया गया है।`
          : `Payment request of ₹${formatINR(amountToPay)} (${methodLabel}) sent to staff for Table ${tableNumber || ''}.`
      )
    } catch (err) {
      setPayError(
        err.message ||
          (lang === 'hi'
            ? 'भुगतान अनुरोध भेजा नहीं जा सका। कृपया पुनः प्रयास करें।'
            : 'Unable to send payment request. Please try again.')
      )
    } finally {
      setPaying(false)
    }
  }

  const handleSendEmailReceipt = async () => {
    const trimmed = receiptEmail.trim()
    setReceiptErr(null)
    setReceiptMsg(null)
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setReceiptErr(
        lang === 'hi'
          ? 'कृपया सही ईमेल पता दर्ज करें।'
          : 'Please enter a valid email address.'
      )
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
          customerName,
          fallbackTotal: grandTotal,
          fallbackOrders: pastOrders,
        }
      )
      setReceiptMsg(
        res?.message ||
          (lang === 'hi'
            ? `रसीद ${trimmed} पर भेज दी गई है।`
            : `Receipt sent to ${trimmed}`)
      )
    } catch (err) {
      setReceiptErr(
        err.response?.data?.message ||
          err.message ||
          (lang === 'hi'
            ? 'ईमेल रसीद अभी नहीं भेजी जा सकी।'
            : 'Could not send email receipt right now.')
      )
    } finally {
      setReceiptSending(false)
    }
  }

  const shareSplitText = useMemo(() => {
    const lines = [
      `${restaurant?.name || 'Cafe'} — Table ${tableNumber || ''} Bill Split`,
      `Total: ₹${formatINR(grandTotal)}${tipAmount > 0 ? ` (incl. ₹${formatINR(tipAmount)} tip)` : ''}`,
      '',
      ...splitShares.map((s) => `• ${s.name}: ₹${formatINR(s.amount)}`),
    ]
    if (upiId) {
      lines.push('', `Pay via UPI: ${upiId}`)
    }
    return lines.join('\n')
  }, [restaurant?.name, tableNumber, grandTotal, tipAmount, splitShares, upiId])

  // Cafe review & contact URLs
  const googleReviewHref =
    restaurant?.googleReviewUrl?.trim() ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${restaurant?.name || 'Cafe'} ${restaurant?.city || ''}`.trim()
    )}`

  const cafeEmail = restaurant?.email?.trim() || ''
  const emailHref = cafeEmail
    ? `mailto:${cafeEmail}?subject=${encodeURIComponent(
        `Feedback from Table ${tableNumber || ''} - ${restaurant?.name || 'Cafe'}`
      )}`
    : ''

  const cafeWaNumber = normalizeWhatsAppPhone(
    restaurant?.whatsappNumber || restaurant?.phone || ''
  )
  const whatsappHref = cafeWaNumber
    ? `https://wa.me/${cafeWaNumber}?text=${encodeURIComponent(
        `Hi ${restaurant?.name || 'Cafe'}, I am at Table ${tableNumber || ''}.`
      )}`
    : ''

  const upiId = restaurant?.upiId?.trim() || ''
  const bankDetails = restaurant?.bankDetails?.trim() || ''
  const upiDeepLink =
    upiId && amountToPay > 0
      ? `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
          restaurant?.name || 'TableTap Cafe'
        )}&am=${amountToPay.toFixed(2)}&cu=INR&tn=${encodeURIComponent(
          `Table ${tableNumber || ''} Bill`
        )}`
      : ''

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title={lang === 'hi' ? 'बिल स्क्रीन' : 'Bill Screen'}
      subtitle={
        tableNumber
          ? lang === 'hi'
            ? `टेबल ${tableNumber} • ${restaurant?.name || ''}`
            : `Table ${tableNumber} • ${restaurant?.name || ''}`
          : restaurant?.name || undefined
      }
      maxHeight="max-h-[92vh]"
    >
      <div className="space-y-4 pb-5">
        {/* ── 1. Total Amount ── */}
        <section className="rounded-2xl border border-stone-200 bg-white p-4 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                <Receipt className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900">
                    {lang === 'hi' ? 'कुल राशि' : 'Total'}
                  </span>
                  {!hasPlacedOrders && baseBillTotal > 0 && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                      {lang === 'hi' ? 'कार्ट अनुमान' : 'Cart estimate'}
                    </span>
                  )}
                </div>
                {hasPlacedOrders && sessionSummary ? (
                  <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                    {lang === 'hi' ? 'सबटोटल' : 'Subtotal'} ₹{formatINR(sessionSummary.subtotal)}
                    {sessionSummary.tax > 0 && ` • Tax ₹${formatINR(sessionSummary.tax)}`}
                    {sessionSummary.serviceCharge > 0 &&
                      ` • Svc ₹${formatINR(sessionSummary.serviceCharge)}`}
                    {tipAmount > 0 && ` • Tip ₹${formatINR(tipAmount)}`}
                  </p>
                ) : (
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {tipAmount > 0
                      ? lang === 'hi'
                        ? `बिल ₹${formatINR(baseBillTotal)} + टिप ₹${formatINR(tipAmount)}`
                        : `Bill ₹${formatINR(baseBillTotal)} + Tip ₹${formatINR(tipAmount)}`
                      : lang === 'hi'
                      ? 'टेबल बिल सारांश'
                      : 'Table bill summary'}
                  </p>
                )}
              </div>
            </div>

            <span className="text-2xl font-black text-slate-900 tabular-nums">
              ₹{formatINR(grandTotal)}
            </span>
          </div>
        </section>

        {/* ── 2. Split Bill ── */}
        <section className="rounded-2xl border border-stone-200 bg-white p-4 space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-orange-600" />
              <h4 className="text-sm font-bold text-slate-900">
                {lang === 'hi' ? 'बिल बांटें (Split)' : 'Split'}
              </h4>
            </div>
            {splitWays > 1 && (
              <span className="text-[11px] font-medium text-slate-500">
                {lang === 'hi' ? 'हिस्सा चुनने के लिए टैप करें' : 'Tap a card to pay one share'}
              </span>
            )}
          </div>

          {/* 1 | 2 way | 3 | 4 | up to 10 stepper */}
          <div className="flex items-center gap-2">
            <div className="grid grid-cols-4 gap-1.5 flex-1">
              {[
                { count: 1, label: '1' },
                { count: 2, label: lang === 'hi' ? '2' : '2' },
                { count: 3, label: '3' },
                { count: 4, label: '4' },
              ].map((opt) => {
                const active = splitWays === opt.count
                return (
                  <button
                    key={opt.count}
                    type="button"
                    onClick={() => setSplitWays(opt.count)}
                    className={`min-h-[38px] rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      active
                        ? 'bg-orange-500 text-white border-orange-500 shadow-xs'
                        : 'bg-stone-50 text-slate-700 border-stone-200 hover:bg-stone-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                )
              })}
            </div>
            <div className="flex items-center border border-stone-200 bg-stone-50 rounded-xl overflow-hidden shrink-0">
              <button
                type="button"
                onClick={() => setSplitWays((n) => Math.max(1, n - 1))}
                className="w-8 h-[38px] text-sm font-bold text-slate-700 hover:bg-stone-100 cursor-pointer"
              >
                −
              </button>
              <span className="px-2 text-xs font-extrabold text-slate-900 tabular-nums">
                {splitWays}
              </span>
              <button
                type="button"
                onClick={() => setSplitWays((n) => Math.min(10, n + 1))}
                className="w-8 h-[38px] text-sm font-bold text-slate-700 hover:bg-stone-100 cursor-pointer"
              >
                +
              </button>
            </div>
          </div>

          {splitWays > 1 && (
            <a
              href={`https://wa.me/?text=${encodeURIComponent(shareSplitText)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[38px] rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-center gap-1.5 transition"
            >
              <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
              <span>
                {lang === 'hi'
                  ? 'दोस्तों को WhatsApp पर स्प्लिट भेजें'
                  : 'Share Split on WhatsApp'}
              </span>
            </a>
          )}

          {/* Split person cards (e.g. Aman ₹600 | Riya ₹600) */}
          {splitWays > 1 && (
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              {splitShares.map((person) => {
                const isSelected = selectedShareIdx === person.index
                return (
                  <div
                    key={person.index}
                    onClick={() =>
                      setSelectedShareIdx((prev) =>
                        prev === person.index ? null : person.index
                      )
                    }
                    className={`rounded-xl border p-3 transition-all cursor-pointer ${
                      isSelected
                        ? 'border-orange-500 bg-orange-50/70 ring-1 ring-orange-500/30'
                        : 'border-stone-200 bg-stone-50/70 hover:border-stone-300'
                    }`}
                  >
                    <input
                      type="text"
                      value={splitNames[person.index] || ''}
                      maxLength={24}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => {
                        const val = e.target.value
                        setSplitNames((prev) => {
                          const next = [...prev]
                          next[person.index] = val
                          return next
                        })
                      }}
                      placeholder={`Guest ${person.index + 1}`}
                      className="w-full bg-white border border-stone-200 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-800 focus:outline-none focus:border-orange-500"
                    />
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-[11px] text-slate-500 font-medium">
                        {isSelected
                          ? lang === 'hi'
                            ? 'चयनित'
                            : 'Selected'
                          : lang === 'hi'
                          ? 'हिस्सा'
                          : 'Share'}
                      </span>
                      <span className="text-sm font-black text-slate-900 tabular-nums">
                        ₹{formatINR(person.amount)}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>

        {/* ── 3. Add Tip ── */}
        <section className="rounded-2xl border border-stone-200 bg-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <HeartHandshake className="w-4 h-4 text-orange-600" />
              <h4 className="text-sm font-bold text-slate-900">
                {lang === 'hi' ? 'टिप जोड़ें' : 'Add Tip'}
              </h4>
            </div>
            {tipAmount > 0 && (
              <button
                type="button"
                onClick={() => setTipAmount(0)}
                className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                {lang === 'hi' ? 'हटाएं' : 'Clear'}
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
                  className={`min-h-[42px] rounded-xl text-xs font-extrabold border transition-all cursor-pointer tabular-nums ${
                    active
                      ? 'bg-orange-500 text-white border-orange-500 shadow-xs'
                      : 'bg-stone-50 text-slate-800 border-stone-200 hover:bg-stone-100'
                  }`}
                >
                  ₹{amt}
                </button>
              )
            })}
          </div>
        </section>

        {/* ── 3b. Discount Coupon ── */}
        {(onApplyCoupon || sessionSummary?.couponCode) && (
          <section className="rounded-2xl border border-stone-200 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Tag className="w-4 h-4 text-orange-600" />
                <h4 className="text-sm font-bold text-slate-900">
                  {lang === 'hi' ? 'डिस्काउंट कूपन' : 'Discount Coupon'}
                </h4>
              </div>
              {(sessionSummary?.couponCode || appliedCoupon) && onRemoveCoupon && !sessionSummary?.couponCode && (
                <button
                  type="button"
                  onClick={onRemoveCoupon}
                  className="text-[11px] font-bold text-rose-600 hover:underline flex items-center gap-0.5 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  <span>{lang === 'hi' ? 'हटाएं' : 'Remove'}</span>
                </button>
              )}
            </div>

            {sessionSummary?.couponCode || appliedCoupon ? (
              <div className="px-3 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-between">
                <span>
                  {sessionSummary?.couponCode || appliedCoupon?.code}
                  {appliedCoupon
                    ? ` (${
                        appliedCoupon.type === 'flat'
                          ? `₹${appliedCoupon.value} OFF`
                          : `${appliedCoupon.value}% OFF`
                      })`
                    : ''}
                </span>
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
                    placeholder={lang === 'hi' ? 'कोड दर्ज करें (WELCOME20)' : 'Enter code (WELCOME20)'}
                    className="flex-1 min-h-[40px] px-3 bg-stone-50 border border-stone-200 rounded-xl text-xs font-bold uppercase text-slate-800 placeholder:normal-case placeholder:font-normal placeholder:text-slate-400 focus:bg-white focus:border-orange-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={couponLoading}
                    onClick={() => handleBillApplyCoupon()}
                    className="min-h-[40px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                  >
                    {couponLoading ? '...' : lang === 'hi' ? 'लागू करें' : 'Apply'}
                  </button>
                </div>

                {restaurant?.coupons?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {restaurant.coupons.map((c) => (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => handleBillApplyCoupon(c.code)}
                        className="px-2.5 py-1 rounded-lg bg-orange-50 hover:bg-orange-100 border border-orange-200 text-[11px] font-bold text-orange-700 cursor-pointer"
                      >
                        {c.code} • {c.type === 'flat' ? `₹${c.value} OFF` : `${c.value}% OFF`}
                      </button>
                    ))}
                  </div>
                )}

                {couponError && (
                  <p className="text-[11px] text-rose-600 font-medium">{couponError}</p>
                )}
              </>
            )}
          </section>
        )}

        {/* ── 4. Pay at Table ── */}
        <section className="rounded-2xl border border-stone-200 bg-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-slate-900">
              {lang === 'hi' ? 'टेबल पर भुगतान करें' : 'Pay at Table'}
            </h4>
            {activeShare && (
              <button
                type="button"
                onClick={() => setSelectedShareIdx(null)}
                className="text-[11px] font-semibold text-orange-600 hover:underline cursor-pointer"
              >
                {lang === 'hi' ? 'पूरा बिल भरें' : 'Switch to full bill'}
              </button>
            )}
          </div>

          {enabledPaymentOptions.length === 0 ? (
            <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5 text-center text-xs text-slate-500 font-medium">
              {lang === 'hi'
                ? 'टेबल भुगतान विकल्प फ़िलहाल बंद हैं। कृपया काउंटर पर भुगतान करें।'
                : 'Table payment options are currently disabled by the cafe. Please pay at the counter.'}
            </div>
          ) : (
            <div className="space-y-2">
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
                    className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border flex items-center justify-between transition-all cursor-pointer ${
                      active
                        ? 'border-orange-500 bg-orange-50/70 text-orange-900'
                        : 'border-stone-200 bg-stone-50/60 hover:bg-stone-100 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active ? 'text-orange-600' : 'text-slate-500'
                        }`}
                      />
                      <span className="text-xs font-bold">
                        {lang === 'hi' ? opt.hi : opt.en}
                      </span>
                    </div>
                    <span
                      className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                        active
                          ? 'border-orange-500 bg-orange-500 text-white'
                          : 'border-stone-300 bg-white'
                      }`}
                    >
                      {active && <Check className="w-2.5 h-2.5" />}
                    </span>
                  </button>
                )
              })}
            </div>
          )}

          {/* Optional UPI ID or Bank Transfer details card */}
          {selectedMethod === 'upi' && upiId && (
            <div className="rounded-xl bg-stone-50 border border-stone-200 px-3 py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  {lang === 'hi' ? 'कैफे UPI आईडी' : 'Cafe UPI ID'}
                </p>
                <p className="text-xs font-bold text-slate-800 truncate">{upiId}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopyText('upi', upiId)}
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-stone-200 text-[11px] font-semibold text-slate-700 hover:bg-stone-100 flex items-center gap-1 cursor-pointer"
                >
                  {copiedField === 'upi' ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" />
                      <span>{lang === 'hi' ? 'कॉपी हुआ' : 'Copied'}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>{lang === 'hi' ? 'कॉपी' : 'Copy'}</span>
                    </>
                  )}
                </button>
                {upiDeepLink && (
                  <a
                    href={upiDeepLink}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] font-semibold hover:bg-slate-800 flex items-center gap-1"
                  >
                    <span>{lang === 'hi' ? 'UPI ऐप' : 'Open App'}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          )}

          {selectedMethod === 'bank_transfer' && bankDetails && (
            <div className="rounded-xl bg-stone-50 border border-stone-200 px-3 py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  {lang === 'hi' ? 'बैंक विवरण' : 'Bank Details'}
                </p>
                <p className="text-xs font-medium text-slate-800 break-words">{bankDetails}</p>
              </div>
              <button
                type="button"
                onClick={() => handleCopyText('bank', bankDetails)}
                className="px-2.5 py-1.5 rounded-lg bg-white border border-stone-200 text-[11px] font-semibold text-slate-700 hover:bg-stone-100 flex items-center gap-1 shrink-0 cursor-pointer"
              >
                {copiedField === 'bank' ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" />
                    <span>{lang === 'hi' ? 'कॉपी हुआ' : 'Copied'}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>{lang === 'hi' ? 'कॉपी' : 'Copy'}</span>
                  </>
                )}
              </button>
            </div>
          )}

          {payError && (
            <p className="text-xs text-rose-600 font-medium">{payError}</p>
          )}

          {paySuccess && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2.5 text-xs font-semibold text-emerald-800 flex items-start gap-2">
              <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{paySuccess}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handlePayAtTable}
            disabled={paying}
            className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 disabled:opacity-60 text-white font-extrabold text-sm flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer"
          >
            {paying ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>{lang === 'hi' ? 'अनुरोध भेजा जा रहा है...' : 'Sending request...'}</span>
              </>
            ) : (
              <span>
                {activeShare
                  ? lang === 'hi'
                    ? `₹${formatINR(amountToPay)} भुगतान करें (${activeShare.name})`
                    : `Pay ₹${formatINR(amountToPay)} (${activeShare.name})`
                  : lang === 'hi'
                  ? `₹${formatINR(amountToPay)} भुगतान करें`
                  : `Pay ₹${formatINR(amountToPay)}`}
              </span>
            )}
          </button>
        </section>

        {/* ── 4b. Send Receipt to Email ── */}
        <section className="rounded-2xl border border-stone-200 bg-white p-4 space-y-2.5">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-sky-600" />
            <h4 className="text-sm font-bold text-slate-900">
              {lang === 'hi' ? 'ईमेल पर रसीद मंगाएं' : 'Get Receipt on Email'}
            </h4>
          </div>
          <p className="text-[11px] text-slate-500">
            {lang === 'hi'
              ? 'अपना ईमेल डालें और पूरा बिल सीधे इनबॉक्स में पाएं।'
              : 'Enter your email to receive a digital copy of this bill.'}
          </p>
          <div className="flex gap-2">
            <input
              type="email"
              value={receiptEmail}
              onChange={(e) => {
                setReceiptEmail(e.target.value)
                setReceiptErr(null)
                setReceiptMsg(null)
              }}
              placeholder="you@example.com"
              className="flex-1 min-h-[40px] px-3 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium text-slate-800 focus:bg-white focus:border-sky-500 focus:outline-none"
            />
            <button
              type="button"
              disabled={receiptSending}
              onClick={handleSendEmailReceipt}
              className="min-h-[40px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-bold cursor-pointer shrink-0"
            >
              {receiptSending
                ? '...'
                : lang === 'hi'
                ? 'भेजें'
                : 'Send'}
            </button>
          </div>
          {receiptErr && (
            <p className="text-[11px] text-rose-600 font-medium">{receiptErr}</p>
          )}
          {receiptMsg && (
            <p className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
              <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>{receiptMsg}</span>
            </p>
          )}
        </section>

        {/* ── 5. Cafe Links: Google Reviews, Email, WhatsApp ── */}
        <section className="rounded-2xl border border-stone-200 bg-white p-4 space-y-2.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            {lang === 'hi' ? 'कैफे रिव्यू और संपर्क' : 'Cafe Review & Contact'}
          </h4>

          <div className="space-y-2">
            {/* Google Review Option */}
            <a
              href={googleReviewHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50/70 hover:bg-amber-50/70 hover:border-amber-200 flex items-center justify-between transition-colors text-slate-800"
            >
              <div className="flex items-center gap-2.5">
                <Star className="w-4 h-4 text-amber-500 shrink-0" />
                <span className="text-xs font-bold">
                  {lang === 'hi' ? 'Google पर रिव्यू दें' : 'Google Review'}
                </span>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
            </a>

            {/* Cafe Email */}
            {emailHref ? (
              <a
                href={emailHref}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50/70 hover:bg-sky-50/70 hover:border-sky-200 flex items-center justify-between transition-colors text-slate-800"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Mail className="w-4 h-4 text-sky-600 shrink-0" />
                  <div className="min-w-0">
                    <span className="text-xs font-bold block">
                      {lang === 'hi' ? 'कैफे को ईमेल करें' : 'Email'}
                    </span>
                    <span className="text-[11px] text-slate-500 truncate block">
                      {cafeEmail}
                    </span>
                  </div>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </a>
            ) : (
              <div className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50/40 flex items-center gap-2.5 text-slate-400">
                <Mail className="w-4 h-4 shrink-0" />
                <span className="text-xs font-medium">
                  {lang === 'hi' ? 'ईमेल उपलब्ध नहीं है' : 'Email not configured'}
                </span>
              </div>
            )}

            {/* Cafe WhatsApp */}
            {whatsappHref ? (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50/70 hover:bg-emerald-50/70 hover:border-emerald-200 flex items-center justify-between transition-colors text-slate-800"
              >
                <div className="flex items-center gap-2.5">
                  <MessageCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div>
                    <span className="text-xs font-bold block">
                      {lang === 'hi' ? 'कैफे WhatsApp' : 'WhatsApp'}
                    </span>
                    <span className="text-[11px] text-slate-500 block">
                      {restaurant?.whatsappNumber || restaurant?.phone}
                    </span>
                  </div>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
              </a>
            ) : (
              <div className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50/40 flex items-center gap-2.5 text-slate-400">
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span className="text-xs font-medium">
                  {lang === 'hi' ? 'WhatsApp उपलब्ध नहीं है' : 'WhatsApp not configured'}
                </span>
              </div>
            )}
          </div>
        </section>
      </div>
    </BottomSheet>
  )
}
