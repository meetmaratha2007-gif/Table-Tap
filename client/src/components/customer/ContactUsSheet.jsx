import React, { useState } from 'react'
import {
  Phone,
  Mail,
  MessageCircle,
  MapPin,
  Star,
  Copy,
  Check,
  ExternalLink,
  UtensilsCrossed,
} from 'lucide-react'
import BottomSheet from '../ui/BottomSheet'
import { resolveImageUrl } from '../../utils/imageUrl'

function normalizeWhatsAppPhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '')
  if (!digits) return ''
  if (digits.length === 10) return `91${digits}`
  return digits
}

export default function ContactUsSheet({
  isOpen = false,
  onClose,
  restaurant,
  tableNumber,
  lang = 'en',
}) {
  const [copiedKey, setCopiedKey] = useState(null)

  const phone = restaurant?.phone?.trim() || ''
  const email = restaurant?.email?.trim() || ''
  const waRaw = restaurant?.whatsappNumber?.trim() || phone
  const waNormalized = normalizeWhatsAppPhone(waRaw)

  const mapHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${restaurant?.name || 'Cafe'} ${restaurant?.address || restaurant?.city || ''}`.trim()
  )}`

  const googleReviewHref =
    restaurant?.googleReviewUrl?.trim() || mapHref

  const emailHref = email
    ? `mailto:${email}?subject=${encodeURIComponent(
        `Inquiry from Table ${tableNumber || ''} - ${restaurant?.name || 'Cafe'}`
      )}`
    : ''

  const whatsappHref = waNormalized
    ? `https://wa.me/${waNormalized}?text=${encodeURIComponent(
        `Hi ${restaurant?.name || 'Cafe'}, I am reaching out from Table ${tableNumber || ''}.`
      )}`
    : ''

  const handleCopy = async (key, value) => {
    if (!value) return
    try {
      await navigator.clipboard.writeText(value)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = value
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      try {
        document.execCommand('copy')
      } catch {}
      document.body.removeChild(ta)
    }
    setCopiedKey(key)
    setTimeout(() => setCopiedKey(null), 2000)
  }

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title={lang === 'hi' ? 'संपर्क करें (Contact Us)' : 'Contact Us'}
      subtitle={restaurant?.name || 'Cafe Contact Details'}
      maxHeight="max-h-[90vh]"
    >
      <div className="space-y-4 pb-5">
        {/* ── Cafe Card & Location ── */}
        <section className="rounded-2xl border border-stone-200 bg-white p-4 space-y-3">
          <div className="flex items-center gap-3">
            {restaurant?.logoUrl ? (
              <img
                src={resolveImageUrl(restaurant.logoUrl)}
                alt={restaurant.name}
                className="w-12 h-12 rounded-2xl object-contain bg-white border border-stone-200 p-0.5 shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-500 via-amber-500 to-orange-600 text-white font-black flex items-center justify-center text-lg shrink-0">
                {restaurant?.name?.charAt(0) || <UtensilsCrossed className="w-5 h-5" />}
              </div>
            )}
            <div className="min-w-0">
              <h4 className="text-base font-extrabold text-slate-900 truncate">
                {restaurant?.name || 'Demo Cafe'}
              </h4>
              {restaurant?.city && (
                <p className="text-xs font-medium text-slate-500">{restaurant.city}</p>
              )}
            </div>
          </div>

          {restaurant?.address && (
            <div className="flex items-start justify-between gap-2 pt-2 border-t border-slate-100">
              <div className="flex items-start gap-2 text-xs text-slate-600">
                <MapPin className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{restaurant.address}</span>
              </div>
              <a
                href={mapHref}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-[11px] font-bold text-slate-700 shrink-0 flex items-center gap-1"
              >
                <span>{lang === 'hi' ? 'मैप' : 'Map'}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}
        </section>

        {/* ── Contact Methods: Phone, Email, WhatsApp ── */}
        <section className="space-y-2.5">
          {/* Phone Number */}
          <div className="rounded-2xl border border-stone-200 bg-white p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                <Phone className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                  {lang === 'hi' ? 'फ़ोन नंबर' : 'Phone Number'}
                </span>
                <span className="text-sm font-bold text-slate-900 truncate block tabular-nums">
                  {phone || (lang === 'hi' ? 'उपलब्ध नहीं' : 'Not configured')}
                </span>
              </div>
            </div>
            {phone && (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopy('phone', phone)}
                  className="p-2 rounded-xl border border-stone-200 text-slate-600 hover:bg-stone-50 cursor-pointer"
                  aria-label="Copy phone number"
                >
                  {copiedKey === 'phone' ? (
                    <Check className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
                <a
                  href={`tel:${phone}`}
                  className="min-h-[38px] px-3.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <span>{lang === 'hi' ? 'कॉल' : 'Call'}</span>
                </a>
              </div>
            )}
          </div>

          {/* Email */}
          <div className="rounded-2xl border border-stone-200 bg-white p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                  {lang === 'hi' ? 'ईमेल' : 'Email'}
                </span>
                <span className="text-sm font-bold text-slate-900 truncate block">
                  {email || (lang === 'hi' ? 'उपलब्ध नहीं' : 'Not configured')}
                </span>
              </div>
            </div>
            {emailHref && (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopy('email', email)}
                  className="p-2 rounded-xl border border-stone-200 text-slate-600 hover:bg-stone-50 cursor-pointer"
                  aria-label="Copy email"
                >
                  {copiedKey === 'email' ? (
                    <Check className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
                <a
                  href={emailHref}
                  className="min-h-[38px] px-3.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <span>{lang === 'hi' ? 'ईमेल' : 'Email'}</span>
                </a>
              </div>
            )}
          </div>

          {/* WhatsApp */}
          <div className="rounded-2xl border border-stone-200 bg-white p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <MessageCircle className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                  WhatsApp
                </span>
                <span className="text-sm font-bold text-slate-900 truncate block tabular-nums">
                  {waRaw || (lang === 'hi' ? 'उपलब्ध नहीं' : 'Not configured')}
                </span>
              </div>
            </div>
            {whatsappHref && (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[38px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shrink-0"
              >
                <span>{lang === 'hi' ? 'चैट करें' : 'Chat'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </section>

        {/* ── Google Review CTA ── */}
        <a
          href={googleReviewHref}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full min-h-[46px] px-4 py-3 rounded-2xl border border-amber-200 bg-amber-50 hover:bg-amber-100/70 flex items-center justify-between text-amber-950 transition"
        >
          <div className="flex items-center gap-2.5">
            <Star className="w-4 h-4 text-amber-500 shrink-0" />
            <span className="text-xs font-bold">
              {lang === 'hi' ? 'Google पर हमारा रिव्यू लिखें' : 'Leave a Google Review'}
            </span>
          </div>
          <ExternalLink className="w-4 h-4 text-amber-700" />
        </a>
      </div>
    </BottomSheet>
  )
}
