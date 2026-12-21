import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { createPortal } from 'react-dom'
import {
  Search,
  RefreshCw,
  MessageCircle,
  UserCheck,
  Clock,
  Sparkles,
  Users,
  Cake,
  Tag,
  Gift,
  X,
  Calendar,
  Check,
} from 'lucide-react'
import api from '../../services/api'
import { useSocket } from '../../context/SocketContext'
import { useToast } from '../../components/ui/Toast'
import Button from '../../components/ui/Button'

const DEFAULT_OFFER_SETTINGS = {
  offerWhatsappTemplate:
    'Hi {name}! Special offer from {cafe}: Use coupon *{coupon}* for *{discount}* on your next visit. See you soon!',
  offerCouponCode: 'WELCOME20',
  birthdayWishTemplate:
    'Happy Birthday {name}! Wishing you a wonderful year ahead from {cafe}. Celebrate with us & enjoy *{discount}* off using coupon *{coupon}*!',
  birthdayCouponCode: 'BDAY25',
  coupons: [],
}

const formatPhoneDisplay = (phone = '') => {
  const digits = String(phone).replace(/\D/g, '')
  if (digits.length === 10) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`
  }
  return phone
}

const formatRelativeVisit = (days) => {
  if (days === 0) return 'Today'
  if (days === 1) return 'Yesterday'
  return `${days} days ago`
}

const formatShortDate = (dateStr) => {
  if (!dateStr) return ''
  try {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  } catch {
    return ''
  }
}

const formatCouponDiscountText = (coupon) => {
  if (!coupon) return 'a special discount'
  return coupon.type === 'flat' ? `₹${coupon.value} OFF` : `${coupon.value}% OFF`
}

const renderTemplate = (template, { guest, restaurantName, couponCode, coupons = [] }) => {
  const name = guest.name && guest.name !== 'Guest' ? guest.name : 'there'
  const matched = coupons.find(
    (c) => String(c.code || '').toUpperCase() === String(couponCode || '').toUpperCase()
  )
  const discount = formatCouponDiscountText(matched)
  const code = couponCode || matched?.code || 'SPECIAL'

  return String(template || '')
    .replace(/\{name\}/gi, name)
    .replace(/\{cafe\}/gi, restaurantName || 'our cafe')
    .replace(/\{coupon\}/gi, code)
    .replace(/\{discount\}/gi, discount)
}

const buildWhatsAppHref = (phone, message) => {
  const digits = String(phone || '').replace(/\D/g, '')
  const e164 = digits.length === 10 ? `91${digits}` : digits
  return `https://wa.me/${e164}?text=${encodeURIComponent(message)}`
}

