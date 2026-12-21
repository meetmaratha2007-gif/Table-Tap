import React, { useRef, useState, useEffect } from 'react'
import { motion, useScroll, useTransform, useSpring } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { useLang } from '../../context/LangContext'

// 6 real cafe & dish photo cards that explode radially in 3D during Chapter 2
// Separate mobile (mtx/mty) coordinates arrange 3 cards above & 3 below centerpiece with zero overlap
const EXPLODING_DISHES = [
  {
    img: '/landing/veggie-burger.webp',
    name: 'Veggie Burger',
    price: '₹69',
    tag: 'Medium Spice',
    tx: -355,
    ty: -125,
    rotZ: -6,
    rotY: 16,
    mtx: -114,
    mty: -176,
    mrotZ: -3,
  },
  {
    img: '/landing/classic-cold-coffee.webp',
    name: 'Cold Coffee',
    price: '₹79',
    tag: '+ Chocolate',
    tx: 355,
    ty: -120,
    rotZ: 6,
    rotY: -16,
    mtx: 0,
    mty: -182,
    mrotZ: 0,
  },
  {
    img: '/landing/paneer-butter-masala.webp',
    name: 'Paneer Masala',
    price: '₹249',
    tag: 'Full Plate',
    tx: -415,
    ty: 8,
    rotZ: -3,
    rotY: 12,
    mtx: 114,
    mty: -176,
    mrotZ: 3,
  },
  {
    img: '/landing/iced-caramel-macchiato.webp',
    name: 'Iced Macchiato',
    price: '₹129',
    tag: 'Bestseller',
    tx: 415,
    ty: 12,
    rotZ: 3,
    rotY: -12,
    mtx: -114,
    mty: 176,
    mrotZ: 3,
  },
  {
    img: '/landing/chocolate-brownie.webp',
    name: 'Hot Brownie',
    price: '₹149',
    tag: 'Combo Deal',
    tx: -325,
    ty: 132,
    rotZ: 4,
    rotY: 14,
    mtx: 0,
    mty: 182,
    mrotZ: 0,
  },
  {
    img: '/landing/kulhad-masala-chai.webp',
    name: 'Masala Chai',
    price: '₹49',
    tag: '1-Tap Reorder',
    tx: 325,
    ty: 132,
    rotZ: -4,
    rotY: -14,
    mtx: 114,
    mty: 176,
    mrotZ: -3,
  },
]

