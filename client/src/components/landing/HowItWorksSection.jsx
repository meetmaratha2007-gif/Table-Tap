import React, { useRef, useEffect } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import {
  QrCode,
  UtensilsCrossed,
  ClipboardList,
  Users,
  BellRing,
  RotateCw,
  Wallet,
} from 'lucide-react'
import { useLang } from '../../context/LangContext'

const STEP_ICONS = [
  QrCode,
  UtensilsCrossed,
  ClipboardList,
  Users,
  BellRing,
  RotateCw,
  Wallet,
]

gsap.registerPlugin(ScrollTrigger)

export default function HowItWorksSection() {
  const { t } = useLang()
  const steps = t.howItWorks.steps.map((s, i) => ({ ...s, step: i + 1 }))

  const sectionRef = useRef(null)
  const stepRefs = useRef([])
  const lineProgressRef = useRef(null)

  useEffect(() => {
    stepRefs.current = stepRefs.current.slice(0, steps.length)
    const ctx = gsap.context(() => {
      const validStepEls = stepRefs.current.filter(Boolean)
      if (validStepEls.length > 0) {
        gsap.from(validStepEls, {
          opacity: 0,
          y: 40,
          scale: 0.95,
          duration: 0.55,
          ease: 'power2.out',
          stagger: 0.08,
          immediateRender: false,
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 80%',
            toggleActions: 'play none none none',
          },
        })
      }

      if (lineProgressRef.current) {
        gsap.fromTo(
          lineProgressRef.current,
          { scaleX: 0 },
          {
            scaleX: 1,
            transformOrigin: 'left center',
            ease: 'none',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 65%',
              end: 'bottom 65%',
              scrub: 1,
            },
          }
        )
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
      id="how-it-works"
      ref={sectionRef}
      className="relative py-24 px-4 sm:px-6 lg:px-8 bg-[#0d0d0d] overflow-hidden"
      style={{ scrollMarginTop: '64px' }}
    >
      {/* Background glow */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute bottom-0 right-1/4 w-[600px] h-[400px] bg-orange-600/5 blur-[100px] rounded-full" />
      </div>

      <div className="relative max-w-7xl mx-auto">
        {/* Section header */}
        <div className="text-center mb-20">
          <span className="inline-block text-orange-400 text-sm font-semibold tracking-widest uppercase mb-3">
            {t.howItWorks.tag}
          </span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-4">
            {t.howItWorks.heading}
          </h2>
          <p className="text-white/60 text-lg max-w-xl mx-auto">
            {t.howItWorks.sub}
          </p>
        </div>

        {/* Desktop: horizontal timeline */}
        <div className="hidden lg:block">
          {/* Connector track */}
          <div className="relative mx-8 mb-8">
            <div className="absolute top-[28px] left-0 right-0 h-[2px] bg-white/10 rounded-full" />
            <div
              ref={lineProgressRef}
              className="absolute top-[28px] left-0 right-0 h-[2px] bg-gradient-to-r from-orange-500 to-orange-300 rounded-full"
              style={{ transformOrigin: 'left center' }}
            />
          </div>

          <div className="flex items-start justify-between gap-2" style={{ perspective: '1000px' }}>
            {steps.map((s, i) => {
              const Icon = STEP_ICONS[i % STEP_ICONS.length]
              return (
                <div
                  key={i}
                  ref={el => (stepRefs.current[i] = el)}
                  className="flex-1 flex flex-col items-center text-center group cursor-default"
                >
                  {/* Circle node with 3D Y-axis flip on hover */}
                  <div className="relative z-10 w-14 h-14 rounded-full bg-[#1a1a1a] border-2 border-orange-500/40 group-hover:border-orange-400 flex items-center justify-center text-orange-400 mb-4 shadow-lg shadow-orange-900/20 transition-all duration-700 group-hover:[transform:rotateY(360deg)_scale(1.12)] group-hover:shadow-orange-500/35">
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="text-orange-400 text-xs font-bold tracking-widest uppercase mb-1">
                    {t.howItWorks.tag === 'How It Works' ? `Step ${s.step}` : `चरण ${s.step}`}
                  </span>
                  <p className="text-white/80 group-hover:text-white text-sm leading-snug font-medium max-w-[120px] transition-colors">
                    {s.label}
                  </p>
                </div>
              )
            })}
          </div>
        </div>

        {/* Mobile: vertical timeline */}
        <div className="lg:hidden relative pl-8">
          <div className="absolute left-[22px] top-0 bottom-0 w-[2px] bg-white/10 rounded-full" />
          <div
            className="absolute left-[22px] top-0 w-[2px] bg-gradient-to-b from-orange-500 to-orange-300/0 rounded-full"
            style={{ height: '100%' }}
          />

          <div className="flex flex-col gap-8">
            {steps.map((s, i) => {
              const Icon = STEP_ICONS[i % STEP_ICONS.length]
              return (
                <div
                  key={i}
                  ref={el => (stepRefs.current[i] = el)}
                  className="relative flex items-start gap-5"
                >
                  <div className="absolute -left-8 z-10 w-11 h-11 rounded-full bg-[#1a1a1a] border-2 border-orange-500/40 flex items-center justify-center text-orange-400 shadow-md shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="bg-white/4 backdrop-blur border border-white/5 rounded-xl px-5 py-4 flex-1">
                    <span className="text-orange-400 text-xs font-bold tracking-widest uppercase">
                      {t.howItWorks.tag === 'How It Works' ? `Step ${s.step}` : `चरण ${s.step}`}
                    </span>
                    <p className="text-white/85 text-sm font-medium mt-1 leading-snug">
                      {s.label}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Kitchen screen note */}
        <p className="mt-10 text-center text-white/35 text-sm italic">
          {t.howItWorks.kitchenNote}
        </p>
      </div>
    </section>
  )
}