export default function AdminGuestsPage() {
  const { subscribe, reconnectTrigger } = useSocket()
  const { success: toastSuccess, error: toastError } = useToast()

  const cached = api.getCached('/api/guests')?.data
  const [guests, setGuests] = useState(() => cached?.guests || [])
  const [restaurantName, setRestaurantName] = useState(
    () => cached?.restaurantName || 'our restaurant'
  )
  const [offerSettings, setOfferSettings] = useState(
    () => cached?.offerSettings || DEFAULT_OFFER_SETTINGS
  )
  const [summary, setSummary] = useState(
    () =>
      cached?.summary || {
        total: 0,
        frequentCount: 0,
        lapsedCount: 0,
        birthdayTodayCount: 0,
        birthdaySavedCount: 0,
        lapsedDays: 14,
        frequentMinVisits: 3,
      }
  )
  const [loading, setLoading] = useState(() => !cached)
  const [error, setError] = useState(null)

  const [segment, setSegment] = useState('all') // 'all' | 'frequent' | 'lapsed' | 'birthday'
  const [searchQuery, setSearchQuery] = useState('')

  // Inline birthday editor state
  const [editingBdayId, setEditingBdayId] = useState(null)
  const [bdayDraft, setBdayDraft] = useState('')
  const [savingBday, setSavingBday] = useState(false)

  // Offer & Birthday Campaign Setup Modal
  const [isSetupOpen, setIsSetupOpen] = useState(false)
  const [savingSetup, setSavingSetup] = useState(false)
  const [draftSetup, setDraftSetup] = useState({
    offerWhatsappTemplate: DEFAULT_OFFER_SETTINGS.offerWhatsappTemplate,
    offerCouponCode: DEFAULT_OFFER_SETTINGS.offerCouponCode,
    birthdayWishTemplate: DEFAULT_OFFER_SETTINGS.birthdayWishTemplate,
    birthdayCouponCode: DEFAULT_OFFER_SETTINGS.birthdayCouponCode,
    birthdayCouponType: 'percent',
    birthdayCouponValue: 25,
  })

  const fetchGuests = useCallback(async ({ silent = false } = {}) => {
    const hasCached = Boolean(api.getCached('/api/guests'))
    try {
      if (!silent && !hasCached) setLoading(true)
      setError(null)
      const res = await api.get('/api/guests')
      setGuests(res.data?.guests || [])
      setRestaurantName(res.data?.restaurantName || 'our restaurant')
      if (res.data?.offerSettings) setOfferSettings(res.data.offerSettings)
      if (res.data?.summary) setSummary(res.data.summary)
      setLoading(false)
    } catch (err) {
      console.error('Failed to load guests:', err)
      if (!hasCached && !silent) {
        setError(err.message || 'Unable to load guest profiles')
      }
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchGuests({ silent: Boolean(api.getCached('/api/guests')) })
  }, [fetchGuests, reconnectTrigger])

  // Real-time refresh when new orders / guest profiles arrive
  useEffect(() => {
    const unsubGuest = subscribe('guest:updated', () => fetchGuests({ silent: true }))
    const unsubOrder = subscribe('order:new', () => fetchGuests({ silent: true }))
    return () => {
      unsubGuest()
      unsubOrder()
    }
  }, [subscribe, fetchGuests])

  const openSetupModal = () => {
    const coupons = offerSettings.coupons || []
    const bdayCode = (offerSettings.birthdayCouponCode || 'BDAY25').toUpperCase()
    const existingBday = coupons.find((c) => String(c.code || '').toUpperCase() === bdayCode)

    setDraftSetup({
      offerWhatsappTemplate:
        offerSettings.offerWhatsappTemplate || DEFAULT_OFFER_SETTINGS.offerWhatsappTemplate,
      offerCouponCode: offerSettings.offerCouponCode || coupons[0]?.code || 'WELCOME20',
      birthdayWishTemplate:
        offerSettings.birthdayWishTemplate || DEFAULT_OFFER_SETTINGS.birthdayWishTemplate,
      birthdayCouponCode: bdayCode,
      birthdayCouponType: existingBday?.type || 'percent',
      birthdayCouponValue: existingBday?.value || 25,
    })
    setIsSetupOpen(true)
  }

  const handleSaveSetup = async (e) => {
    e.preventDefault()
    if (savingSetup) return
    try {
      setSavingSetup(true)

      const cleanOfferCode = String(draftSetup.offerCouponCode || '')
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, '')
      const cleanBdayCode = String(draftSetup.birthdayCouponCode || '')
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, '')

      const existingCoupons = [...(offerSettings.coupons || [])]
      if (cleanBdayCode) {
        const bdayVal = Math.max(1, Number(draftSetup.birthdayCouponValue) || 25)
        const idx = existingCoupons.findIndex(
          (c) => String(c.code || '').toUpperCase() === cleanBdayCode
        )
        const couponObj = {
          code: cleanBdayCode,
          type: draftSetup.birthdayCouponType === 'flat' ? 'flat' : 'percent',
          value: bdayVal,
          minOrder: 0,
          isActive: true,
        }
        if (idx >= 0) existingCoupons[idx] = { ...existingCoupons[idx], ...couponObj }
        else existingCoupons.push(couponObj)
      }

      await api.patch('/api/restaurant/me', {
        offerWhatsappTemplate: draftSetup.offerWhatsappTemplate,
        offerCouponCode: cleanOfferCode,
        birthdayWishTemplate: draftSetup.birthdayWishTemplate,
        birthdayCouponCode: cleanBdayCode,
        coupons: existingCoupons,
      })

      api.clearCache(['/api/guests', '/api/restaurant'])
      await fetchGuests({ silent: true })
      setIsSetupOpen(false)
      toastSuccess('WhatsApp offer & birthday coupon saved!')
    } catch (err) {
      toastError(err.message || 'Unable to save campaign settings')
    } finally {
      setSavingSetup(false)
    }
  }

  const handleSaveBirthday = async (guestId) => {
    if (savingBday) return
    try {
      setSavingBday(true)
      await api.patch(`/api/guests/${guestId}`, { birthDate: bdayDraft })
      api.clearCache(['/api/guests'])
      await fetchGuests({ silent: true })
      setEditingBdayId(null)
      toastSuccess(bdayDraft ? 'Guest birthday saved!' : 'Birthday cleared')
    } catch (err) {
      toastError(err.message || 'Failed to update birthday')
    } finally {
      setSavingBday(false)
    }
  }

  const filteredGuests = useMemo(() => {
    let list = guests
    if (segment === 'frequent') {
      list = [...guests]
        .filter((g) => g.isFrequent)
        .sort(
          (a, b) =>
            b.visitCount - a.visitCount ||
            new Date(b.lastVisitAt) - new Date(a.lastVisitAt)
        )
    } else if (segment === 'lapsed') {
      list = [...guests]
        .filter((g) => g.isLapsed)
        .sort(
          (a, b) =>
            b.visitCount - a.visitCount || b.daysSinceLastVisit - a.daysSinceLastVisit
        )
    } else if (segment === 'birthday') {
      list = [...guests]
        .filter((g) => Boolean(g.birthMonth && g.birthDay))
        .sort(
          (a, b) =>
            Number(b.isBirthdayToday) - Number(a.isBirthdayToday) ||
            a.birthMonth - b.birthMonth ||
            a.birthDay - b.birthDay
        )
    }

    const q = searchQuery.trim().toLowerCase()
    if (q) {
      list = list.filter(
        (g) =>
          (g.name || '').toLowerCase().includes(q) ||
          (g.phone || '').toLowerCase().includes(q)
      )
    }
    return list
  }, [guests, segment, searchQuery])

  const tabs = [
    { key: 'all', label: 'All Guests', count: summary.total, icon: Users },
    { key: 'frequent', label: 'Mostly Visiting', count: summary.frequentCount, icon: Sparkles },
    { key: 'lapsed', label: 'Lapsed', count: summary.lapsedCount, icon: Clock },
    {
      key: 'birthday',
      label: 'Birthdays',
      count:
        summary.birthdayTodayCount > 0
          ? `${summary.birthdayTodayCount} Today`
          : summary.birthdaySavedCount || 0,
      highlight: summary.birthdayTodayCount > 0,
      icon: Cake,
    },
  ]

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header: Segment Tabs, Search & Offer/Birthday Setup */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 xl:pb-0">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const isActive = segment === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSegment(tab.key)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 shrink-0 ${
                    tab.highlight && !isActive ? 'text-rose-500' : ''
                  }`}
                />
                <span>{tab.label}</span>
                <span
                  className={`tabular-nums px-1.5 py-0.5 rounded-md text-[11px] font-bold ${
                    isActive
                      ? 'bg-white/15 text-white'
                      : tab.highlight
                      ? 'bg-rose-100 text-rose-700'
                      : 'bg-slate-200/70 text-slate-600'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="relative flex-1 sm:flex-initial">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name or phone..."
              className="h-9 pl-8 pr-3 w-full sm:w-52 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-500"
            />
          </div>

          <button
            type="button"
            onClick={openSetupModal}
            className="h-9 px-3.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition cursor-pointer"
          >
            <Gift className="w-3.5 h-3.5" />
            <span>Offer &amp; Birthday Setup</span>
          </button>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => fetchGuests()}
            icon={RefreshCw}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Context Info Strip */}
      {segment === 'lapsed' && (
        <p className="text-xs text-slate-500">
          Showing repeat guests who haven&apos;t visited in {summary.lapsedDays}+ days. Click{' '}
          <strong className="text-slate-700">Send Offer</strong> to share discount coupon{' '}
          <strong className="text-orange-600">{offerSettings.offerCouponCode}</strong> on WhatsApp.
        </p>
      )}
      {segment === 'frequent' && (
        <p className="text-xs text-slate-500">
          Showing your most frequent visitors ({summary.frequentMinVisits}+ visits), ranked by total visits.
        </p>
      )}
      {segment === 'birthday' && (
        <p className="text-xs text-slate-500">
          Guests with saved birthdays. Send your customized WhatsApp wish + coupon{' '}
          <strong className="text-rose-600">{offerSettings.birthdayCouponCode}</strong> with one tap.
        </p>
      )}

      {/* Main Guest Directory Card */}
      {loading && guests.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-16 flex items-center justify-center shadow-card">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-3 border-orange-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs font-semibold text-slate-500">Loading guest profiles...</p>
          </div>
        </div>
      ) : error ? (
        <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center shadow-card">
          <p className="text-sm font-bold text-rose-700">{error}</p>
          <Button variant="primary" size="sm" onClick={() => fetchGuests()} className="mt-4">
            Retry
          </Button>
        </div>
      ) : filteredGuests.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card py-16 px-6 text-center">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <UserCheck className="w-6 h-6" />
          </div>
          <p className="text-sm font-semibold text-slate-900">
            {searchQuery
              ? 'No guests match your search'
              : segment === 'birthday'
              ? 'No guest birthdays saved yet'
              : segment === 'lapsed'
              ? 'No lapsed guests right now'
              : segment === 'frequent'
              ? 'No frequent regulars yet'
              : 'No guest profiles yet'}
          </p>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            Guest profiles, phone numbers, and birthdays are saved automatically from QR table orders or can be added directly here.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Card List (Zero Horizontal Scroll!) */}
          <div className="md:hidden space-y-3">
            {filteredGuests.map((guest) => {
              const offerMsg = renderTemplate(offerSettings.offerWhatsappTemplate, {
                guest,
                restaurantName,
                couponCode: offerSettings.offerCouponCode,
                coupons: offerSettings.coupons,
              })
              const bdayMsg = renderTemplate(offerSettings.birthdayWishTemplate, {
                guest,
                restaurantName,
                couponCode: offerSettings.birthdayCouponCode,
                coupons: offerSettings.coupons,
              })
              const isEditingThisBday = editingBdayId === guest.id

              return (
                <article
                  key={guest.id}
                  className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-card space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-10 h-10 rounded-full text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-xs"
                        style={{ backgroundColor: guest.avatarColor }}
                        aria-hidden="true"
                      >
                        {guest.initials}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-sm text-slate-900 truncate">
                            {guest.name}
                          </span>
                          {guest.isBirthdayToday && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-100 px-2 py-0.5 rounded-full">
                              <Cake className="w-3 h-3" />
                              Today
                            </span>
                          )}
                          {guest.isLapsed ? (
                            <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                              Lapsed
                            </span>
                          ) : guest.isFrequent ? (
                            <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                              Regular
                            </span>
                          ) : null}
                        </div>
                        <p className="text-xs text-slate-600 font-medium tabular-nums mt-0.5">
                          {formatPhoneDisplay(guest.phone)}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-xs font-extrabold text-slate-900 tabular-nums">
                        {guest.visitCount} {guest.visitCount === 1 ? 'visit' : 'visits'}
                      </p>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        ₹{guest.totalSpent.toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-100 text-[11px] text-slate-500 flex-wrap">
                    <span className={guest.isLapsed ? 'text-amber-700 font-semibold' : ''}>
                      Last: {formatRelativeVisit(guest.daysSinceLastVisit)}
                      {guest.lastTableNumber ? ` • T-${guest.lastTableNumber}` : ''}
                    </span>

                    {isEditingThisBday ? (
                      <div className="flex items-center gap-1.5 w-full mt-1">
                        <input
                          type="date"
                          value={bdayDraft}
                          onChange={(e) => setBdayDraft(e.target.value)}
                          className="flex-1 h-9 px-2.5 rounded-lg border border-slate-300 text-xs text-slate-800 bg-white focus:outline-none focus:border-orange-500"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveBirthday(guest.id)}
                          disabled={savingBday}
                          className="h-9 px-3 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                          aria-label="Save birthday"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingBdayId(null)}
                          className="h-9 px-2.5 rounded-lg bg-slate-100 text-slate-600 text-xs cursor-pointer"
                          aria-label="Cancel"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingBdayId(guest.id)
                          setBdayDraft(guest.birthDate || '')
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-orange-600 cursor-pointer"
                      >
                        <Calendar className="w-3 h-3" />
                        <span>
                          {guest.birthdayDisplay
                            ? `B'day: ${guest.birthdayDisplay}`
                            : '+ Add Birthday'}
                        </span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    {(guest.isBirthdayToday || guest.birthdayDisplay) && (
                      <a
                        href={buildWhatsAppHref(guest.phone, bdayMsg)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`flex-1 inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 rounded-xl font-bold text-xs transition-colors shadow-2xs ${
                          guest.isBirthdayToday
                            ? 'bg-rose-600 hover:bg-rose-700 text-white'
                            : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                        }`}
                      >
                        <Cake className="w-3.5 h-3.5" />
                        <span>Wish</span>
                      </a>
                    )}

                    <a
                      href={buildWhatsAppHref(guest.phone, offerMsg)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors shadow-2xs"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Send Offer</span>
                    </a>
                  </div>
                </article>
              )
            })}
          </div>

          {/* Desktop Data Table */}
          <div className="hidden md:block bg-white border border-slate-200/80 rounded-2xl shadow-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/70 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3.5 px-6">Guest</th>
                  <th className="py-3.5 px-4">Phone &amp; Birthday</th>
                  <th className="py-3.5 px-4">Visits</th>
                  <th className="py-3.5 px-4">Last Visit</th>
                  <th className="py-3.5 px-6 text-right">WhatsApp Offer &amp; Wish</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredGuests.map((guest) => {
                  const offerMsg = renderTemplate(offerSettings.offerWhatsappTemplate, {
                    guest,
                    restaurantName,
                    couponCode: offerSettings.offerCouponCode,
                    coupons: offerSettings.coupons,
                  })
                  const bdayMsg = renderTemplate(offerSettings.birthdayWishTemplate, {
                    guest,
                    restaurantName,
                    couponCode: offerSettings.birthdayCouponCode,
                    coupons: offerSettings.coupons,
                  })
                  const isEditingThisBday = editingBdayId === guest.id

                  return (
                    <tr
                      key={guest.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      {/* Guest Logo / Avatar + Name */}
                      <td className="py-4 px-6 align-middle">
                        <div className="flex items-center gap-3">
                          <div
                            className="w-10 h-10 rounded-full text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-xs"
                            style={{ backgroundColor: guest.avatarColor }}
                            aria-hidden="true"
                          >
                            {guest.initials}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold text-slate-900 truncate">
                                {guest.name}
                              </span>
                              {guest.isBirthdayToday && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-100 px-2 py-0.5 rounded-full">
                                  <Cake className="w-3 h-3" />
                                  Birthday Today
                                </span>
                              )}
                              {guest.isLapsed ? (
                                <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                                  Lapsed
                                </span>
                              ) : guest.isFrequent ? (
                                <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                                  Regular
                                </span>
                              ) : null}
                            </div>
                            {guest.lastTableNumber && (
                              <span className="text-[11px] text-slate-400 block mt-0.5">
                                Last at Table {guest.lastTableNumber}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Phone Number & Birthday */}
                      <td className="py-4 px-4 align-middle whitespace-nowrap">
                        <div className="font-medium text-slate-700 text-xs sm:text-sm tabular-nums">
                          {formatPhoneDisplay(guest.phone)}
                        </div>
                        {isEditingThisBday ? (
                          <div className="mt-1.5 flex items-center gap-1">
                            <input
                              type="date"
                              value={bdayDraft}
                              onChange={(e) => setBdayDraft(e.target.value)}
                              className="h-7 px-2 rounded-md border border-slate-300 text-[11px] text-slate-800 bg-white focus:outline-none focus:border-orange-500"
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveBirthday(guest.id)}
                              disabled={savingBday}
                              className="h-7 px-2 rounded-md bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                              aria-label="Save birthday"
                            >
                              <Check className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingBdayId(null)}
                              className="h-7 px-1.5 rounded-md bg-slate-100 text-slate-600 text-[11px] cursor-pointer"
                              aria-label="Cancel"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingBdayId(guest.id)
                              setBdayDraft(guest.birthDate || '')
                            }}
                            className="mt-1 inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-orange-600 transition-colors cursor-pointer"
                            title="Set or edit guest birthday"
                          >
                            <Calendar className="w-3 h-3" />
                            <span>
                              {guest.birthdayDisplay
                                ? `B'day: ${guest.birthdayDisplay}`
                                : '+ Add Birthday'}
                            </span>
                          </button>
                        )}
                      </td>

                      {/* Visit Times & Total Orders */}
                      <td className="py-4 px-4 align-middle whitespace-nowrap">
                        <span className="font-bold text-slate-900 text-xs sm:text-sm tabular-nums">
                          {guest.visitCount} {guest.visitCount === 1 ? 'visit' : 'visits'}
                        </span>
                        <span className="text-[11px] text-slate-400 block mt-0.5 tabular-nums">
                          {guest.totalOrders} {guest.totalOrders === 1 ? 'order' : 'orders'} · ₹
                          {guest.totalSpent.toLocaleString('en-IN')}
                        </span>
                      </td>

                      {/* Last Visit */}
                      <td className="py-4 px-4 align-middle whitespace-nowrap">
                        <span
                          className={`text-xs sm:text-sm font-semibold ${
                            guest.isLapsed ? 'text-amber-700' : 'text-slate-700'
                          }`}
                        >
                          {formatRelativeVisit(guest.daysSinceLastVisit)}
                        </span>
                        <span className="text-[11px] text-slate-400 block mt-0.5 tabular-nums">
                          {formatShortDate(guest.lastVisitAt)}
                        </span>
                      </td>

                      {/* WhatsApp Offer & Birthday Wish Actions */}
                      <td className="py-4 px-6 align-middle text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-2">
                          {(guest.isBirthdayToday || guest.birthdayDisplay) && (
                            <a
                              href={buildWhatsAppHref(guest.phone, bdayMsg)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-xl font-semibold text-xs transition-colors shadow-2xs ${
                                guest.isBirthdayToday
                                  ? 'bg-rose-600 hover:bg-rose-700 text-white'
                                  : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                              }`}
                              title={`Send WhatsApp Birthday Wish + ${offerSettings.birthdayCouponCode}`}
                            >
                              <Cake className="w-3.5 h-3.5" />
                              <span>Wish</span>
                            </a>
                          )}

                          <a
                            href={buildWhatsAppHref(guest.phone, offerMsg)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-colors shadow-2xs"
                            title={`Send WhatsApp offer (${offerSettings.offerCouponCode}) to ${guest.name}`}
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>Send Offer</span>
                          </a>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          </div>
        </>
      )}

      {/* ── Admin Offer & Birthday Coupon Setup Modal (Portaled to body for mobile safety) ── */}
      {isSetupOpen && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label="WhatsApp Offer and Birthday Setup"
          className="fixed inset-0 z-[100] h-[100dvh] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsSetupOpen(false)
          }}
        >
          <form
            onSubmit={handleSaveSetup}
            className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Gift className="w-4 h-4 text-orange-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  WhatsApp Offer &amp; Birthday Coupon Setup
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsSetupOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-5 overflow-y-auto text-xs">
              {/* Placeholders Hint */}
              <div className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] text-slate-600">
                Use placeholders: <code className="font-mono font-bold">{'{name}'}</code>,{' '}
                <code className="font-mono font-bold">{'{cafe}'}</code>,{' '}
                <code className="font-mono font-bold">{'{coupon}'}</code>,{' '}
                <code className="font-mono font-bold">{'{discount}'}</code>
              </div>

              {/* 1. Promotional Offer & Discount */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <label className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-emerald-600" />
                    <span>WhatsApp Offer &amp; Discount</span>
                  </label>
                  <select
                    value={draftSetup.offerCouponCode}
                    onChange={(e) =>
                      setDraftSetup((p) => ({ ...p, offerCouponCode: e.target.value }))
                    }
                    className="h-9 sm:h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800 max-w-full"
                  >
                    {(offerSettings.coupons || []).map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.code} ({c.type === 'flat' ? `₹${c.value}` : `${c.value}%`} OFF)
                      </option>
                    ))}
                    {!(offerSettings.coupons || []).some(
                      (c) => c.code === draftSetup.offerCouponCode
                    ) && (
                      <option value={draftSetup.offerCouponCode}>
                        {draftSetup.offerCouponCode}
                      </option>
                    )}
                  </select>
                </div>

                <textarea
                  rows={3}
                  maxLength={500}
                  value={draftSetup.offerWhatsappTemplate}
                  onChange={(e) =>
                    setDraftSetup((p) => ({ ...p, offerWhatsappTemplate: e.target.value }))
                  }
                  className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:bg-white focus:border-orange-500 focus:outline-none"
                />
              </div>

              {/* 2. Birthday Wish & Birthday Coupon */}
              <div className="space-y-2.5 pt-3 border-t border-slate-100">
                <label className="font-bold text-slate-800 flex items-center gap-1.5">
                  <Cake className="w-3.5 h-3.5 text-rose-600" />
                  <span>Birthday Wish &amp; Birthday Coupon</span>
                </label>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <div className="col-span-2 sm:col-span-1">
                    <span className="block text-[10px] font-semibold text-slate-500 mb-1">
                      Birthday Coupon Code
                    </span>
                    <input
                      type="text"
                      maxLength={24}
                      value={draftSetup.birthdayCouponCode}
                      onChange={(e) =>
                        setDraftSetup((p) => ({
                          ...p,
                          birthdayCouponCode: e.target.value.toUpperCase(),
                        }))
                      }
                      placeholder="BDAY25"
                      className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-slate-50 font-mono font-bold text-slate-900 focus:bg-white focus:border-orange-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <span className="block text-[10px] font-semibold text-slate-500 mb-1">
                      Discount Type
                    </span>
                    <select
                      value={draftSetup.birthdayCouponType}
                      onChange={(e) =>
                        setDraftSetup((p) => ({ ...p, birthdayCouponType: e.target.value }))
                      }
                      className="w-full h-9 px-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-900 font-semibold"
                    >
                      <option value="percent">% Off</option>
                      <option value="flat">Flat ₹ Off</option>
                    </select>
                  </div>
                  <div>
                    <span className="block text-[10px] font-semibold text-slate-500 mb-1">
                      Value
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={draftSetup.birthdayCouponType === 'flat' ? 10000 : 90}
                      value={draftSetup.birthdayCouponValue}
                      onChange={(e) =>
                        setDraftSetup((p) => ({ ...p, birthdayCouponValue: e.target.value }))
                      }
                      className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-900 font-bold focus:bg-white focus:border-orange-500 focus:outline-none"
                    />
                  </div>
                </div>

                <textarea
                  rows={3}
                  maxLength={500}
                  value={draftSetup.birthdayWishTemplate}
                  onChange={(e) =>
                    setDraftSetup((p) => ({ ...p, birthdayWishTemplate: e.target.value }))
                  }
                  className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:bg-white focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-end gap-2 bg-slate-50/70">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setIsSetupOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" disabled={savingSetup}>
                {savingSetup ? 'Saving...' : 'Save Settings'}
              </Button>
            </div>
          </form>
        </div>,
        document.body
      )}
    </div>
  )
}
