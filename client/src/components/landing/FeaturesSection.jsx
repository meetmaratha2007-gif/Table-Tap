import React, { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import {
  Bot,
  QrCode,
  Flame,
  RefreshCw,
  LayoutGrid,
  Radio,
  Gamepad2,
  CreditCard,
} from 'lucide-react'
import { useLang } from '../../context/LangContext'

const FEATURE_ICONS = [
  Bot,
  QrCode,
  Flame,
  RefreshCw,
  LayoutGrid,
  Radio,
  Gamepad2,
  CreditCard,
]

gsap.registerPlugin(ScrollTrigger)

export default function FeaturesSection() {
  const { t } = useLang()
  const c = t.features
  const sectionRef = useRef(null)

  useEffect(() => {
    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray('.feature-card')
      if (cards.length > 0) {
        gsap.from(cards, {
          opacity: 0,
          y: 40,
          scale: 0.96,
          duration: 0.6,
          ease: 'power2.out',
          stagger: 0.07,
          immediateRender: false,
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 80%',
            toggleActions: 'play none none none',
          },
        })
      }
    }, sectionRef)

    const timer = setTimeout(() => {
      ScrollTrigger.refresh()
    }, 100)

    return () => {
      clearTimeout(timer)
      ctx.revert()
    }
  }, [t])

  return (
    <section
      id="features"
      ref={sectionRef}
      className="relative py-24 px-4 sm:px-6 lg:px-8 bg-[#0d0d0d] overflow-hidden"
      style={{ scrollMarginTop: '64px' }}
    >
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-orange-500/5 blur-[120px] rounded-full" />
      </div>

      <div className="relative max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <span className="inline-block text-orange-400 text-sm font-semibold tracking-widest uppercase mb-3">
            {c.tag}
          </span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-4">
            {c.heading}
          </h2>
          <p className="text-white/60 text-lg max-w-2xl mx-auto">{c.sub}</p>
        </div>

        {/* Feature cards: fully visible by default, animated via GSAP progressive enhancement */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 lg:gap-6">
          {c.items.map((feature, i) => {
            const Icon = FEATURE_ICONS[i % FEATURE_ICONS.length]
            return (
              <div
                key={i}
                className="feature-card bg-glass rounded-2xl p-5 lg:p-6 flex flex-col gap-3 border border-white/5 hover:border-orange-500/30 transition-colors duration-300 group cursor-default"
              >
                <div className="w-11 h-11 rounded-xl bg-orange-500/15 border border-orange-500/25 flex items-center justify-center text-orange-400" aria-hidden="true">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-display font-bold text-white text-base lg:text-lg leading-tight group-hover:text-orange-300 transition-colors duration-200">
                  {feature.title}
                </h3>
                <p className="text-white/55 text-sm leading-relaxed">{feature.description}</p>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