export default function AppleCafeScrollShowcase() {
  const { lang } = useLang()
  const isHi = lang === 'hi'
  const sectionRef = useRef(null)
  const [activeChapter, setActiveChapter] = useState(0)
  const [spreadScale, setSpreadScale] = useState(1)
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 640
  )

  // Responsive horizontal/vertical spread for exploding 3D dish cards
  useEffect(() => {
    const updateSpread = () => {
      const w = window.innerWidth
      setIsMobile(w < 640)
      if (w < 640) setSpreadScale(1)
      else if (w < 1024) setSpreadScale(0.62)
      else if (w < 1280) setSpreadScale(0.84)
      else setSpreadScale(1)
    }
    updateSpread()
    window.addEventListener('resize', updateSpread, { passive: true })
    return () => window.removeEventListener('resize', updateSpread)
  }, [])

  // Silky cinema inertia timeline (0 -> 1 over generous 520vh sticky track)
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end end'],
  })

  const p = useSpring(scrollYProgress, {
    stiffness: 46,
    damping: 20,
    mass: 0.75,
    restDelta: 0.0005,
  })

  // Track active chapter cleanly for pointer events
  useEffect(() => {
    return scrollYProgress.on('change', (v) => {
      if (v < 0.23) setActiveChapter(0)
      else if (v < 0.53) setActiveChapter(1)
      else if (v < 0.78) setActiveChapter(2)
      else setActiveChapter(3)
    })
  }, [scrollYProgress])

  // ── Non-overlapping smooth windows eliminate double-exposure ghosting & snaps ──

  // Chapter 1: Hero Studio Cafe Table Zoom (0.00 -> 0.22)
  const ch1Opacity = useTransform(p, [0, 0.14, 0.22], [1, 1, 0])
  const ch1Scale = useTransform(p, [0, 0.22], [1.1, 1.0])
  const ch1RotateX = useTransform(p, [0, 0.22], [5, 0])
  const ch1TextY = useTransform(p, [0, 0.15, 0.22], [12, 0, -28])

  // Chapter 2: Exploding 3D Menu Gallery (0.24 -> 0.52)
  const ch2Opacity = useTransform(p, [0.24, 0.31, 0.45, 0.52], [0, 1, 1, 0])
  const ch2BgScale = useTransform(p, [0.24, 0.52], [1.12, 1.0])
  const ch2CenterScale = useTransform(p, [0.24, 0.34, 0.45, 0.52], [0.84, 1.0, 1.0, 0.9])
  const ch2CenterRotateY = useTransform(p, [0.24, 0.36, 0.52], [-12, 0, 8])
  const ch2CenterRotateX = useTransform(p, [0.24, 0.36, 0.52], [8, 0, -4])
  const ch2TitleY = useTransform(p, [0.24, 0.32, 0.46, 0.52], [22, 0, 0, -18])
  // Gentle radial fan-out & gather back smoothly
  const explodeProgress = useTransform(p, [0.26, 0.39, 0.45, 0.52], [0, 1, 1, 0.25])
  const dishOpacity = useTransform(p, [0.26, 0.34, 0.45, 0.51], [0, 1, 1, 0])

  // Chapter 3: Cinematic Kitchen Pass Push-In (0.54 -> 0.77)
  const ch3Opacity = useTransform(p, [0.54, 0.61, 0.70, 0.77], [0, 1, 1, 0])
  const ch3BgScale = useTransform(p, [0.54, 0.77], [1.12, 1.0])
  const ch3BgRotX = useTransform(p, [0.54, 0.77], [4, 0])
  const ch3TitleY = useTransform(p, [0.54, 0.62, 0.71], [24, 0, -16])

  // Chapter 4: Full-Bleed Evening Cafe Finale (0.79 -> 1.00)
  const ch4Opacity = useTransform(p, [0.79, 0.87, 1], [0, 1, 1])
  const ch4BgScale = useTransform(p, [0.79, 1], [1.12, 1.0])
  const ch4BgRotX = useTransform(p, [0.79, 1], [4, 0])
  const ch4Y = useTransform(p, [0.79, 0.88], [28, 0])

  // Enable pointer events only on the currently active chapter so CTA clicks cleanly
  const ch4PointerEvents = activeChapter === 3 ? 'auto' : 'none'

  return (
    <section
      id="problem"
      ref={sectionRef}
      aria-label="TableTap 3D Interactive Cafe Showcase"
      className="relative bg-[#070707] w-full"
      style={{ height: isMobile ? '410vh' : '520vh', scrollMarginTop: '64px' }}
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
            style={{ y: ch2TitleY, willChange: 'transform' }}
            className="relative z-30 text-center max-w-2xl mx-auto mb-3 sm:mb-8 pt-14 sm:pt-16"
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
            className="relative z-20 w-full max-w-5xl h-[468px] sm:h-[360px] flex items-center justify-center"
          >
            {/* 6 Floating Real Dish Cards Exploding Outward in 3D */}
            {EXPLODING_DISHES.map((dish) => (
              <ExplodingDishCard
                key={dish.name}
                dish={dish}
                explode={explodeProgress}
                opacity={dishOpacity}
                spreadScale={spreadScale}
                isMobile={isMobile}
              />
            ))}

            {/* Center Focal Studio Dish Hero Frame */}
            <motion.div
              style={{
                scale: ch2CenterScale,
                rotateY: isMobile ? 0 : ch2CenterRotateY,
                rotateX: ch2CenterRotateX,
                transformStyle: 'preserve-3d',
              }}
              className="relative z-20 w-[300px] sm:w-[375px] lg:w-[430px] rounded-3xl p-[2px] bg-gradient-to-br from-amber-300/80 via-orange-500/60 to-amber-900/50 shadow-[0_30px_90px_rgba(249,115,22,0.28),0_0_80px_rgba(0,0,0,0.9)]"
            >
              <div className="rounded-[22px] overflow-hidden bg-[#0e0b08]">
                <div className="aspect-[16/10] w-full overflow-hidden">
                  <img
                    src="/landing/studio-dish-hero.webp"
                    alt="Signature gourmet burger and creamy paneer bowl"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="px-3.5 sm:px-4 py-2 sm:py-2.5 border-t border-white/10 bg-[#0e0b08] flex items-center justify-center sm:justify-between gap-2">
                  <div className="min-w-0 text-center sm:text-left">
                    <span className="hidden sm:block text-[10px] font-bold uppercase tracking-wider text-amber-300">
                      {isHi ? 'सिग्नेचर कैफ़े मेन्यू' : 'Live QR Menu Preview'}
                    </span>
                    <p className="text-white font-display font-bold text-[11px] sm:text-base leading-tight whitespace-nowrap truncate">
                      {isHi ? 'अपना लोगो, ब्रांड कलर और कूपन' : 'Your Logo, Brand Color & Offers'}
                    </p>
                  </div>
                  <span className="hidden sm:inline-block px-2.5 py-1 rounded-lg bg-orange-500 text-white text-[11px] font-bold shrink-0">
                    {isHi ? '10 सेकंड अपडेट' : '10s Updates'}
                  </span>
                </div>
              </div>
            </motion.div>
          </div>
        </motion.div>

        {/* ════════════════════════════════════════════════════════════════════
            CHAPTER 3: CINEMATIC KITCHEN PASS SCENE (Full-Bleed Editorial Photo)
           ════════════════════════════════════════════════════════════════════ */}
        <motion.div
          style={{ opacity: ch3Opacity, willChange: 'opacity' }}
          className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-start px-4 sm:px-8 pt-24 sm:pt-28"
        >
          {/* Full-Bleed Michelin Dark-Steel Kitchen Pass Photograph */}
          <motion.div
            style={{
              scale: ch3BgScale,
              rotateX: ch3BgRotX,
              transformStyle: 'preserve-3d',
              willChange: 'transform',
            }}
            className="absolute inset-0 overflow-hidden"
          >
            <img
              src="/landing/studio-kitchen-pass.webp"
              alt="Steaming butter paneer and blistered garlic naan ready on a dark steel kitchen pass"
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#070707]/90 via-[#070707]/20 to-[#070707]/90" />
          </motion.div>

          {/* Clean Top Negative-Space Headline */}
          <motion.div
            style={{ y: ch3TitleY, willChange: 'transform' }}
            className="relative z-10 text-center max-w-3xl mx-auto pt-4"
          >
            <h2 className="font-display text-3xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-[1.06] drop-shadow-[0_10px_36px_rgba(0,0,0,0.85)]">
              {isHi ? (
                <>
                  टेबल से किचन,{' '}
                  <span className="bg-gradient-to-r from-amber-200 via-orange-400 to-emerald-300 bg-clip-text text-transparent">
                    शून्य कन्फ्यूज़न।
                  </span>
                </>
              ) : (
                <>
                  Table to kitchen,{' '}
                  <span className="bg-gradient-to-r from-amber-200 via-orange-400 to-emerald-300 bg-clip-text text-transparent">
                    zero chaos.
                  </span>
                </>
              )}
            </h2>
            <p className="text-white/70 text-sm sm:text-lg mt-3 max-w-xl mx-auto font-medium">
              {isHi
                ? 'तुरंत किचन बेल, सटीक तीखापन नोट्स और Google Sheet में ऑटो बिलिंग।'
                : 'Instant kitchen chimes, exact spice notes, and live Google Sheet billing.'}
            </p>
          </motion.div>
        </motion.div>

        {/* ════════════════════════════════════════════════════════════════════
            CHAPTER 4: FULL-BLEED EVENING CAFE FINALE (Minimal Keynote Metrics)
           ════════════════════════════════════════════════════════════════════ */}
        <motion.div
          style={{
            opacity: ch4Opacity,
            pointerEvents: ch4PointerEvents,
            willChange: 'opacity',
          }}
          className="absolute inset-0 z-40 flex items-center justify-center px-4 sm:px-8"
        >
          {/* Full-Bleed Evening Cafe Atmosphere Photo */}
          <motion.div
            style={{
              scale: ch4BgScale,
              rotateX: ch4BgRotX,
              transformStyle: 'preserve-3d',
              willChange: 'transform',
            }}
            className="absolute inset-0 overflow-hidden"
          >
            <img
              src="/landing/cafe-banner-3.webp"
              alt="Evening cafe tables with warm lamps and iced drinks"
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#070707]/85 via-[#070707]/55 to-[#070707]/92" />
          </motion.div>

          {/* Centered Open Keynote Typography & Unboxed Stat Trio */}
          <motion.div
            style={{ y: ch4Y, willChange: 'transform' }}
            className="relative z-10 max-w-4xl mx-auto text-center space-y-10"
          >
            <div className="space-y-4">
              <h2 className="font-display text-4xl sm:text-6xl lg:text-7xl font-black text-white leading-[1.03] tracking-tight drop-shadow-[0_12px_40px_rgba(0,0,0,0.85)]">
                {isHi ? (
                  <>
                    हर टेबल से{' '}
                    <span className="bg-gradient-to-r from-amber-200 via-orange-400 to-emerald-300 bg-clip-text text-transparent">
                      ज़्यादा कमाई।
                    </span>
                  </>
                ) : (
                  <>
                    Built to grow{' '}
                    <span className="bg-gradient-to-r from-amber-200 via-orange-400 to-emerald-300 bg-clip-text text-transparent">
                      every table.
                    </span>
                  </>
                )}
              </h2>

              <p className="text-white/75 text-base sm:text-xl max-w-2xl mx-auto font-medium">
                {isHi
                  ? 'जीरो ऑर्डर कमीशन। पहले महीने का पूरा पायलट बिल्कुल फ्री।'
                  : 'Zero per-order commission. Start with a free 1-month pilot.'}
              </p>
            </div>

            {/* Open Typographic Stat Trio (No Boxes, Hairline Dividers Only) */}
            <div className="grid grid-cols-3 divide-x divide-white/20 max-w-2xl mx-auto">
              <div className="px-3 sm:px-8">
                <p className="font-display text-3xl sm:text-5xl font-black text-white tabular-nums drop-shadow-[0_6px_24px_rgba(0,0,0,0.8)]">
                  +20%
                </p>
                <p className="text-[11px] sm:text-sm text-white/65 mt-1.5 font-medium">
                  {isHi ? 'औसत बिल वैल्यू' : 'Avg. Order Value'}
                </p>
              </div>

              <div className="px-3 sm:px-8">
                <p className="font-display text-3xl sm:text-5xl font-black text-amber-300 tabular-nums drop-shadow-[0_6px_24px_rgba(0,0,0,0.8)]">
                  2×
                </p>
                <p className="text-[11px] sm:text-sm text-white/65 mt-1.5 font-medium">
                  {isHi ? 'तेज़ टेबल सर्विस' : 'Faster Service'}
                </p>
              </div>

              <div className="px-3 sm:px-8">
                <p className="font-display text-3xl sm:text-5xl font-black text-emerald-400 tabular-nums drop-shadow-[0_6px_24px_rgba(0,0,0,0.8)]">
                  ₹0
                </p>
                <p className="text-[11px] sm:text-sm text-white/65 mt-1.5 font-medium">
                  {isHi ? 'ऑर्डर कमीशन' : 'Commission'}
                </p>
              </div>
            </div>

            <div>
              <a
                href="#pilot"
                onClick={(e) => {
                  e.preventDefault()
                  document.getElementById('pilot')?.scrollIntoView({ behavior: 'smooth' })
                }}
                className="inline-flex items-center gap-2.5 px-8 py-4 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-white font-bold text-base shadow-[0_14px_40px_rgba(249,115,22,0.35)] transition-all hover:-translate-y-0.5"
              >
                <span>{isHi ? 'फ्री 1-महीने का पायलट लें' : 'Start Free 1-Month Pilot'}</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}

