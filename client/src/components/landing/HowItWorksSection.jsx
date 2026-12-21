import React, { useRef, useState, useEffect } from 'react'
import { motion, useScroll, useTransform, useSpring } from 'framer-motion'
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

export default function HowItWorksSection() {
  const { lang, t } = useLang()
  const steps = t.howItWorks.steps.map((s, i) => ({ ...s, step: i + 1 }))
  const sectionRef = useRef(null)
  const [activeStepIdx, setActiveStepIdx] = useState(0)

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 75%', 'end 45%'],
  })
  const p = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.35 })

  const lineScale = useTransform(p, [0, 1], [0, 1])
  const bgScale = useTransform(p, [0, 1], [1.02, 1.14])
  const titleY = useTransform(p, [0, 0.3], [28, 0])

  useEffect(() => {
    return scrollYProgress.on('change', (v) => {
      const idx = Math.min(steps.length - 1, Math.max(0, Math.floor(v * steps.length)))
      setActiveStepIdx(idx)
    })
  }, [scrollYProgress, steps.length])

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      className="relative py-24 sm:py-28 px-4 sm:px-6 lg:px-8 bg-[#070707] overflow-hidden border-t border-white/[0.04]"
      style={{ scrollMarginTop: '72px', perspective: '1400px' }}
    >
      {/* Parallax Cafe Atmosphere Backdrop */}
      <motion.div
        style={{ scale: bgScale }}
        className="pointer-events-none absolute inset-0"
        aria-hidden="true"
      >
        <img
          src="/landing/cafe-banner.webp"
          alt=""
          className="w-full h-full object-cover opacity-12 blur-[1px]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#070707] via-[#070707]/80 to-[#070707]" />
      </motion.div>

      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute bottom-0 right-1/4 w-[620px] h-[420px] bg-amber-500/8 blur-[130px] rounded-full" />
      </div>

      <div className="relative max-w-7xl mx-auto">
        <motion.div style={{ y: titleY }} className="text-center mb-16 sm:mb-20">
          <span className="inline-block text-amber-400 text-xs font-bold tracking-[0.2em] uppercase mb-3">
            {t.howItWorks.tag}
          </span>
          <h2 className="font-display text-3xl sm:text-5xl font-black text-white tracking-tight mb-4">
            {t.howItWorks.heading}
          </h2>
          <p className="text-white/60 text-base sm:text-lg max-w-xl mx-auto">
            {t.howItWorks.sub}
          </p>
        </motion.div>

        {/* Desktop: Scroll-Scrubbed 3D Horizontal Energy Rail */}
        <div className="hidden lg:block relative">
          <div className="relative mx-10 mb-8">
            <div className="absolute top-[28px] left-0 right-0 h-[2px] bg-white/10 rounded-full" />
            <motion.div
              style={{ scaleX: lineScale, transformOrigin: 'left center' }}
              className="absolute top-[28px] left-0 right-0 h-[2px] bg-gradient-to-r from-orange-500 via-amber-300 to-emerald-400 rounded-full shadow-[0_0_16px_rgba(245,158,11,0.75)]"
            />
          </div>

          <div
            style={{ perspective: '1200px' }}
            className="grid grid-cols-7 gap-3 items-stretch"
          >
            {steps.map((s, i) => {
              const Icon = STEP_ICONS[i % STEP_ICONS.length]
              const reached = i <= activeStepIdx

              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 36, rotateY: -18 }}
                  whileInView={{ opacity: 1, y: 0, rotateY: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: 0.55,
                    delay: i * 0.06,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  style={{ transformStyle: 'preserve-3d' }}
                  className="flex flex-col items-center text-center group"
                >
                  <div
                    className={`relative z-10 w-14 h-14 rounded-full flex items-center justify-center mb-5 transition-all duration-500 group-hover:[transform:rotateY(360deg)_scale(1.12)] border-2 ${
                      reached
                        ? 'bg-[#1a120a] border-amber-400 text-amber-300 shadow-[0_0_28px_rgba(245,158,11,0.45)] scale-105'
                        : 'bg-[#111111] border-white/15 text-white/45'
                    }`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>

                  <div
                    className={`w-full flex-1 rounded-2xl p-3.5 border transition-all duration-500 ${
                      reached
                        ? 'bg-gradient-to-b from-white/[0.06] to-white/[0.02] border-amber-400/35 shadow-[0_14px_30px_rgba(0,0,0,0.5)]'
                        : 'bg-white/[0.02] border-white/[0.06]'
                    }`}
                  >
                    <span className="text-amber-400 text-[10px] font-bold tracking-[0.18em] uppercase block mb-1.5">
                      {lang === 'hi' ? `चरण ${s.step}` : `Step 0${s.step}`}
                    </span>
                    <p
                      className={`text-xs leading-snug font-medium transition-colors ${
                        reached ? 'text-white/90' : 'text-white/50'
                      }`}
                    >
                      {s.label}
                    </p>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>

        {/* Mobile: Vertical Scroll-Scrubbed 3D Timeline */}
        <div className="lg:hidden relative pl-10">
          <div className="absolute left-[22px] top-0 bottom-0 w-[2px] bg-white/10 rounded-full" />
          <motion.div
            style={{ scaleY: lineScale, transformOrigin: 'top center' }}
            className="absolute left-[22px] top-0 bottom-0 w-[2px] bg-gradient-to-b from-orange-500 via-amber-300 to-emerald-400 rounded-full"
          />

          <div className="flex flex-col gap-5">
            {steps.map((s, i) => {
              const Icon = STEP_ICONS[i % STEP_ICONS.length]
              const reached = i <= activeStepIdx
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: 24, rotateY: 12 }}
                  whileInView={{ opacity: 1, x: 0, rotateY: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: i * 0.04 }}
                  className="relative flex items-start gap-4"
                >
                  <div
                    className={`absolute -left-10 z-10 w-11 h-11 rounded-full flex items-center justify-center border-2 transition-colors ${
                      reached
                        ? 'bg-[#1a120a] border-amber-400 text-amber-300 shadow-[0_0_20px_rgba(245,158,11,0.4)]'
                        : 'bg-[#111111] border-white/15 text-white/45'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div
                    className={`rounded-2xl px-4 py-3.5 flex-1 border transition-colors ${
                      reached
                        ? 'bg-white/[0.05] border-amber-400/30'
                        : 'bg-white/[0.02] border-white/[0.07]'
                    }`}
                  >
                    <span className="text-amber-400 text-[10px] font-bold tracking-widest uppercase">
                      {lang === 'hi' ? `चरण ${s.step}` : `Step 0${s.step}`}
                    </span>
                    <p className="text-white/85 text-sm font-medium mt-0.5 leading-snug">
                      {s.label}
                    </p>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>

        <p className="mt-10 text-center text-white/40 text-sm italic">
          {t.howItWorks.kitchenNote}
        </p>
      </div>
    </section>
  )
}
