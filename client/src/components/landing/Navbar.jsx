import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence, useScroll, useSpring } from 'framer-motion'
import { useLang } from '../../context/LangContext'
import { WHATSAPP_URL } from '../../content'

const QRIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect x="2" y="2" width="8" height="8" rx="1" stroke="#f97316" strokeWidth="1.5" />
    <rect x="4" y="4" width="4" height="4" fill="#f97316" />
    <rect x="14" y="2" width="8" height="8" rx="1" stroke="#f97316" strokeWidth="1.5" />
    <rect x="16" y="4" width="4" height="4" fill="#f97316" />
    <rect x="2" y="14" width="8" height="8" rx="1" stroke="#f97316" strokeWidth="1.5" />
    <rect x="4" y="16" width="4" height="4" fill="#f97316" />
    <rect x="14" y="14" width="2" height="2" fill="#f97316" />
    <rect x="18" y="14" width="2" height="2" fill="#f97316" />
    <rect x="14" y="18" width="2" height="2" fill="#f97316" />
    <rect x="18" y="18" width="2" height="2" fill="#f97316" />
    <rect x="22" y="14" width="2" height="2" fill="#f97316" />
    <rect x="14" y="22" width="2" height="2" fill="#f97316" />
  </svg>
)

const WhatsAppIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4" aria-hidden="true">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
    <path d="M12 0C5.373 0 0 5.373 0 12c0 2.124.558 4.117 1.532 5.845L0 24l6.335-1.512A11.934 11.934 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.818 9.818 0 01-5.001-1.368l-.36-.213-3.76.898.944-3.655-.234-.376A9.818 9.818 0 012.182 12C2.182 6.57 6.57 2.182 12 2.182S21.818 6.57 21.818 12 17.43 21.818 12 21.818z" />
  </svg>
)

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const { lang, t, toggle } = useLang()
  const { scrollYProgress } = useScroll()
  const progressScaleX = useSpring(scrollYProgress, {
    stiffness: 160,
    damping: 30,
    restDelta: 0.001,
  })

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Smooth scroll helper
  const handleNav = (e, href) => {
    e.preventDefault()
    setMenuOpen(false)
    const id = href.replace('#', '')
    const el = document.getElementById(id)
    if (el) el.scrollIntoView({ behavior: 'smooth' })
  }

  const links = [
    { label: lang === 'hi' ? 'डेमो वीडियो' : 'Demo', href: '#demo-videos' },
    { label: lang === 'hi' ? 'मेन्यू और शेफ' : 'Menu & Chef', href: '#chef-menu' },
    { label: t.nav.features, href: '#features' },
    { label: t.nav.howItWorks, href: '#how-it-works' },
    { label: t.nav.forOwners, href: '#for-owners' },
  ]

  return (
    <motion.nav
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-[#0d0d0d]/90 backdrop-blur-xl border-b border-white/5 shadow-lg shadow-black/40'
          : 'bg-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
        {/* Logo */}
        <a href="#hero" onClick={e => handleNav(e, '#hero')} className="flex items-center gap-1.5 group">
          <QRIcon />
          <span className="font-display font-bold text-xl text-white group-hover:text-orange-400 transition-colors">
            Table<span className="text-orange-400">Tap</span>
          </span>
        </a>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-6">
          {links.map(l => (
            <a
              key={l.label}
              href={l.href}
              onClick={e => handleNav(e, l.href)}
              className="text-sm text-white/70 hover:text-orange-400 transition-colors font-medium"
            >
              {l.label}
            </a>
          ))}

          {/* EN / Hindi toggle */}
          <button
            onClick={toggle}
            className="flex items-center gap-1 text-xs font-semibold border border-white/15 rounded-full px-3 py-1.5 text-white/60 hover:text-orange-400 hover:border-orange-400/40 transition-all duration-200"
            aria-label="Toggle language"
          >
            <span className={lang === 'en' ? 'text-orange-400' : 'text-white/40'}>EN</span>
            <span className="text-white/20">/</span>
            <span className={lang === 'hi' ? 'text-orange-400' : 'text-white/40'}>हि</span>
          </button>

          <a
            href="#pilot"
            onClick={e => handleNav(e, '#pilot')}
            className="bg-orange-500 hover:bg-orange-400 text-white text-sm font-semibold px-5 py-2 rounded-full transition-all duration-200 shadow-lg shadow-orange-500/20 hover:scale-105"
          >
            {t.nav.freePilot}
          </a>
        </div>

        {/* Mobile: lang toggle + hamburger */}
        <div className="md:hidden flex items-center gap-3">
          <button
            onClick={toggle}
            className="text-xs font-semibold border border-white/15 rounded-full px-2.5 py-1 text-white/60 hover:text-orange-400 hover:border-orange-400/40 transition-all"
            aria-label="Toggle language"
          >
            <span className={lang === 'en' ? 'text-orange-400' : 'text-white/40'}>EN</span>
            <span className="text-white/20 mx-0.5">/</span>
            <span className={lang === 'hi' ? 'text-orange-400' : 'text-white/40'}>हि</span>
          </button>
          <button
            className="p-2 text-white/70 hover:text-orange-400 transition-colors"
            onClick={() => setMenuOpen(v => !v)}
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
              {menuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      <motion.div
        style={{ scaleX: progressScaleX, transformOrigin: 'left center' }}
        aria-hidden="true"
        className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-orange-500 via-amber-300 to-orange-400 pointer-events-none"
      />

      {/* Mobile menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="md:hidden overflow-hidden bg-[#141414]/95 backdrop-blur-xl border-b border-white/5"
          >
            <div className="px-6 py-5 flex flex-col gap-4">
              {links.map(l => (
                <a
                  key={l.label}
                  href={l.href}
                  onClick={e => handleNav(e, l.href)}
                  className="text-white/80 hover:text-orange-400 font-medium transition-colors py-1 text-base"
                >
                  {l.label}
                </a>
              ))}
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-green-400 hover:text-green-300 font-medium transition-colors py-1 text-sm"
              >
                <WhatsAppIcon />
                {t.nav.features === 'Features' ? 'Chat on WhatsApp' : 'WhatsApp पर बात करें'}
              </a>
              <a
                href="#pilot"
                onClick={e => handleNav(e, '#pilot')}
                className="bg-orange-500 text-white text-center font-semibold px-5 py-3 rounded-xl mt-1"
              >
                {t.nav.freePilot}
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  )
}
