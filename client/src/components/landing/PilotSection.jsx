import React, { useState, useRef } from 'react'
import { motion, AnimatePresence, useScroll, useTransform, useSpring } from 'framer-motion'
import { Zap, Lock, Handshake, CheckCircle2 } from 'lucide-react'
import { useLang } from '../../context/LangContext'

const BADGE_ICONS = [Zap, Lock, Handshake]
import { WHATSAPP_URL } from '../../content'
import { submitLead } from '../../services/leadService'

const inputClass =
  'bg-[#1a1a1a] border border-white/10 rounded-xl px-4 py-3 text-base sm:text-sm text-white placeholder:text-white/30 focus:border-orange-500 focus:ring-1 focus:ring-orange-500/30 focus:outline-none w-full transition-colors duration-200'

const errorClass = 'mt-1.5 text-red-400 text-xs font-medium'

const WhatsAppIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4" aria-hidden="true">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
    <path d="M12 0C5.373 0 0 5.373 0 12c0 2.124.558 4.117 1.532 5.845L0 24l6.335-1.512A11.934 11.934 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.818 9.818 0 01-5.001-1.368l-.36-.213-3.76.898.944-3.655-.234-.376A9.818 9.818 0 012.182 12C2.182 6.57 6.57 2.182 12 2.182S21.818 6.57 21.818 12 17.43 21.818 12 21.818z" />
  </svg>
)

const EMPTY_FORM = { name: '', restaurant: '', phone: '', email: '', city: '' }
const EMPTY_ERRORS = { name: '', restaurant: '', phone: '', email: '' }

function validate(form, errors_i18n) {
  const errors = { ...EMPTY_ERRORS }
  let valid = true

  if (!form.name.trim()) {
    errors.name = errors_i18n.name
    valid = false
  }
  if (!form.restaurant.trim()) {
    errors.restaurant = errors_i18n.restaurant
    valid = false
  }
  const phone = form.phone.replace(/\s/g, '')
  if (!/^[6-9][0-9]{9}$/.test(phone)) {
    errors.phone = errors_i18n.phone
    valid = false
  }
  const email = form.email.trim()
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Please enter a valid email address'
    valid = false
  }

  return { errors, valid }
}

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 32 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.15 },
  transition: { duration: 0.6, ease: 'easeOut', delay },
})