function ExplodingDishCard({ dish, explode, opacity, spreadScale, isMobile }) {
  const targetX = isMobile ? dish.mtx : dish.tx * spreadScale
  const targetY = isMobile ? dish.mty : dish.ty * spreadScale
  const targetRotZ = isMobile ? dish.mrotZ : dish.rotZ
  const x = useTransform(explode, [0, 1], [0, targetX])
  const y = useTransform(explode, [0, 1], [0, targetY])
  const rotateZ = useTransform(explode, [0, 1], [0, targetRotZ])
  const rotateY = useTransform(explode, [0, 1], [0, isMobile ? 0 : dish.rotY])
  const scale = useTransform(explode, [0, 1], [0.72, 1])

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
        willChange: 'transform, opacity',
      }}
      className="absolute z-10 w-[106px] sm:w-[162px] rounded-xl sm:rounded-2xl p-1 sm:p-2 bg-[#14100c]/95 backdrop-blur-xl border border-white/15 shadow-[0_22px_50px_rgba(0,0,0,0.85)]"
    >
      <div className="relative rounded-lg sm:rounded-xl overflow-hidden">
        <img
          src={dish.img}
          alt={dish.name}
          className="w-full h-[54px] sm:h-[78px] object-cover"
        />
        <span className="sm:hidden absolute top-1 right-1 px-1.5 py-0.5 rounded-md bg-black/75 backdrop-blur-sm border border-white/10 text-amber-300 font-display font-black text-[9px] leading-none tabular-nums">
          {dish.price}
        </span>
      </div>
      <div className="pt-1.5 sm:pt-2 pb-0.5 sm:pb-0 px-0.5 flex items-center justify-center sm:justify-between gap-1">
        <div className="min-w-0 text-center sm:text-left">
          <p className="text-white text-[10px] sm:text-xs font-bold leading-tight whitespace-nowrap truncate">
            {dish.name}
          </p>
          <p className="hidden sm:block text-amber-300/80 text-[10px] truncate">{dish.tag}</p>
        </div>
        <span className="hidden sm:inline-block text-white font-display font-black text-xs tabular-nums shrink-0">
          {dish.price}
        </span>
      </div>
    </motion.div>
  )
}
