import React, { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence, useScroll, useTransform, useSpring } from 'framer-motion'
import {
  ChefHat,
  Sparkles,
  Plus,
  Minus,
  ShoppingBag,
  ArrowRight,
  Hand,
  UtensilsCrossed,
} from 'lucide-react'
import { useLang } from '../../../context/LangContext'
import { CHEF_PRODUCTS } from './chefConfig'
import ChefShowcaseCanvas from './ChefShowcaseCanvas'

export default function ChefProductShowcaseSection() {
  const { lang } = useLang()
  const isHi = lang === 'hi'
  const sectionRef = useRef(null)

  const [activeId, setActiveId] = useState(CHEF_PRODUCTS[0].id)
  const [poseOverride, setPoseOverride] = useState(null)
  const [revealPulse, setRevealPulse] = useState(false)
  const [isCelebrating, setIsCelebrating] = useState(false)
  const [demoCart, setDemoCart] = useState({})
  const pulseTimerRef = useRef(null)
  const poseTimerRef = useRef(null)

  const activeProduct =
    CHEF_PRODUCTS.find((p) => p.id === activeId) || CHEF_PRODUCTS[0]
  const currentPose = poseOverride || activeProduct.pose || 'presentLeft'

  const triggerReveal = () => {
    setRevealPulse(true)
    if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current)
    pulseTimerRef.current = setTimeout(() => setRevealPulse(false), 900)
  }

  const triggerPose = (pose, durationMs = 2600) => {
    setPoseOverride(pose)
    if (poseTimerRef.current) clearTimeout(poseTimerRef.current)
    poseTimerRef.current = setTimeout(() => setPoseOverride(null), durationMs)
  }

  useEffect(() => {
    return () => {
      if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current)
      if (poseTimerRef.current) clearTimeout(poseTimerRef.current)
    }
  }, [])

  const handleSelectProduct = (prod) => {
    setActiveId(prod.id)
    setPoseOverride(null)
    triggerReveal()
  }

  const handleUpdateDemoQty = (prod, delta) => {
    setDemoCart((prev) => {
      const next = Math.max(0, (prev[prod.id] || 0) + delta)
      const copy = { ...prev }
      if (next === 0) delete copy[prod.id]
      else copy[prod.id] = next
      return copy
    })
    if (delta > 0) {
      setActiveId(prod.id)
      setIsCelebrating(true)
      triggerPose('celebrate', 1600)
      triggerReveal()
      setTimeout(() => setIsCelebrating(false), 1200)
    }
  }

  const totalItems = Object.values(demoCart).reduce((s, q) => s + q, 0)
  const totalAmount = CHEF_PRODUCTS.reduce(
    (s, p) => s + (demoCart[p.id] || 0) * p.price,
    0
  )

  // Scroll-linked subtle 3D stage depth matching Apple-style site flow
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  })
  const sp = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.35 })
  const stageY = useTransform(sp, [0, 0.5, 1], [48, 0, -28])
  const stageRotY = useTransform(sp, [0, 0.45, 1], [10, 0, -8])
  const bgScale = useTransform(sp, [0, 1], [1.0, 1.14])

  return (
    <section
      id="chef-menu"
      ref={sectionRef}
      className="relative py-24 sm:py-28 px-4 sm:px-6 lg:px-8 bg-[#070707] overflow-hidden border-t border-white/[0.04]"
      style={{ scrollMarginTop: '72px', perspective: '1400px' }}
    >
      {/* Subtle Ambient Studio Glow */}
      <motion.div
        style={{ scale: bgScale }}
        className="pointer-events-none absolute inset-0"
        aria-hidden="true"
      >
        <div className="absolute top-1/3 right-1/4 w-[520px] h-[520px] bg-amber-500/10 blur-[150px] rounded-full" />
        <div className="absolute bottom-1/4 left-1/4 w-[480px] h-[480px] bg-orange-500/8 blur-[140px] rounded-full" />
      </motion.div>

      <div className="relative max-w-7xl mx-auto space-y-12">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 26, rotateX: 14 }}
          whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="text-center max-w-3xl mx-auto space-y-3"
        >
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/12 border border-amber-400/30 text-amber-300 text-xs font-bold tracking-[0.18em] uppercase">
            <ChefHat className="w-3.5 h-3.5" />
            <span>
              {isHi ? 'इंटरैक्टिव प्रोडक्ट शोकेस • 3D शेफ' : 'INTERACTIVE CAFE MENU • 3D CHEF'}
            </span>
          </span>

          <h2 className="font-display text-3xl sm:text-5xl font-black text-white leading-[1.1] tracking-tight">
            {isHi ? (
              <>
                मेन्यू चुनें,{' '}
                <span className="bg-gradient-to-r from-amber-200 via-orange-400 to-amber-500 bg-clip-text text-transparent">
                  हमारा 3D शेफ दिखाएगा।
                </span>
              </>
            ) : (
              <>
                Tap any dish.{' '}
                <span className="bg-gradient-to-r from-amber-200 via-orange-400 to-amber-500 bg-clip-text text-transparent">
                  Our Chef presents it.
                </span>
              </>
            )}
          </h2>

          <p className="text-white/60 text-sm sm:text-base max-w-2xl mx-auto">
            {isHi
              ? 'कस्टमर के लिए असली एक्सपीरियंस: किसी भी डिश पर क्लिक या ऐड करें और देखें 3D शेफ कैसे तुरंत क्लोश ट्रे खोलकर प्रेज़ेंट करता है।'
              : 'Explore the dishes guests love. Hover, select, or add items to the demo order — our 3D Chef reacts live as you browse.'}
          </p>
        </motion.div>

        {/* Main Balanced Layout: Products (Hero Interaction, 7 cols) + 3D Chef Companion (5 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* ── LEFT (7 Cols): PRIMARY INTERACTIVE PRODUCT SHOWCASE ── */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            {/* Active Product Spotlight Card */}
            <div className="relative rounded-3xl overflow-hidden border border-amber-400/25 bg-[#120e0a] shadow-[0_24px_70px_rgba(0,0,0,0.7)]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeProduct.id}
                  initial={{ opacity: 0, y: 12, scale: 0.99 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.99 }}
                  transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                  className="grid grid-cols-1 sm:grid-cols-12"
                >
                  {/* Large Product Photograph */}
                  <div className="sm:col-span-5 relative h-52 sm:h-auto min-h-[210px] overflow-hidden bg-black">
                    <img
                      src={activeProduct.img}
                      alt={activeProduct.name}
                      className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/15 sm:bg-gradient-to-r sm:from-transparent sm:to-[#120e0a]/60" />
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md border border-white/15 text-[10px] font-bold text-emerald-300 uppercase tracking-wider">
                      <span className="w-2 h-2 rounded-full bg-emerald-400" />
                      <span>{isHi ? activeProduct.categoryHi : activeProduct.category}</span>
                    </span>
                  </div>

                  {/* Product Details & Interactive Demo Add CTA */}
                  <div className="sm:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4">
                    <div className="space-y-3">
                      <div className="flex items-baseline justify-between gap-3">
                        <h3 className="font-display text-xl sm:text-2xl font-black text-white leading-tight">
                          {isHi ? activeProduct.nameHi : activeProduct.name}
                        </h3>
                        <span className="font-display text-2xl font-black text-amber-300 tabular-nums shrink-0">
                          ₹{activeProduct.price}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {(isHi ? activeProduct.tagsHi : activeProduct.tags).map((tag) => (
                          <span
                            key={tag}
                            className="px-2.5 py-1 rounded-lg bg-white/[0.05] border border-white/10 text-[11px] font-semibold text-white/80"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>

                      <p className="text-xs sm:text-[13px] text-white/65 leading-relaxed">
                        <span className="text-amber-300 font-semibold">
                          {isHi ? 'शेफ का नोट: ' : 'Chef note: '}
                        </span>
                        {isHi ? activeProduct.chefLineHi : activeProduct.chefLine}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/10">
                      {(demoCart[activeProduct.id] || 0) > 0 ? (
                        <div className="inline-flex items-center gap-3 px-2 py-1.5 rounded-xl bg-orange-500/20 border border-orange-400/40 text-white">
                          <button
                            type="button"
                            onClick={() => handleUpdateDemoQty(activeProduct, -1)}
                            className="w-7 h-7 rounded-lg bg-black/40 hover:bg-black/60 flex items-center justify-center cursor-pointer"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="font-display font-black text-sm tabular-nums min-w-[20px] text-center">
                            {demoCart[activeProduct.id]}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleUpdateDemoQty(activeProduct, 1)}
                            className="w-7 h-7 rounded-lg bg-orange-500 hover:bg-orange-400 flex items-center justify-center cursor-pointer"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleUpdateDemoQty(activeProduct, 1)}
                          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-lg shadow-orange-500/25 transition cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>{isHi ? 'डेमो ऑर्डर में जोड़ें' : 'Add to Demo Order'}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={triggerReveal}
                        className="text-xs font-semibold text-amber-300 hover:text-amber-200 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{isHi ? 'ट्रे खोलकर दिखाएं' : 'Chef Reveal'}</span>
                      </button>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* 6-Product Interactive Selector Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              {CHEF_PRODUCTS.map((prod) => {
                const isActive = prod.id === activeProduct.id
                const qty = demoCart[prod.id] || 0
                return (
                  <button
                    key={prod.id}
                    type="button"
                    onMouseEnter={() => handleSelectProduct(prod)}
                    onClick={() => handleSelectProduct(prod)}
                    className={`group text-left rounded-2xl p-2 border transition-all cursor-pointer relative overflow-hidden ${
                      isActive
                        ? 'bg-gradient-to-b from-amber-500/18 to-[#161009] border-amber-400/60 shadow-[0_14px_34px_rgba(249,115,22,0.18)] -translate-y-0.5'
                        : 'bg-white/[0.03] border-white/10 hover:border-amber-400/35 hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="relative h-24 rounded-xl overflow-hidden bg-black">
                      <img
                        src={prod.img}
                        alt={prod.name}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      {qty > 0 && (
                        <span className="absolute top-1.5 right-1.5 min-w-[22px] h-[22px] px-1.5 rounded-full bg-orange-500 text-white text-[11px] font-black flex items-center justify-center shadow-md tabular-nums">
                          {qty}
                        </span>
                      )}
                    </div>
                    <div className="pt-2 px-1 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-white font-semibold text-xs truncate">
                          {isHi ? prod.nameHi : prod.name}
                        </p>
                        <p className="text-white/45 text-[10px] truncate">
                          {isHi ? prod.categoryHi : prod.category}
                        </p>
                      </div>
                      <span className="text-amber-300 font-display font-bold text-xs tabular-nums shrink-0">
                        ₹{prod.price}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Compact Live Demo Order Bar */}
            <div className="rounded-2xl px-4 py-3 bg-white/[0.04] border border-white/10 flex flex-wrap items-center justify-between gap-3 mt-auto">
              <div className="flex items-center gap-2.5 text-xs">
                <div className="w-8 h-8 rounded-lg bg-orange-500/20 border border-orange-400/30 flex items-center justify-center text-orange-300">
                  <ShoppingBag className="w-4 h-4" />
                </div>
                {totalItems > 0 ? (
                  <p className="text-white/90 font-medium">
                    <strong className="text-amber-300 tabular-nums">{totalItems}</strong>{' '}
                    {isHi ? 'डेमो आइटम चुने गए • कुल' : 'demo item(s) • Total'}{' '}
                    <strong className="text-white tabular-nums">₹{totalAmount}</strong>
                  </p>
                ) : (
                  <p className="text-white/55">
                    {isHi
                      ? 'किसी भी डिश को ऐड करके लाइव ऑर्डर अनुभव आज़माएं।'
                      : 'Add any dishes to test the live TableTap ordering feel.'}
                  </p>
                )}
              </div>

              <a
                href="#pilot"
                onClick={(e) => {
                  e.preventDefault()
                  document.getElementById('pilot')?.scrollIntoView({ behavior: 'smooth' })
                }}
                className="text-xs font-bold text-orange-400 hover:text-amber-300 inline-flex items-center gap-1 transition shrink-0"
              >
                <span>{isHi ? 'ऐसा मेन्यू अपने कैफ़े के लिए लें' : 'Get This Menu for Your Cafe'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* ── RIGHT (5 Cols): SCULPTED 3D CHEF COMPANION STAGE ── */}
          <motion.div
            style={{
              y: stageY,
              rotateY: stageRotY,
              transformStyle: 'preserve-3d',
            }}
            className="lg:col-span-5 flex flex-col rounded-3xl overflow-hidden border border-amber-400/25 bg-gradient-to-b from-[#17120c] via-[#0e0b08] to-[#080705] shadow-[0_30px_90px_rgba(0,0,0,0.8)] relative"
          >
            {/* Top Subtle Live Companion Pill */}
            <div className="px-5 pt-4 flex items-center justify-between gap-2 relative z-10">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-white/85">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>{isHi ? 'शेफ लाइव • घुमाने के लिए ड्रैग करें' : '3D Chef • Drag to rotate'}</span>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-amber-300/85">
                Interactive
              </span>
            </div>

            {/* 3D WebGL Canvas Stage */}
            <div className="relative flex-1 min-h-[380px] sm:min-h-[430px] w-full">
              <ChefShowcaseCanvas
                poseName={currentPose}
                accentColor={activeProduct.accent}
                revealPulse={revealPulse}
                isCelebrating={isCelebrating}
                onChefClick={() => {
                  triggerPose('wave', 2200)
                  triggerReveal()
                }}
              />
            </div>

            {/* Bottom Chef Commentary & Quick Gesture Buttons */}
            <div className="px-5 pb-5 pt-2 space-y-3 relative z-10">
              <div className="rounded-2xl bg-black/55 backdrop-blur-md border border-white/10 px-3.5 py-2.5 text-xs text-white/80 leading-snug">
                <span className="font-bold text-amber-300">
                  {isHi ? `शेफ (${activeProduct.nameHi}): ` : `Presenting ${activeProduct.name}: `}
                </span>
                {isHi ? activeProduct.chefLineHi : activeProduct.chefLine}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => triggerPose('wave', 2400)}
                  className="flex-1 py-2 px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-white/85 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <Hand className="w-3.5 h-3.5 text-amber-300" />
                  <span>{isHi ? 'नमस्ते' : 'Wave'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerPose('serveTray', 2400)
                    triggerReveal()
                  }}
                  className="flex-1 py-2 px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-white/85 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <UtensilsCrossed className="w-3.5 h-3.5 text-orange-400" />
                  <span>{isHi ? 'डिश दिखाएं' : 'Reveal Dish'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerPose('celebrate', 2200)
                    triggerReveal()
                  }}
                  className="flex-1 py-2 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>{isHi ? 'स्पेशल' : 'Special'}</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