export default function PilotSection() {
  const { t } = useLang()
  const c = t.pilot

  const sectionRef = useRef(null)
  const { scrollYProgress: pilotScroll } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  })
  const pp = useSpring(pilotScroll, { stiffness: 90, damping: 24, mass: 0.35 })
  const formRotX = useTransform(pp, [0, 0.45, 1], [16, 0, -4])
  const formScale = useTransform(pp, [0, 0.42, 1], [0.92, 1, 0.98])
  const bgScale = useTransform(pp, [0, 1], [1.0, 1.14])

  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState(EMPTY_ERRORS)
  const [apiError, setApiError] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const handleChange = e => {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
    // Clear field error on change
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }))
    if (apiError) setApiError('')
  }

  const handleSubmit = async e => {
    e.preventDefault()
    setApiError('')

    const { errors: errs, valid } = validate(form, c.errors)
    if (!valid) {
      setErrors(errs)
      return
    }

    setSubmitting(true)
    try {
      await submitLead({
        name: form.name.trim(),
        restaurantName: form.restaurant.trim(),
        phone: form.phone.replace(/\s/g, '').trim(),
        email: form.email.trim().toLowerCase(),
        city: form.city.trim(),
        source: 'landing',
      })
      setSubmitted(true)
    } catch (err) {
      console.error('[PilotSection] Submission error:', err)
      const isDuplicate =
        err.response?.status === 409 ||
        err.response?.data?.code === 'DUPLICATE_REQUEST' ||
        /already under review/i.test(err.response?.data?.message || err.message || '')
      if (isDuplicate) {
        setApiError(
          err.response?.data?.message ||
            'Your request is already under review. We have received your details and will contact you shortly!'
        )
      } else {
        setApiError(
          err.response?.data?.message ||
            err.message ||
            'Unable to submit demo request. Please check your connection and try again.'
        )
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section
      id="pilot"
      ref={sectionRef}
      className="relative w-full bg-[#070707] text-white py-16 sm:py-28 px-5 sm:px-6 lg:px-8 overflow-hidden border-t border-white/[0.04]"
      style={{ scrollMarginTop: '72px', perspective: '1400px' }}
    >
      {/* Parallax Studio Backdrop */}
      <motion.div style={{ scale: bgScale }} aria-hidden="true" className="pointer-events-none absolute inset-0">
        <img
          src="/landing/studio-cafe-hero.webp"
          alt=""
          className="w-full h-full object-cover opacity-15"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#070707] via-[#070707]/80 to-[#070707]" />
      </motion.div>

      {/* Orange glow */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="w-[700px] h-[700px] rounded-full bg-amber-500/10 blur-[140px]" />
      </div>

      <div className="relative max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
        {/* ── Left Column ── */}
        <div className="flex flex-col gap-8">
          <motion.span {...fadeUp(0)} className="inline-block text-orange-400 text-sm font-semibold tracking-widest uppercase">
            {c.tag}
          </motion.span>

          <motion.h2 {...fadeUp(0.05)} className="text-3xl sm:text-5xl font-extrabold leading-tight tracking-tight">
            {c.heading}{' '}
            <span className="text-orange-400">{c.headingAccent}</span>{' '}
            {c.headingEnd}
          </motion.h2>

          <motion.p {...fadeUp(0.1)} className="text-white/60 text-lg leading-relaxed">
            {c.sub}
          </motion.p>

          <motion.div {...fadeUp(0.15)} className="flex flex-col gap-4" style={{ perspective: '1000px' }}>
            {c.badges.map((badge, i) => {
              const Icon = BADGE_ICONS[i % BADGE_ICONS.length]
              return (
                <motion.div
                  key={badge.label}
                  whileHover={{ y: -3, rotateX: 6, rotateY: 3, scale: 1.015 }}
                  transition={{ duration: 0.25 }}
                  style={{ transformStyle: 'preserve-3d' }}
                  className="flex items-center gap-4 bg-white/[0.04] border border-white/10 hover:border-orange-500/40 rounded-2xl px-5 py-4 transition-colors shadow-md shadow-black/30"
                >
                  <div className="w-9 h-9 rounded-xl bg-orange-500/15 border border-orange-500/25 flex items-center justify-center text-orange-400 shrink-0" aria-hidden="true">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-white/80 font-medium">{badge.label}</span>
                </motion.div>
              )
            })}
          </motion.div>

          {/* WhatsApp button */}
          <motion.div {...fadeUp(0.2)}>
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 bg-green-600 hover:bg-green-500 text-white font-semibold px-6 py-3.5 rounded-xl transition-colors duration-200 shadow-lg shadow-green-900/30"
            >
              <WhatsAppIcon />
              {c.whatsapp}
            </a>
          </motion.div>
        </div>

        {/* ── Right Column: 3D Scroll-Elevated Form card ── */}
        <motion.div
          style={{
            rotateX: formRotX,
            scale: formScale,
            transformStyle: 'preserve-3d',
          }}
          className="bg-gradient-to-b from-[#17120c]/95 to-[#0e0c0a]/95 backdrop-blur-2xl border border-amber-400/25 rounded-3xl p-5 sm:p-10 shadow-[0_30px_90px_rgba(0,0,0,0.85),0_0_50px_rgba(249,115,22,0.12)]"
        >
          <h3 className="text-2xl font-bold mb-1">{c.formTitle}</h3>
          <p className="text-white/40 text-sm mb-6">{c.formSub}</p>

          <AnimatePresence mode="wait">
            {submitted ? (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.4 }}
                className="flex flex-col items-center justify-center gap-4 py-12 bg-green-500/10 border border-green-500/30 rounded-2xl text-center"
              >
                <CheckCircle2 className="w-12 h-12 text-emerald-400" aria-hidden="true" />
                <p className="text-green-400 text-xl font-semibold">{c.successTitle}</p>
                <p className="text-white/40 text-sm">{c.successSub}</p>
                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-2 bg-green-600 hover:bg-green-500 text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition-colors"
                >
                  <WhatsAppIcon />
                  {c.whatsapp}
                </a>
              </motion.div>
            ) : (
              <motion.form
                key="form"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onSubmit={handleSubmit}
                noValidate
                className="flex flex-col gap-5"
              >
                {/* Global API error notification */}
                {apiError && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-3.5 bg-red-500/15 border border-red-500/40 rounded-xl text-red-300 text-sm flex items-start gap-2.5 leading-snug"
                    role="alert"
                  >
                    <svg className="w-5 h-5 text-red-400 shrink-0 mt-0.5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    <span>{apiError}</span>
                  </motion.div>
                )}

                {/* Name */}
                <div>
                  <label className="text-white/50 text-xs font-medium mb-1.5 block">
                    {c.fields.name.label}
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder={c.fields.name.placeholder}
                    className={`${inputClass} ${errors.name ? 'border-red-500/60' : ''}`}
                    autoComplete="name"
                  />
                  {errors.name && <p className={errorClass} role="alert">{errors.name}</p>}
                </div>

                {/* Restaurant Name */}
                <div>
                  <label className="text-white/50 text-xs font-medium mb-1.5 block">
                    {c.fields.restaurant.label}
                  </label>
                  <input
                    type="text"
                    name="restaurant"
                    value={form.restaurant}
                    onChange={handleChange}
                    placeholder={c.fields.restaurant.placeholder}
                    className={`${inputClass} ${errors.restaurant ? 'border-red-500/60' : ''}`}
                    autoComplete="organization"
                  />
                  {errors.restaurant && <p className={errorClass} role="alert">{errors.restaurant}</p>}
                </div>

                {/* Phone */}
                <div>
                  <label className="text-white/50 text-xs font-medium mb-1.5 block">
                    {c.fields.phone.label}
                  </label>
                  <div className="flex gap-2">
                    <span className="flex items-center gap-1.5 bg-[#1a1a1a] border border-white/10 rounded-xl px-3 text-white/70 text-sm font-medium select-none whitespace-nowrap">
                      IN +91
                    </span>
                    <input
                      type="tel"
                      name="phone"
                      value={form.phone}
                      onChange={handleChange}
                      placeholder={c.fields.phone.placeholder}
                      maxLength={10}
                      inputMode="numeric"
                      pattern="[6-9][0-9]{9}"
                      className={`${inputClass} ${errors.phone ? 'border-red-500/60' : ''}`}
                      autoComplete="tel"
                    />
                  </div>
                  {errors.phone && <p className={errorClass} role="alert">{errors.phone}</p>}
                </div>

                {/* Email (for onboarding credentials) */}
                <div>
                  <label className="text-white/50 text-xs font-medium mb-1.5 block">
                    Email Address (Optional — for login credentials)
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="you@example.com"
                    className={`${inputClass} ${errors.email ? 'border-red-500/60' : ''}`}
                    autoComplete="email"
                  />
                  {errors.email && <p className={errorClass} role="alert">{errors.email}</p>}
                </div>

                {/* City (Optional) */}
                <div>
                  <label className="text-white/50 text-xs font-medium mb-1.5 block">
                    {c.fields.city.label}
                  </label>
                  <input
                    type="text"
                    name="city"
                    value={form.city}
                    onChange={handleChange}
                    placeholder={c.fields.city.placeholder}
                    className={inputClass}
                    autoComplete="address-level2"
                  />
                </div>

                {/* Submit button */}
                <motion.button
                  type="submit"
                  disabled={submitting}
                  whileHover={{ scale: submitting ? 1 : 1.02 }}
                  whileTap={{ scale: submitting ? 1 : 0.98 }}
                  className="mt-1 w-full bg-orange-500 hover:bg-orange-400 disabled:opacity-60 text-white font-bold py-3.5 rounded-xl transition-colors duration-200 text-base tracking-wide shadow-lg shadow-orange-500/20 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Sending…
                    </>
                  ) : c.submit}
                </motion.button>
              </motion.form>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  )
}
