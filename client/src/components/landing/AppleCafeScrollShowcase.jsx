import React, { useRef, useState, useEffect } from 'react'
import { motion, useScroll, useTransform, useSpring } from 'framer-motion'
import {
  QrCode,
  ChefHat,
  FileSpreadsheet,
  BellRing,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  ChevronDown,
} from 'lucide-react'
import { useLang } from '../../context/LangContext'

const CHAPTERS = {
  en: ['Online Cafe', '3D Menu', 'Live Kitchen', 'Growth & ROI'],
  hi: ['ऑनलाइन कैफ़े', '3D मेन्यू', 'लाइव किचन', 'कमाई और ROI'],
}

// 6 real cafe & dish photo cards that explode radially in 3D during Chapter 2
const EXPLODING_DISHES = [
  {
    img: '/landing/veggie-burger.webp',
    name: 'Veggie Burger',
    price: '₹69',
    tag: 'Medium Spice',
    tx: -340,
    ty: -165,
    rotZ: -7,
    rotY: 18,
  },
  {
    img: '/landing/classic-cold-coffee.webp',
    name: 'Cold Coffee',
    price: '₹79',
    tag: '+ Chocolate',
    tx: 340,
    ty: -155,
    rotZ: 7,
    rotY: -18,
  },
  {
    img: '/landing/paneer-butter-masala.webp',
    name: 'Paneer Masala',
    price: '₹249',
    tag: 'Full Plate',
    tx: -395,
    ty: 20,
    rotZ: -4,
    rotY: 14,
  },
  {
    img: '/landing/iced-caramel-macchiato.webp',
    name: 'Iced Macchiato',
    price: '₹129',
    tag: 'Bestseller',
    tx: 395,
    ty: 25,
    rotZ: 4,
    rotY: -14,
  },
  {
    img: '/landing/chocolate-brownie.webp',
    name: 'Hot Brownie',
    price: '₹149',
    tag: 'Combo Deal',
    tx: -305,
    ty: 175,
    rotZ: 5,
    rotY: 16,
  },
  {
    img: '/landing/kulhad-masala-chai.webp',
    name: 'Masala Chai',
    price: '₹49',
    tag: '1-Tap Reorder',
    tx: 305,
    ty: 175,
    rotZ: -5,
    rotY: -16,
  },
]

