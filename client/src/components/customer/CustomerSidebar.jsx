import React, { useEffect, useState } from 'react'
import {
  X,
  BellRing,
  Receipt,
  PhoneCall,
  Sun,
  Moon,
  Languages,
  Wifi,
  Copy,
  Check,
  Star,
  MapPin,
  ChevronRight,
  UtensilsCrossed,
  Gamepad2,
} from 'lucide-react'
import { FoodMark } from '../ui/StatusPill'
import { resolveImageUrl } from '../../utils/imageUrl'

export default function CustomerSidebar({
  isOpen = false,
  onClose,
  restaurant,
  tableNumber,
  lang = 'en',
  onSetLang,
  isDark = false,
  onToggleTheme,
  vegOnly = false,
  onToggleVegOnly,
  onOpenService,
  onOpenBill,
  onOpenGames,
  onOpenContact,
  billTotal = 0,
  activeOrdersCount = 0,
}) {
  const [wifiCopied, setWifiCopied] = useState(false)

  useEffect(() => {
    if (!isOpen) return
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKey)
    }
  }, [isOpen, onClose])

  if (!isOpen) return null

  const wifiName = restaurant?.wifiName || ''
  const wifiPassword = restaurant?.wifiPassword || ''

  const googleReviewHref =
    restaurant?.googleReviewUrl?.trim() ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${restaurant?.name || 'Cafe'} ${restaurant?.city || ''}`.trim()
    )}`

  const handleCopyWifi = async () => {
    if (!wifiPassword) return
    try {
      await navigator.clipboard.writeText(wifiPassword)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = wifiPassword
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      try {
        document.execCommand('copy')
      } catch {}
      document.body.removeChild(ta)
    }
    setWifiCopied(true)
    setTimeout(() => setWifiCopied(false), 2000)
  }

  const runAndClose = (fn) => {
    onClose?.()
    setTimeout(() => fn?.(), 90)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'hi' ? 'मेनू साइडबार' : 'Customer Menu Sidebar'}
      className="fixed inset-0 z-50 flex justify-center animate-fade-in"
    >
      {/* Mobile viewport container so drawer aligns cleanly inside 430px shell on desktop */}
      <div className="w-full max-w-[430px] h-full relative flex overflow-hidden">
        {/* Dimmed Glass Backdrop */}
        <div
          onClick={onClose}
          className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px] cursor-pointer"
          aria-hidden="true"
        />

        {/* Slide-in Frosted Glass Drawer */}
        <aside
          className={`relative z-10 w-[84%] max-w-[330px] h-full flex flex-col animate-drawer-in overflow-hidden ${
            isDark ? 'customer-drawer-glass-dark text-slate-100' : 'customer-drawer-glass-light text-slate-900'
          }`}
        >
          {/* Ambient glow inside glass drawer */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden -z-10" aria-hidden="true">
            <div
              className={`absolute -top-14 -left-14 w-48 h-48 rounded-full blur-3xl ${
                isDark ? 'bg-orange-500/20' : 'bg-orange-300/25'
              }`}
            />
            <div
              className={`absolute bottom-8 -right-12 w-40 h-40 rounded-full blur-3xl ${
                isDark ? 'bg-amber-500/15' : 'bg-amber-200/30'
              }`}
            />
          </div>

          {/* ── 1. Cafe Profile Header ── */}
          <div
            className={`px-4 pt-5 pb-4 border-b flex items-start justify-between gap-3 shrink-0 ${
              isDark ? 'border-white/10' : 'border-stone-200/80'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              {restaurant?.logoUrl ? (
                <img
                  src={resolveImageUrl(restaurant.logoUrl)}
                  alt={restaurant.name}
                  className="w-11 h-11 rounded-2xl object-contain bg-white border border-stone-200 p-0.5 shrink-0"
                />
              ) : (
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-orange-500 via-amber-500 to-orange-600 text-white font-black flex items-center justify-center text-lg shadow-sm shadow-orange-500/30 shrink-0">
                  {restaurant?.name?.charAt(0) || <UtensilsCrossed className="w-5 h-5" />}
                </div>
              )}
              <div className="min-w-0">
                <h2
                  className={`font-extrabold text-sm truncate leading-tight ${
                    isDark ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {restaurant?.name || 'TableTap Cafe'}
                </h2>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                  <span
                    className={`text-[11px] font-semibold truncate ${
                      isDark ? 'text-slate-300' : 'text-stone-600'
                    }`}
                  >
                    {tableNumber
                      ? lang === 'hi'
                        ? `टेबल ${tableNumber}`
                        : `Table ${tableNumber}`
                      : restaurant?.city || 'Dine-in'}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={lang === 'hi' ? 'साइडबार बंद करें' : 'Close menu'}
              className={`p-2 rounded-xl transition cursor-pointer shrink-0 ${
                isDark
                  ? 'text-slate-400 hover:text-white hover:bg-white/10'
                  : 'text-stone-500 hover:text-slate-900 hover:bg-stone-200/60'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* ── Scrollable Body ── */}
          <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-5">
            {/* ── 2. Quick Table Actions ── */}
            <div className="space-y-1.5">
              <p
                className={`px-2 text-[10px] font-bold uppercase tracking-wider ${
                  isDark ? 'text-slate-400' : 'text-stone-400'
                }`}
              >
                {lang === 'hi' ? 'टेबल सेवाएं' : 'Table Services'}
              </p>

              {/* Service Screen */}
              <button
                type="button"
                onClick={() => runAndClose(onOpenService)}
                className={`w-full px-3 py-2.5 rounded-2xl flex items-center justify-between gap-2.5 border transition cursor-pointer ${
                  isDark
                    ? 'bg-white/6 hover:bg-white/12 border-white/10 text-slate-100'
                    : 'bg-white/80 hover:bg-white border-stone-200/80 text-slate-800 shadow-2xs'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-orange-500/15 text-orange-500 flex items-center justify-center shrink-0">
                    <BellRing className="w-4 h-4" />
                  </div>
                  <div className="text-left min-w-0">
                    <span className="text-xs font-bold block">
                      {lang === 'hi' ? 'सर्विस (वेटर बुलाएं)' : 'Service'}
                    </span>
                    <span
                      className={`text-[10px] block truncate ${
                        isDark ? 'text-slate-400' : 'text-stone-500'
                      }`}
                    >
                      {lang === 'hi' ? 'वेटर कॉल और WiFi पासवर्ड' : 'Call waiter & WiFi'}
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 opacity-40 shrink-0" />
              </button>

              {/* Bill Screen */}
              <button
                type="button"
                onClick={() => runAndClose(onOpenBill)}
                className={`w-full px-3 py-2.5 rounded-2xl flex items-center justify-between gap-2.5 border transition cursor-pointer ${
                  isDark
                    ? 'bg-white/6 hover:bg-white/12 border-white/10 text-slate-100'
                    : 'bg-white/80 hover:bg-white border-stone-200/80 text-slate-800 shadow-2xs'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                    <Receipt className="w-4 h-4" />
                  </div>
                  <div className="text-left min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold">
                        {lang === 'hi' ? 'बिल और भुगतान' : 'Bill & Pay'}
                      </span>
                      {activeOrdersCount > 0 && (
                        <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-orange-500 text-white tabular-nums">
                          {activeOrdersCount}
                        </span>
                      )}
                    </div>
                    <span
                      className={`text-[10px] block truncate ${
                        isDark ? 'text-slate-400' : 'text-stone-500'
                      }`}
                    >
                      {billTotal > 0
                        ? lang === 'hi'
                          ? `वर्तमान बिल ₹${billTotal} • स्प्लिट और टिप`
                          : `Current ₹${billTotal} • Split & Tip`
                        : lang === 'hi'
                        ? 'बिल बांटें, टिप और टेबल पर पे करें'
                        : 'Split bill, tip & Pay at Table'}
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 opacity-40 shrink-0" />
              </button>

              {/* Wait-Time Multiplayer Games */}
              {onOpenGames && (
                <button
                  type="button"
                  onClick={() => runAndClose(onOpenGames)}
                  className={`w-full px-3 py-2.5 rounded-2xl flex items-center justify-between gap-2.5 border transition cursor-pointer ${
                    isDark
                      ? 'bg-white/6 hover:bg-white/12 border-white/10 text-slate-100'
                      : 'bg-white/80 hover:bg-white border-stone-200/80 text-slate-800 shadow-2xs'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
                      <Gamepad2 className="w-4 h-4" />
                    </div>
                    <div className="text-left min-w-0">
                      <span className="text-xs font-bold block">
                        {lang === 'hi' ? 'वेट-टाइम गेम्स' : 'Wait-Time Games'}
                      </span>
                      <span
                        className={`text-[10px] block truncate ${
                          isDark ? 'text-slate-400' : 'text-stone-500'
                        }`}
                      >
                        {lang === 'hi'
                          ? 'टेबल या पूरे कैफे के साथ खेलें'
                          : 'Play with your table or cafe'}
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 opacity-40 shrink-0" />
                </button>
              )}

              {/* Contact Us */}
              <button
                type="button"
                onClick={() => runAndClose(onOpenContact)}
                className={`w-full px-3 py-2.5 rounded-2xl flex items-center justify-between gap-2.5 border transition cursor-pointer ${
                  isDark
                    ? 'bg-white/6 hover:bg-white/12 border-white/10 text-slate-100'
                    : 'bg-white/80 hover:bg-white border-stone-200/80 text-slate-800 shadow-2xs'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-sky-500/15 text-sky-500 flex items-center justify-center shrink-0">
                    <PhoneCall className="w-4 h-4" />
                  </div>
                  <div className="text-left min-w-0">
                    <span className="text-xs font-bold block">
                      {lang === 'hi' ? 'संपर्क करें (Contact Us)' : 'Contact Us'}
                    </span>
                    <span
                      className={`text-[10px] block truncate ${
                        isDark ? 'text-slate-400' : 'text-stone-500'
                      }`}
                    >
                      {lang === 'hi' ? 'फ़ोन, ईमेल और WhatsApp' : 'Phone, Email & WhatsApp'}
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 opacity-40 shrink-0" />
              </button>
            </div>

            {/* ── 3. Display & Language Preferences ── */}
            <div className="space-y-2">
              <p
                className={`px-2 text-[10px] font-bold uppercase tracking-wider ${
                  isDark ? 'text-slate-400' : 'text-stone-400'
                }`}
              >
                {lang === 'hi' ? 'पसंद और थीम' : 'Preferences'}
              </p>

              {/* Day / Night Theme Toggle */}
              <button
                type="button"
                onClick={onToggleTheme}
                aria-pressed={isDark}
                className={`w-full px-3 py-2.5 rounded-2xl flex items-center justify-between border transition cursor-pointer ${
                  isDark
                    ? 'bg-white/6 hover:bg-white/10 border-white/10 text-slate-100'
                    : 'bg-white/80 hover:bg-white border-stone-200/80 text-slate-800 shadow-2xs'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                      isDark ? 'bg-amber-500/20 text-amber-300' : 'bg-amber-100 text-amber-600'
                    }`}
                  >
                    {isDark ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                  </div>
                  <div className="text-left">
                    <span className="text-xs font-bold block">
                      {lang === 'hi' ? 'थीम मोड' : 'Theme'}
                    </span>
                    <span
                      className={`text-[10px] block ${
                        isDark ? 'text-slate-400' : 'text-stone-500'
                      }`}
                    >
                      {isDark
                        ? lang === 'hi'
                          ? 'नाइट मोड चालू'
                          : 'Night Mode'
                        : lang === 'hi'
                        ? 'डे मोड चालू'
                        : 'Day Mode'}
                    </span>
                  </div>
                </div>

                {/* Pill Toggle */}
                <span
                  className={`w-11 h-6 rounded-full p-0.5 flex items-center transition-colors ${
                    isDark ? 'bg-orange-500 justify-end' : 'bg-stone-300 justify-start'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow-xs flex items-center justify-center">
                    {isDark ? (
                      <Moon className="w-3 h-3 text-orange-600" />
                    ) : (
                      <Sun className="w-3 h-3 text-amber-500" />
                    )}
                  </span>
                </span>
              </button>

              {/* Language Switcher (English / हिंदी) */}
              <div
                className={`p-3 rounded-2xl border space-y-2 ${
                  isDark
                    ? 'bg-white/6 border-white/10'
                    : 'bg-white/80 border-stone-200/80 shadow-2xs'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Languages className="w-4 h-4 text-orange-500 shrink-0" />
                  <span className="text-xs font-bold">
                    {lang === 'hi' ? 'भाषा (Language)' : 'Language'}
                  </span>
                </div>
                <div
                  className={`grid grid-cols-2 gap-1.5 p-1 rounded-xl ${
                    isDark ? 'bg-slate-900/70' : 'bg-stone-100'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSetLang?.('en')}
                    className={`min-h-[34px] rounded-lg text-xs font-bold transition cursor-pointer ${
                      lang === 'en'
                        ? 'bg-orange-500 text-white shadow-xs'
                        : isDark
                        ? 'text-slate-300 hover:text-white'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetLang?.('hi')}
                    className={`min-h-[34px] rounded-lg text-xs font-bold transition cursor-pointer ${
                      lang === 'hi'
                        ? 'bg-orange-500 text-white shadow-xs'
                        : isDark
                        ? 'text-slate-300 hover:text-white'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    हिंदी
                  </button>
                </div>
              </div>

              {/* Veg Only Quick Filter */}
              <button
                type="button"
                onClick={onToggleVegOnly}
                aria-pressed={vegOnly}
                className={`w-full px-3 py-2.5 rounded-2xl flex items-center justify-between border transition cursor-pointer ${
                  isDark
                    ? 'bg-white/6 hover:bg-white/10 border-white/10 text-slate-100'
                    : 'bg-white/80 hover:bg-white border-stone-200/80 text-slate-800 shadow-2xs'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/15 flex items-center justify-center">
                    <FoodMark isVeg={true} size="sm" />
                  </div>
                  <div className="text-left">
                    <span className="text-xs font-bold block">
                      {lang === 'hi' ? 'केवल शाकाहारी' : 'Veg Only'}
                    </span>
                    <span
                      className={`text-[10px] block ${
                        isDark ? 'text-slate-400' : 'text-stone-500'
                      }`}
                    >
                      {lang === 'hi' ? 'सिर्फ वेज व्यंजन दिखाएं' : 'Show pure veg dishes'}
                    </span>
                  </div>
                </div>

                <span
                  className={`w-10 h-5 rounded-full p-0.5 flex items-center transition-colors ${
                    vegOnly ? 'bg-emerald-500 justify-end' : isDark ? 'bg-slate-700 justify-start' : 'bg-stone-300 justify-start'
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
                </span>
              </button>
            </div>

            {/* ── 4. Thoughtful Extras: Quick WiFi & Google Review ── */}
            <div className="space-y-2">
              {(wifiName || wifiPassword) && (
                <div
                  className={`p-3 rounded-2xl border flex items-center justify-between gap-2 ${
                    isDark
                      ? 'bg-white/6 border-white/10'
                      : 'bg-white/80 border-stone-200/80 shadow-2xs'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
                      <Wifi className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 block">
                        {lang === 'hi' ? 'मुफ़्त WiFi' : 'Free WiFi'}
                      </span>
                      <span className="text-xs font-bold truncate block">
                        {wifiName || 'Cafe WiFi'}
                      </span>
                    </div>
                  </div>
                  {wifiPassword && (
                    <button
                      type="button"
                      onClick={handleCopyWifi}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 shrink-0 transition cursor-pointer ${
                        wifiCopied
                          ? 'bg-emerald-500 text-white'
                          : isDark
                          ? 'bg-white/12 hover:bg-white/20 text-white'
                          : 'bg-stone-100 hover:bg-stone-200 text-stone-800'
                      }`}
                    >
                      {wifiCopied ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>{lang === 'hi' ? 'कॉपी' : 'Copied'}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>{lang === 'hi' ? 'पासवर्ड' : 'Copy'}</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              )}

              <a
                href={googleReviewHref}
                target="_blank"
                rel="noopener noreferrer"
                className={`w-full px-3 py-2.5 rounded-2xl flex items-center justify-between border transition ${
                  isDark
                    ? 'bg-amber-500/12 hover:bg-amber-500/20 border-amber-500/25 text-amber-200'
                    : 'bg-amber-50/90 hover:bg-amber-100/80 border-amber-200/80 text-amber-950'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Star className="w-4 h-4 text-amber-500 shrink-0" />
                  <span className="text-xs font-bold">
                    {lang === 'hi' ? 'Google पर रेटिंग दें' : 'Rate us on Google'}
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 opacity-50" />
              </a>
            </div>
          </div>

          {/* ── 5. Footer: Cafe Address & TableTap Credit ── */}
          <div
            className={`px-4 py-3 border-t text-[11px] space-y-1 shrink-0 ${
              isDark ? 'border-white/10 text-slate-400' : 'border-stone-200/80 text-stone-500'
            }`}
          >
            {restaurant?.address && (
              <div className="flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-orange-500 shrink-0 mt-0.5" />
                <span className="line-clamp-2 leading-snug">{restaurant.address}</span>
              </div>
            )}
            <p className="text-[10px] font-semibold uppercase tracking-wider opacity-65 pt-0.5">
              TableTap QR Dining
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}
