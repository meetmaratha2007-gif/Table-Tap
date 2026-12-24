import React from 'react'
import { useLang } from '../../context/LangContext'
import { WHATSAPP_URL } from '../../content'
import KhanaPeLogo from '../shared/KhanaPeLogo'

const WhatsAppIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4" aria-hidden="true">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
    <path d="M12 0C5.373 0 0 5.373 0 12c0 2.124.558 4.117 1.532 5.845L0 24l6.335-1.512A11.934 11.934 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.818 9.818 0 01-5.001-1.368l-.36-.213-3.76.898.944-3.655-.234-.376A9.818 9.818 0 012.182 12C2.182 6.57 6.57 2.182 12 2.182S21.818 6.57 21.818 12 17.43 21.818 12 21.818z" />
  </svg>
)

export default function Footer() {
  const { t } = useLang()
  const c = t.footer

  const navItems = [
    { label: t.nav.features, href: '#features' },
    { label: t.nav.howItWorks, href: '#how-it-works' },
    { label: t.nav.forOwners, href: '#for-owners' },
    { label: t.nav.freePilot, href: '#pilot' },
  ]

  const handleNav = (e, href) => {
    e.preventDefault()
    const id = href.replace('#', '')
    const el = document.getElementById(id)
    if (el) el.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <footer className="bg-[#050505] border-t border-white/[0.06] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-10">
          <div>
            <div className="mb-3">
              <KhanaPeLogo variant="dark" showDomain iconClassName="w-8 h-8" textClassName="font-display text-2xl" />
            </div>
            <p className="text-white/40 text-sm leading-relaxed max-w-sm">
              {c.tagline}
            </p>
          </div>
          <div>
            <h4 className="text-white/60 text-xs uppercase tracking-widest mb-4">
              {c.product}
            </h4>
            <div className="flex flex-col gap-2">
              {navItems.map((l) => (
                <a
                  key={l.label}
                  href={l.href}
                  onClick={(e) => handleNav(e, l.href)}
                  className="text-white/40 hover:text-orange-400 text-sm transition-colors"
                >
                  {l.label}
                </a>
              ))}
            </div>
          </div>
          <div>
            <h4 className="text-white/60 text-xs uppercase tracking-widest mb-4">
              {c.contact}
            </h4>
            <p className="text-white/40 text-sm">hello@khanape.in</p>
            <p className="text-white/40 text-sm mt-1">+91 98765 43210</p>
            <div className="mt-4">
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-xs font-semibold bg-green-600/20 text-green-400 border border-green-500/30 px-3.5 py-2 rounded-xl hover:bg-green-600/30 transition-colors"
              >
                <WhatsAppIcon />
                {c.whatsapp}
              </a>
            </div>
          </div>
        </div>
        <div className="border-t border-white/5 pt-6 flex flex-col md:flex-row items-center justify-between gap-2">
          <p className="text-white/25 text-xs">{c.copyright}</p>
          <p className="text-white/25 text-xs">{c.madeWith}</p>
        </div>
      </div>
    </footer>
  )
}