export default function AppleCafeScrollShowcase() {
  const { lang } = useLang()
  const isHi = lang === 'hi'
  const sectionRef = useRef(null)
  const [tableCount, setTableCount] = useState(12)
  const [activeChapter, setActiveChapter] = useState(0)
  const [spreadScale, setSpreadScale] = useState(1)

  // Responsive horizontal/vertical spread for exploding 3D dish cards
  useEffect(() => {
    const updateSpread = () => {
      const w = window.innerWidth
      if (w < 640) setSpreadScale(0.36)
      else if (w < 1024) setSpreadScale(0.62)
      else if (w < 1280) setSpreadScale(0.84)
      else setSpreadScale(1)
    }
    updateSpread()
    window.addEventListener('resize', updateSpread, { passive: true })
    return () => window.removeEventListener('resize', updateSpread)
  }, [])

  // Silky scroll-linked master timeline (0 -> 1 over 380vh sticky track)
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end end'],
  })

  const p = useSpring(scrollYProgress, {
    stiffness: 95,
    damping: 26,
    mass: 0.35,
  })

  // Track active chapter pill for bottom dock
  useEffect(() => {
    return scrollYProgress.on('change', (v) => {
      if (v < 0.26) setActiveChapter(0)
      else if (v < 0.54) setActiveChapter(1)
      else if (v < 0.78) setActiveChapter(2)
      else setActiveChapter(3)
    })
  }, [scrollYProgress])

  const jumpToChapter = (idx) => {
    const el = sectionRef.current
    if (!el) return
    const targets = [0.04, 0.38, 0.65, 0.94]
    const scrollable = el.offsetHeight - window.innerHeight
    const top = el.offsetTop + scrollable * targets[idx]
    window.scrollTo({ top, behavior: 'smooth' })
  }

  // ── Chapter 1: Hero Studio Cafe Table Zoom (0.00 -> 0.28) ──
  const ch1Opacity = useTransform(p, [0, 0.18, 0.29], [1, 1, 0])
  const ch1Scale = useTransform(p, [0, 0.29], [1.14, 1.0])
  const ch1RotateX = useTransform(p, [0, 0.29], [8, 0])
  const ch1TextY = useTransform(p, [0, 0.22, 0.29], [16, 0, -48])
  const ch1BadgeY = useTransform(p, [0, 0.26], [30, -35])

  // ── Chapter 2: Exploding 3D Menu Gallery (0.20 -> 0.57) ──
  const ch2Opacity = useTransform(p, [0.20, 0.29, 0.48, 0.57], [0, 1, 1, 0])
  const ch2BgScale = useTransform(p, [0.20, 0.57], [1.18, 1.0])
  const ch2CenterScale = useTransform(p, [0.22, 0.36, 0.49, 0.57], [0.76, 1.0, 1.0, 0.85])
  const ch2CenterRotateY = useTransform(p, [0.22, 0.38, 0.54], [-18, 0, 14])
  const ch2CenterRotateX = useTransform(p, [0.22, 0.38, 0.54], [12, 0, -6])
  const ch2TitleY = useTransform(p, [0.21, 0.31, 0.50, 0.57], [36, 0, 0, -30])
  // Radial explosion factor (0 = stacked behind center, 1 = fanned out in 3D)
  const explodeProgress = useTransform(p, [0.27, 0.42, 0.50, 0.57], [0, 1, 1, 0.35])
  const dishOpacity = useTransform(p, [0.26, 0.34, 0.49, 0.56], [0, 1, 1, 0])

  // ── Chapter 3: 3D Stacked Kitchen / Waiter / Sheet Layers (0.49 -> 0.80) ──
  const ch3Opacity = useTransform(p, [0.49, 0.58, 0.72, 0.80], [0, 1, 1, 0])
  const ch3TitleY = useTransform(p, [0.50, 0.59, 0.73], [32, 0, -24])
  const layer1X = useTransform(p, [0.52, 0.65], [-90, 0])
  const layer1RotY = useTransform(p, [0.52, 0.65], [20, 4])
  const layer2Y = useTransform(p, [0.54, 0.67], [52, 0])
  const layer2Scale = useTransform(p, [0.54, 0.67], [0.9, 1.0])
  const layer3X = useTransform(p, [0.52, 0.65], [90, 0])
  const layer3RotY = useTransform(p, [0.52, 0.65], [-20, -4])
  const railScaleX = useTransform(p, [0.57, 0.70], [0, 1])

  // ── Chapter 4: Balanced Revenue Finale & Impact Estimator (0.72 -> 1.00) ──
  const ch4Opacity = useTransform(p, [0.72, 0.83, 1], [0, 1, 1])
  const ch4Y = useTransform(p, [0.72, 0.84], [48, 0])
  const ch4Scale = useTransform(p, [0.72, 0.84], [0.92, 1])
  const ch4RotateX = useTransform(p, [0.72, 0.85], [10, 0])

  // Enable pointer events only on the currently active chapter so slider & CTA click cleanly
  const ch4PointerEvents = activeChapter === 3 ? 'auto' : 'none'

  const estExtraRevenue = (tableCount * 1800).toLocaleString('en-IN')
  const estHoursSaved = Math.round(tableCount * 4.2)
  const chapters = CHAPTERS[isHi ? 'hi' : 'en']

  return (
    <section
      id="problem"
      ref={sectionRef}
      aria-label="TableTap 3D Interactive Cafe Showcase"
      className="relative bg-[#070707] w-full"
      style={{ height: '380vh', scrollMarginTop: '64px' }}
    >
      {/* ── Pinned Full-Viewport Apple-Style 3D Stage ── */}
      <div
        style={{ perspective: '1400px' }}
        className="sticky top-0 h-screen h-[100dvh] w-full overflow-hidden flex flex-col justify-between"
      >
        {/* Subtle Persistent Vignette + Warm Studio Atmosphere */}
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(249,115,22,0.08)_0%,rgba(7,7,7,0.4)_52%,#070707_100%)] z-0"
          aria-hidden="true"
        />

        {/* ════════════════════════════════════════════════════════════════════
            CHAPTER 1: STUDIO CAFE HERO ZOOM ("Your Online Cafe, Reimagined")
           ════════════════════════════════════════════════════════════════════ */}
        <motion.div
          style={{ opacity: ch1Opacity }}
          className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-4 sm:px-8"
        >
          {/* Full-Bleed Studio Cafe Photograph with 3D Zoom */}
          <motion.div
            style={{ scale: ch1Scale, rotateX: ch1RotateX, transformStyle: 'preserve-3d' }}
            className="absolute inset-0 overflow-hidden"
          >
            <img
              src="/landing/studio-cafe-hero.webp"
              alt="TableTap smart walnut cafe table with iced coffee and QR stand"
              className="w-full h-full object-cover object-center opacity-70"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#070707] via-[#070707]/45 to-[#070707]/65" />
          </motion.div>

          {/* Centered Keynote Typography */}
          <motion.div
            style={{ y: ch1TextY }}
            className="relative z-10 max-w-4xl mx-auto text-center space-y-5 pt-8"
          >
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-black/55 backdrop-blur-md border border-amber-400/35 text-amber-300 text-xs font-bold tracking-[0.2em] uppercase">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isHi ? 'आपका डिजिटल कैफ़े अनुभव' : 'TABLETAP · ONLINE CAFE OS'}</span>
            </span>

            <h2 className="font-display text-4xl sm:text-6xl lg:text-7xl font-black text-white leading-[1.03] tracking-tight drop-shadow-[0_10px_40px_rgba(0,0,0,0.85)]">
              {isHi ? (
                <>
                  आपका कैफ़े,{' '}
                  <span className="bg-gradient-to-r from-amber-200 via-orange-400 to-amber-500 bg-clip-text text-transparent">
                    3D में लाइव।
                  </span>
                </>
              ) : (
                <>
                  Your cafe,{' '}
                  <span className="bg-gradient-to-r from-amber-200 via-orange-400 to-amber-500 bg-clip-text text-transparent">
                    reimagined.
                  </span>
                </>
              )}
            </h2>

            <p className="text-white/75 text-base sm:text-xl max-w-2xl mx-auto leading-relaxed font-medium">
              {isHi
                ? 'नीचे स्क्रॉल करें और देखें — टेबल QR स्कैन से लेकर किचन अलर्ट और ऑटो गूगल शीट बिलिंग तक हर लेयर।'
                : 'Scroll to explore every layer — from table QR scan and sizzling dishes to instant kitchen alerts and auto billing.'}
            </p>

            {/* Floating QR Active Chip */}
            <motion.div
              style={{ y: ch1BadgeY }}
              className="pt-4 inline-flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-black/65 backdrop-blur-xl border border-white/15 shadow-2xl"
            >
              <div className="w-9 h-9 rounded-xl bg-orange-500/20 border border-orange-400/40 flex items-center justify-center text-orange-400">
                <QrCode className="w-5 h-5" />
              </div>
              <div className="text-left">
                <p className="text-white text-xs font-bold leading-tight">
                  {isHi ? 'टेबल 02 · QR लाइव' : 'Table 02 · QR Active'}
                </p>
                <p className="text-emerald-400 text-[11px] font-medium">
                  {isHi ? '0 ऐप डाउनलोड • 100% वेब' : 'Zero app download • Instant menu'}
                </p>
              </div>
            </motion.div>

            <div className="pt-3 flex items-center justify-center gap-1.5 text-xs text-white/45 font-medium">
              <span>{isHi ? 'स्क्रॉल करते रहें' : 'Scroll to animate'}</span>
              <ChevronDown className="w-4 h-4 animate-bounce text-orange-400" />
            </div>
          </motion.div>
        </motion.div>

        {/* ════════════════════════════════════════════════════════════════════
            CHAPTER 2: EXPLODING 3D DISH GALLERY (Apple Teardown Style!)
           ════════════════════════════════════════════════════════════════════ */}
        <motion.div
          style={{ opacity: ch2Opacity }}
          className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center px-4 sm:px-6 overflow-hidden"
        >
          {/* Ambient Coffee Splash Backdrop */}
          <motion.div style={{ scale: ch2BgScale }} className="absolute inset-0 overflow-hidden">
            <img
              src="/landing/studio-coffee-splash.webp"
              alt="Cinematic iced coffee splash"
              className="w-full h-full object-cover object-center opacity-45 mix-blend-screen"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#070707]/90 via-[#070707]/55 to-[#070707]/95" />
          </motion.div>

          {/* Top Chapter Heading */}
          <motion.div
            style={{ y: ch2TitleY }}
            className="relative z-30 text-center max-w-2xl mx-auto mb-4 sm:mb-6 pt-12"
          >
            <span className="text-orange-400 text-xs font-bold uppercase tracking-[0.2em]">
              {isHi ? '02 · ब्रांडेड 3D डिजिटल मेन्यू' : '02 · BRANDED DIGITAL MENU'}
            </span>
            <h2 className="font-display text-3xl sm:text-5xl font-black text-white tracking-tight mt-2">
              {isHi ? (
                <>
                  हर डिश दिखे{' '}
                  <span className="bg-gradient-to-r from-amber-300 to-orange-500 bg-clip-text text-transparent">
                    बेमिसाल।
                  </span>
                </>
              ) : (
                <>
                  Every dish looks{' '}
                  <span className="bg-gradient-to-r from-amber-300 to-orange-500 bg-clip-text text-transparent">
                    unforgettable.
                  </span>
                </>
              )}
            </h2>
            <p className="text-white/60 text-xs sm:text-sm mt-2">
              {isHi
                ? 'फोटो, तीखापन, साइज, ऐड-ऑन और कॉम्बो डील — एक ही टैप में ऑर्डर।'
                : 'High-impact photos with spice level, sizes, add-ons, combos & allergy tags in one tap.'}
            </p>
          </motion.div>

          {/* Exploding 3D Product Centerpiece + 6 Orbiting Dish Cards */}
          <div
            style={{ perspective: '1400px', transformStyle: 'preserve-3d' }}
            className="relative z-20 w-full max-w-5xl h-[340px] sm:h-[410px] flex items-center justify-center"
          >
            {/* 6 Floating Real Dish Cards Exploding Outward in 3D */}
            {EXPLODING_DISHES.map((dish) => (
              <ExplodingDishCard
                key={dish.name}
                dish={dish}
                explode={explodeProgress}
                opacity={dishOpacity}
                spreadScale={spreadScale}
              />
            ))}

            {/* Center Focal Studio Dish Hero Frame */}
            <motion.div
              style={{
                scale: ch2CenterScale,
                rotateY: ch2CenterRotateY,
                rotateX: ch2CenterRotateX,
                transformStyle: 'preserve-3d',
              }}
              className="relative z-20 w-[260px] sm:w-[400px] lg:w-[470px] rounded-3xl p-[2px] bg-gradient-to-br from-amber-300/80 via-orange-500/60 to-amber-900/50 shadow-[0_30px_90px_rgba(249,115,22,0.28),0_0_80px_rgba(0,0,0,0.9)]"
            >
              <div className="relative rounded-[22px] overflow-hidden bg-[#0e0b08] aspect-[16/10]">
                <img
                  src="/landing/studio-dish-hero.webp"
                  alt="Signature gourmet burger and creamy paneer bowl"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20" />
                <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                      {isHi ? 'सिग्नेचर कैफ़े मेन्यू' : 'Live QR Menu Preview'}
                    </span>
                    <p className="text-white font-display font-bold text-sm sm:text-base leading-tight">
                      {isHi ? 'अपना लोगो, ब्रांड कलर और कूपन' : 'Your Logo, Brand Color & Offers'}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-orange-500 text-white text-[11px] font-bold shrink-0">
                    {isHi ? '10 सेकंड अपडेट' : '10s Updates'}
                  </span>
                </div>
              </div>
            </motion.div>
          </div>
        </motion.div>

        {/* ════════════════════════════════════════════════════════════════════
            CHAPTER 3: 3D STACKED LIVE ORDER → KITCHEN → SHEETS PIPELINE
           ════════════════════════════════════════════════════════════════════ */}
        <motion.div
          style={{ opacity: ch3Opacity }}
          className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center px-4 sm:px-8"
        >
          {/* Ambient studio photo subtly glowing behind */}
          <div className="absolute inset-0 overflow-hidden">
            <img
              src="/landing/cafe-banner-2.webp"
              alt="Cafe kitchen flow background"
              className="w-full h-full object-cover opacity-15 blur-[2px] scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#070707] via-[#070707]/65 to-[#070707]" />
          </div>

          <motion.div
            style={{ y: ch3TitleY }}
            className="relative z-10 text-center max-w-2xl mx-auto mb-8 sm:mb-10 pt-10"
          >
            <span className="text-orange-400 text-xs font-bold uppercase tracking-[0.2em]">
              {isHi ? '03 · रियल-टाइम ऑपरेशन सिंक' : '03 · REAL-TIME OPERATIONS'}
            </span>
            <h2 className="font-display text-3xl sm:text-5xl font-black text-white tracking-tight mt-2">
              {isHi ? (
                <>
                  टेबल से किचन,{' '}
                  <span className="bg-gradient-to-r from-emerald-300 via-amber-300 to-orange-400 bg-clip-text text-transparent">
                    शून्य कन्फ्यूज़न।
                  </span>
                </>
              ) : (
                <>
                  Table to kitchen,{' '}
                  <span className="bg-gradient-to-r from-emerald-300 via-amber-300 to-orange-400 bg-clip-text text-transparent">
                    zero chaos.
                  </span>
                </>
              )}
            </h2>
          </motion.div>

          {/* 3 Sculpted 3D Pipeline Cards with Animated Energy Rail */}
          <div
            style={{ perspective: '1200px' }}
            className="relative z-10 w-full max-w-5xl"
          >
            {/* Glowing Horizontal Progress Rail (Desktop) */}
            <div className="hidden md:block absolute top-1/2 left-8 right-8 -translate-y-1/2 h-[2px] bg-white/10 rounded-full overflow-hidden">
              <motion.div
                style={{ scaleX: railScaleX, transformOrigin: 'left center' }}
                className="h-full bg-gradient-to-r from-orange-500 via-amber-300 to-emerald-400"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 items-stretch">
              {/* Layer 1: Guest Order */}
              <motion.div
                style={{ x: layer1X, rotateY: layer1RotY, transformStyle: 'preserve-3d' }}
                className="rounded-3xl bg-[#13100d]/95 backdrop-blur-xl border border-white/12 p-5 shadow-[0_25px_60px_rgba(0,0,0,0.75)] space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="w-10 h-10 rounded-xl bg-orange-500/20 border border-orange-400/35 flex items-center justify-center text-orange-400">
                    <QrCode className="w-5 h-5" />
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-white/40">
                    Step 01
                  </span>
                </div>
                <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-white/[0.04] border border-white/10">
                  <img
                    src="/landing/veggie-burger.webp"
                    alt="Burger order"
                    className="w-11 h-11 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-white font-bold text-xs truncate">Order #01 · Table 02</p>
                    <p className="text-white/55 text-[11px] truncate">Medium Spice · Avoid Nuts</p>
                  </div>
                </div>
                <p className="text-white/60 text-xs leading-relaxed">
                  {isHi
                    ? 'ग्राहक के फ़ोन से सीधे ऑर्डर, बिना वेटर का इंतज़ार किए।'
                    : 'Every preference hits your system straight from the guest’s phone.'}
                </p>
              </motion.div>

              {/* Layer 2: Kitchen & Waiter Bell (Hero center raised layer) */}
              <motion.div
                style={{ y: layer2Y, scale: layer2Scale, transformStyle: 'preserve-3d' }}
                className="rounded-3xl bg-gradient-to-b from-[#1e140a] to-[#110d09] backdrop-blur-xl border border-amber-400/45 p-5 shadow-[0_30px_80px_rgba(245,158,11,0.22)] space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/45 flex items-center justify-center text-amber-300">
                    <BellRing className="w-5 h-5" />
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-amber-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                    Live Sound
                  </span>
                </div>
                <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-amber-500/10 border border-amber-400/25">
                  <img
                    src="/landing/paneer-butter-masala.webp"
                    alt="Kitchen dish"
                    className="w-11 h-11 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-white font-bold text-xs truncate">
                      {isHi ? 'किचन और वेटर अलर्ट' : 'Kitchen & Waiter Chime'}
                    </p>
                    <p className="text-amber-200/80 text-[11px] truncate">
                      Preparing → Ready → Served
                    </p>
                  </div>
                </div>
                <p className="text-white/70 text-xs leading-relaxed">
                  {isHi
                    ? 'अटेंड होने तक लगातार बेल अलर्ट — कोई टेबल या कॉल मिस नहीं।'
                    : 'Real-time chime keeps ringing until staff accepts & marks Served.'}
                </p>
              </motion.div>

              {/* Layer 3: Billing & Google Sheets */}
              <motion.div
                style={{ x: layer3X, rotateY: layer3RotY, transformStyle: 'preserve-3d' }}
                className="rounded-3xl bg-[#0e1411]/95 backdrop-blur-xl border border-emerald-400/30 p-5 shadow-[0_25px_60px_rgba(16,185,129,0.14)] space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/35 flex items-center justify-center text-emerald-400">
                    <FileSpreadsheet className="w-5 h-5" />
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                    Auto Sync
                  </span>
                </div>
                <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-400/20">
                  <img
                    src="/landing/chocolate-brownie.webp"
                    alt="Settled bill"
                    className="w-11 h-11 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-white font-bold text-xs truncate">UPI Paid · ₹236</p>
                    <p className="text-emerald-300/80 text-[11px] truncate">
                      Google Sheet &amp; WhatsApp CRM
                    </p>
                  </div>
                </div>
                <p className="text-white/60 text-xs leading-relaxed">
                  {isHi
                    ? 'GST, कूपन, UPI/Card/Cash हिसाब और हर कस्टमर का बर्थडे ऑटो सेव।'
                    : 'Auto GST bill, split payment, WhatsApp offers & live Sheet backup.'}
                </p>
              </motion.div>
            </div>
          </div>
        </motion.div>

        {/* ════════════════════════════════════════════════════════════════════
            CHAPTER 4: PERFECTLY BALANCED HORIZONTAL FINALE & ROI ESTIMATOR
           ════════════════════════════════════════════════════════════════════ */}
        <motion.div
          style={{
            opacity: ch4Opacity,
            y: ch4Y,
            scale: ch4Scale,
            rotateX: ch4RotateX,
            pointerEvents: ch4PointerEvents,
            transformStyle: 'preserve-3d',
          }}
          className="absolute inset-0 z-40 flex items-center justify-center px-4 sm:px-8"
        >
          <div className="w-full max-w-5xl rounded-3xl overflow-hidden border border-amber-400/30 bg-[#120e0a]/95 backdrop-blur-2xl shadow-[0_30px_90px_rgba(0,0,0,0.85),0_0_60px_rgba(249,115,22,0.14)]">
            {/* Clean Top Studio Banner */}
            <div className="relative h-36 sm:h-44 overflow-hidden">
              <img
                src="/landing/cafe-banner-3.webp"
                alt="Modern cafe interior using TableTap"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#120e0a] via-[#120e0a]/65 to-black/30" />
              <div className="absolute inset-x-6 bottom-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-300">
                    {isHi ? '04 · आपके कैफ़े की ग्रोथ' : '04 · GROWTH & IMPACT'}
                  </span>
                  <h2 className="font-display text-2xl sm:text-4xl font-black text-white tracking-tight">
                    {isHi ? 'हर टेबल से ज़्यादा कमाई, 0% कमीशन' : 'Built to grow every table.'}
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold self-start sm:self-auto shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{isHi ? '1 महीना बिल्कुल फ्री' : '1-Month Free Pilot'}</span>
                </span>
              </div>
            </div>

            {/* Perfectly Aligned 2-Side Horizontal Estimator Body */}
            <div className="p-6 sm:p-8 space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                {/* Left: Slider Control */}
                <div className="lg:col-span-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="apple-tables-slider"
                      className="text-sm font-semibold text-white/85"
                    >
                      {isHi ? 'आपके कैफ़े में टेबल्स की संख्या' : 'Tables in your cafe'}
                    </label>
                    <span className="px-3 py-1 rounded-xl bg-orange-500/20 border border-orange-400/40 text-amber-300 font-display font-bold text-sm tabular-nums">
                      {tableCount} {isHi ? 'टेबल' : 'Tables'}
                    </span>
                  </div>

                  <input
                    id="apple-tables-slider"
                    type="range"
                    min={4}
                    max={40}
                    step={1}
                    value={tableCount}
                    onChange={(e) => setTableCount(Number(e.target.value))}
                    className="w-full accent-orange-500 cursor-pointer h-2 bg-white/15 rounded-lg"
                  />

                  <div className="flex justify-between text-[11px] text-white/40 font-medium tabular-nums">
                    <span>4</span>
                    <span>20</span>
                    <span>40</span>
                  </div>
                </div>

                {/* Right: 3 Evenly Sized Impact Numbers */}
                <div className="lg:col-span-7 grid grid-cols-3 gap-3 sm:gap-4">
                  <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5 sm:p-4 text-center">
                    <p className="font-display text-lg sm:text-2xl font-black text-white tabular-nums">
                      +₹{estExtraRevenue}
                    </p>
                    <p className="text-[10px] sm:text-xs text-white/55 mt-1">
                      {isHi ? 'अनुमानित अतिरिक्त/माह' : 'Est. Extra / mo'}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5 sm:p-4 text-center">
                    <p className="font-display text-lg sm:text-2xl font-black text-amber-300 tabular-nums">
                      {estHoursSaved} hrs
                    </p>
                    <p className="text-[10px] sm:text-xs text-white/55 mt-1">
                      {isHi ? 'स्टाफ समय बचत/माह' : 'Staff Saved / mo'}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-emerald-500/10 border border-emerald-400/25 p-3.5 sm:p-4 text-center">
                    <p className="font-display text-lg sm:text-2xl font-black text-emerald-400 tabular-nums">
                      ₹0
                    </p>
                    <p className="text-[10px] sm:text-xs text-emerald-200/80 mt-1">
                      {isHi ? 'ऑर्डर कमीशन' : 'Order Commission'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Clean Footer Action Row */}
              <div className="pt-5 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-xs sm:text-sm text-white/60">
                  {isHi
                    ? 'QR मेन्यू + किचन/वेटर अलर्ट + WhatsApp ऑफर्स + Google Sheet सिंक — सब एक ही जगह।'
                    : 'QR Menu + Live Kitchen & Waiter + WhatsApp CRM + Auto Google Sheets — all in one.'}
                </p>
                <a
                  href="#pilot"
                  onClick={(e) => {
                    e.preventDefault()
                    document.getElementById('pilot')?.scrollIntoView({ behavior: 'smooth' })
                  }}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-white font-bold text-sm shadow-lg shadow-orange-500/25 inline-flex items-center justify-center gap-2 transition-all hover:-translate-y-0.5 shrink-0"
                >
                  <span>{isHi ? 'फ्री पायलट शुरू करें' : 'Start Free Pilot'}</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
        </motion.div>

        {/* ── Bottom Persistent Chapter Dock (Apple-Style Pill Switcher) ── */}
        <div className="mt-auto relative z-50 pb-5 px-4 flex justify-center pointer-events-none">
          <div className="pointer-events-auto inline-flex items-center gap-1 p-1 rounded-full bg-black/75 backdrop-blur-xl border border-white/12 shadow-2xl">
            {chapters.map((label, idx) => {
              const active = idx === activeChapter
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => jumpToChapter(idx)}
                  className={`px-3 sm:px-4 py-1.5 rounded-full text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/30'
                      : 'text-white/55 hover:text-white'
                  }`}
                >
                  <span className="hidden sm:inline opacity-70 mr-1">0{idx + 1}</span>
                  <span>{label}</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}

function ExplodingDishCard({ dish, explode, opacity, spreadScale }) {
  const x = useTransform(explode, [0, 1], [0, dish.tx * spreadScale])
  const y = useTransform(explode, [0, 1], [0, dish.ty * spreadScale])
  const rotateZ = useTransform(explode, [0, 1], [0, dish.rotZ])
  const rotateY = useTransform(explode, [0, 1], [0, dish.rotY])
  const scale = useTransform(explode, [0, 1], [0.55, 1])

  return (
    <motion.div
      style={{
        x,
        y,
        rotateZ,
        rotateY,
        scale,
        opacity,
        transformStyle: 'preserve-3d',
      }}
      className="absolute z-10 w-[132px] sm:w-[168px] rounded-2xl p-2 bg-[#14100c]/95 backdrop-blur-xl border border-white/15 shadow-[0_22px_50px_rgba(0,0,0,0.85)]"
    >
      <img
        src={dish.img}
        alt={dish.name}
        className="w-full h-16 sm:h-24 rounded-xl object-cover"
      />
      <div className="pt-2 px-0.5 flex items-center justify-between gap-1">
        <div className="min-w-0">
          <p className="text-white text-[11px] sm:text-xs font-bold truncate">{dish.name}</p>
          <p className="text-amber-300/80 text-[9px] sm:text-[10px] truncate">{dish.tag}</p>
        </div>
        <span className="text-white font-display font-black text-[11px] sm:text-xs tabular-nums shrink-0">
          {dish.price}
        </span>
      </div>
    </motion.div>
  )
}
