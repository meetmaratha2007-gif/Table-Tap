import React, { useState, useRef, useMemo, useEffect } from 'react'
import { motion, AnimatePresence, useScroll, useTransform, useSpring } from 'framer-motion'
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  QrCode,
  ChefHat,
  FileSpreadsheet,
  ArrowRight,
  BellRing,
  CheckCircle2,
  Sparkles,
} from 'lucide-react'
import { useLang } from '../../context/LangContext'
import { DEMO_VIDEOS, parseVideoSource } from '../../config/demoVideos'

const JOURNEY_STAGES = {
  en: [
    {
      id: 'qr-menu',
      step: '01',
      tab: 'QR Scan & Order',
      banner: '/landing/cafe-banner.webp',
      tag: 'Table 02 · Live Menu',
      headline: 'Guests scan, customize & order in 15 seconds',
      sub: 'No app download. Full photo menu with spice level, sizes, add-ons & allergy tags.',
      badge: 'Zero Wait Time',
      icon: QrCode,
      items: [
        {
          img: '/landing/veggie-burger.webp',
          name: 'Veggie Cheese Burger',
          meta: 'Medium Spice · No Cabbage',
          price: '₹69',
        },
        {
          img: '/landing/classic-cold-coffee.webp',
          name: 'Classic Cold Coffee',
          meta: 'Regular · + Chocolate · Avoid Nuts',
          price: '₹79',
        },
      ],
    },
    {
      id: 'kitchen-waiter',
      step: '02',
      tab: 'Kitchen & Waiter',
      banner: '/landing/cafe-banner-2.webp',
      tag: 'Order #1 · Kitchen Live',
      headline: 'Instant sound alert reaches Kitchen & Waiter together',
      sub: 'Zero verbal mistakes. Staff marks Preparing → Ready → Served in 1 tap.',
      badge: 'Real-Time Bell',
      icon: ChefHat,
      items: [
        {
          img: '/landing/paneer-butter-masala.webp',
          name: 'Paneer Butter Masala',
          meta: 'Full Plate · Mild Spice · Preparing',
          price: 'Table 02',
        },
        {
          img: '/landing/classic-cold-coffee.webp',
          name: 'Waiter Call — Table 02',
          meta: 'Alert ringing until attended',
          price: 'Live Bell',
        },
      ],
    },
    {
      id: 'billing-sheets',
      step: '03',
      tab: 'Bill & Sheet Sync',
      banner: '/landing/cafe-banner-3.webp',
      tag: 'Auto Sync · Reports',
      headline: 'UPI / Card / Cash bill + auto Google Sheet backup',
      sub: 'Discount coupons, GST, service charge & live payment split saved straight to your Sheet.',
      badge: '1-Click CSV & Sheet',
      icon: FileSpreadsheet,
      items: [
        {
          img: '/landing/chocolate-brownie.webp',
          name: 'Bill Settled · Table 02',
          meta: 'UPI Paid · Coupon WELCOME20 Applied',
          price: '₹236',
        },
        {
          img: '/landing/cafe-banner-3.webp',
          name: 'Google Sheets Synced',
          meta: 'Orders & Payments tabs updated live',
          price: 'Saved ✓',
        },
      ],
    },
  ],
  hi: [
    {
      id: 'qr-menu',
      step: '01',
      tab: 'QR स्कैन और ऑर्डर',
      banner: '/landing/cafe-banner.webp',
      tag: 'टेबल 02 · लाइव मेन्यू',
      headline: '15 सेकंड में ग्राहक खुद स्कैन कर ऑर्डर भेजें',
      sub: 'बिना किसी ऐप के — डिश की फोटो, तीखापन, साइज और एलर्जी चॉइस सीधे मोबाइल पर।',
      badge: 'जीरो वेट टाइम',
      icon: QrCode,
      items: [
        {
          img: '/landing/veggie-burger.webp',
          name: 'वेज चीज़ बर्गर',
          meta: 'मीडियम स्पाइस · नो कैबेज',
          price: '₹69',
        },
        {
          img: '/landing/classic-cold-coffee.webp',
          name: 'क्लासिक कोल्ड कॉफी',
          meta: 'रेगुलर · + चॉकलेट · Avoid Nuts',
          price: '₹79',
        },
      ],
    },
    {
      id: 'kitchen-waiter',
      step: '02',
      tab: 'किचन और वेटर अलर्ट',
      banner: '/landing/cafe-banner-2.webp',
      tag: 'ऑर्डर #1 · किचन लाइव',
      headline: 'किचन और वेटर के पास तुरंत साउंड अलर्ट',
      sub: 'बोलकर बताने की गलती खत्म — 1 टैप में Preparing → Ready → Served अपडेट करें।',
      badge: 'रियल-टाइम बेल',
      icon: BellRing,
      items: [
        {
          img: '/landing/paneer-butter-masala.webp',
          name: 'पनीर बटर मसाला',
          meta: 'फुल प्लेट · हल्का तीखा · बन रहा है',
          price: 'टेबल 02',
        },
        {
          img: '/landing/classic-cold-coffee.webp',
          name: 'वेटर कॉल — टेबल 02',
          meta: 'अटेंड करने तक लगातार अलर्ट साउंड',
          price: 'लाइव कॉल',
        },
      ],
    },
    {
      id: 'billing-sheets',
      step: '03',
      tab: 'बिल और गूगल शीट',
      banner: '/landing/cafe-banner-3.webp',
      tag: 'ऑटो सिंक · रिपोर्ट',
      headline: 'UPI / Card / Cash बिलिंग और गूगल शीट में ऑटो सेव',
      sub: 'डिस्काउंट कूपन, GST, सर्विस चार्ज और हर पेमेंट सीधे आपकी Google Sheet में।',
      badge: 'ऑटो बैकअप',
      icon: FileSpreadsheet,
      items: [
        {
          img: '/landing/chocolate-brownie.webp',
          name: 'बिल पेड · टेबल 02',
          meta: 'UPI पेमेंट · कूपन WELCOME20 लागू',
          price: '₹236',
        },
        {
          img: '/landing/cafe-banner-3.webp',
          name: 'Google Sheet सिंक हो गया',
          meta: 'Orders और Payments टैब तुरंत अपडेट',
          price: 'सेव ✓',
        },
      ],
    },
  ],
}

function OrnateGoldCrest({ flip = false }) {
  return (
    <svg
      viewBox="0 0 420 96"
      fill="none"
      aria-hidden="true"
      className={`w-[84%] max-w-[255px] mx-auto select-none pointer-events-none drop-shadow-[0_4px_14px_rgba(245,158,11,0.35)] ${
        flip ? 'scale-y-[-1] -mt-1' : '-mb-1'
      }`}
    >
      <defs>
        <linearGradient id="tabletapGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#B45309" />
          <stop offset="22%" stopColor="#FDE68A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="78%" stopColor="#FEF08A" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
      </defs>

      <path
        d="M210 18 C203 7, 188 10, 192 25 C195 34, 206 42, 210 49 C214 42, 225 34, 228 25 C232 10, 217 7, 210 18 Z"
        stroke="url(#tabletapGoldGrad)"
        strokeWidth="3.5"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="210" cy="59" r="3.2" fill="url(#tabletapGoldGrad)" />

      <path
        d="M201 66 C188 66, 182 54, 188 43 C194 33, 204 42, 198 51 C194 57, 182 56, 174 44 C166 32, 152 30, 146 42 C140 54, 152 67, 166 64 C174 62, 176 55, 170 52"
        stroke="url(#tabletapGoldGrad)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M219 66 C232 66, 238 54, 232 43 C226 33, 216 42, 222 51 C226 57, 238 56, 246 44 C254 32, 268 30, 274 42 C280 54, 268 67, 254 64 C246 62, 244 55, 250 52"
        stroke="url(#tabletapGoldGrad)"
        strokeWidth="3"
        strokeLinecap="round"
      />

      <path
        d="M174 68 C154 74, 134 64, 118 53 C100 41, 80 44, 70 57 C62 68, 72 80, 86 76 C96 73, 96 63, 88 60"
        stroke="url(#tabletapGoldGrad)"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M246 68 C266 74, 286 64, 302 53 C320 41, 340 44, 350 57 C358 68, 348 80, 334 76 C324 73, 324 63, 332 60"
        stroke="url(#tabletapGoldGrad)"
        strokeWidth="2.8"
        strokeLinecap="round"
      />

      <path
        d="M116 70 C90 79, 58 76, 36 62 C20 52, 10 66, 22 79 C32 89, 48 84, 46 72"
        stroke="url(#tabletapGoldGrad)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M304 70 C330 79, 362 76, 384 62 C400 52, 410 66, 398 79 C388 89, 372 84, 374 72"
        stroke="url(#tabletapGoldGrad)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      <path
        d="M196 34 C190 26, 182 22, 174 22 C178 29, 185 33, 193 36"
        fill="url(#tabletapGoldGrad)"
        opacity="0.9"
      />
      <path
        d="M224 34 C230 26, 238 22, 246 22 C242 29, 235 33, 227 36"
        fill="url(#tabletapGoldGrad)"
        opacity="0.9"
      />
      <circle cx="158" cy="24" r="2.2" fill="url(#tabletapGoldGrad)" />
      <circle cx="262" cy="24" r="2.2" fill="url(#tabletapGoldGrad)" />
      <circle cx="128" cy="40" r="2" fill="url(#tabletapGoldGrad)" />
      <circle cx="292" cy="40" r="2" fill="url(#tabletapGoldGrad)" />
      <circle cx="56" cy="54" r="2" fill="url(#tabletapGoldGrad)" />
      <circle cx="364" cy="54" r="2" fill="url(#tabletapGoldGrad)" />
    </svg>
  )
}

export default function VideoShowcaseSection() {
  const { lang } = useLang()
  const [activeIndex, setActiveIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [frameTilt, setFrameTilt] = useState({ rx: 0, ry: 0 })

  // Interactive 3D Product Journey Stage
  const [stageIdx, setStageIdx] = useState(0)
  const [stagePaused, setStagePaused] = useState(false)
  const [stageTilt, setStageTilt] = useState({ rx: 0, ry: 0 })

  const videoRef = useRef(null)
  const sectionRef = useRef(null)

  // Continuous Apple-style scroll-linked 3D depth for Video Showcase
  const { scrollYProgress: vidScroll } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  })
  const vp = useSpring(vidScroll, { stiffness: 90, damping: 26, mass: 0.35 })
  const leftStageY = useTransform(vp, [0, 0.5, 1], [54, 0, -32])
  const leftStageRotX = useTransform(vp, [0, 0.45, 1], [10, 0, -5])
  const rightFrameRotY = useTransform(vp, [0, 0.5, 1], [-16, 0, 12])
  const rightFrameScale = useTransform(vp, [0, 0.45, 0.65, 1], [0.9, 1, 1, 0.94])
  const rightFrameY = useTransform(vp, [0, 0.5, 1], [44, 0, -28])
  const glowY = useTransform(vp, [0, 1], [-50, 60])

  const stages = JOURNEY_STAGES[lang === 'hi' ? 'hi' : 'en']
  const currentStage = stages[stageIdx % stages.length]
  const StageIcon = currentStage.icon

  useEffect(() => {
    if (stagePaused) return undefined
    const timer = setInterval(() => {
      setStageIdx((prev) => (prev + 1) % stages.length)
    }, 4500)
    return () => clearInterval(timer)
  }, [stagePaused, stages.length])

  const handleFrameMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const nx = (e.clientX - rect.left) / rect.width - 0.5
    const ny = (e.clientY - rect.top) / rect.height - 0.5
    setFrameTilt({ rx: -ny * 10, ry: nx * 12 })
  }

  const handleStageMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const nx = (e.clientX - rect.left) / rect.width - 0.5
    const ny = (e.clientY - rect.top) / rect.height - 0.5
    setStageTilt({ rx: -ny * 7, ry: nx * 8 })
  }

  const activeVideo = DEMO_VIDEOS[activeIndex] || DEMO_VIDEOS[0]
  const resolved = useMemo(() => parseVideoSource(activeVideo?.url), [activeVideo?.url])

  const handlePlayWithSound = () => {
    const vid = videoRef.current
    if (!vid) return
    vid.muted = false
    vid.volume = 1
    setIsMuted(false)
    if (vid.paused) {
      vid.play().catch(() => {
        vid.muted = true
        setIsMuted(true)
        vid.play().catch(() => {})
      })
    } else {
      vid.pause()
    }
  }

  const handleToggleMute = (e) => {
    e.stopPropagation()
    const vid = videoRef.current
    if (!vid) return
    const nextMuted = !vid.muted
    vid.muted = nextMuted
    if (!nextMuted) vid.volume = 1
    setIsMuted(nextMuted)
  }

  const handleSelectVideo = (idx) => {
    setActiveIndex(idx)
    setIsPlaying(false)
    if (videoRef.current) {
      videoRef.current.pause()
      videoRef.current.currentTime = 0
    }
  }

  return (
    <section
      id="demo-videos"
      ref={sectionRef}
      className="relative py-20 sm:py-24 px-4 sm:px-6 lg:px-8 bg-[#070707] overflow-hidden border-t border-white/[0.04]"
      style={{ scrollMarginTop: '72px', perspective: '1400px' }}
    >
      {/* Subtle Ambient Glow with Counter-Parallax */}
      <motion.div style={{ y: glowY }} className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute top-1/2 right-1/4 -translate-y-1/2 w-[560px] h-[560px] bg-amber-500/12 blur-[150px] rounded-full" />
        <div className="absolute bottom-0 left-1/4 w-[440px] h-[440px] bg-orange-500/8 blur-[130px] rounded-full" />
      </motion.div>

      <div className="relative max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* ── Left Column: Clean Typography + Segmented Tabs + Spacious Visual Stage ── */}
          <motion.div
            style={{ y: leftStageY, rotateX: leftStageRotX, transformStyle: 'preserve-3d' }}
            className="lg:col-span-7 space-y-5"
          >
            <div className="space-y-3">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-500/12 border border-orange-500/30 text-orange-400 text-[11px] font-bold tracking-widest uppercase">
                <span className="w-1.5 h-1.5 rounded-full bg-orange-400 animate-pulse" />
                {lang === 'hi' ? activeVideo.badgeHi : activeVideo.badge}
              </span>

              <h2 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold text-white leading-[1.12] tracking-tight">
                {lang === 'hi' ? (
                  <>
                    TableTap को{' '}
                    <span className="bg-gradient-to-r from-orange-400 via-orange-500 to-amber-300 bg-clip-text text-transparent">
                      लाइव चलते देखें
                    </span>
                  </>
                ) : (
                  <>
                    See TableTap{' '}
                    <span className="bg-gradient-to-r from-orange-400 via-orange-500 to-amber-300 bg-clip-text text-transparent">
                      in live action
                    </span>
                  </>
                )}
              </h2>

              <p className="text-white/60 text-sm sm:text-base leading-relaxed max-w-xl">
                {lang === 'hi' ? activeVideo.descriptionHi : activeVideo.description}
              </p>
            </div>

            {/* Unified Segmented Stage Bar */}
            <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-2xl bg-white/[0.04] border border-white/10">
              {stages.map((st, idx) => {
                const active = idx === stageIdx
                const TabIcon = st.icon
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setStageIdx(idx)
                      setStagePaused(true)
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                      active
                        ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/25'
                        : 'text-white/60 hover:text-white hover:bg-white/[0.04]'
                    }`}
                  >
                    <TabIcon className="w-3.5 h-3.5 shrink-0" />
                    <span className="tabular-nums opacity-75">{st.step}</span>
                    <span>{st.tab}</span>
                  </button>
                )
              })}
            </div>

            {/* Clean Split Product Showcase Card */}
            <div
              style={{ perspective: '1200px' }}
              onMouseEnter={() => setStagePaused(true)}
              onMouseLeave={() => {
                setStagePaused(false)
                setStageTilt({ rx: 0, ry: 0 })
              }}
              onMouseMove={handleStageMouseMove}
            >
              <div
                style={{
                  transformStyle: 'preserve-3d',
                  transform: `rotateX(${stageTilt.rx}deg) rotateY(${stageTilt.ry}deg)`,
                  transition: 'transform 0.25s cubic-bezier(0.22, 1, 0.36, 1)',
                }}
                className="relative rounded-2xl overflow-hidden border border-white/12 bg-[#14100c] shadow-[0_24px_60px_rgba(0,0,0,0.6)]"
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentStage.id}
                    initial={{ opacity: 0, rotateX: 10, scale: 0.99 }}
                    animate={{ opacity: 1, rotateX: 0, scale: 1 }}
                    exit={{ opacity: 0, rotateX: -8, scale: 0.99 }}
                    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {/* Unobstructed Cafe Photo Strip */}
                    <div className="relative h-36 sm:h-40 overflow-hidden">
                      <img
                        src={currentStage.banner}
                        alt={currentStage.tab}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#14100c] via-black/25 to-black/20" />

                      <div className="absolute top-3 left-3.5 right-3.5 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md border border-white/15 text-white text-[11px] font-semibold">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          <span>{currentStage.tag}</span>
                        </span>

                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md border border-amber-400/35 text-amber-300 text-[11px] font-semibold">
                          <Sparkles className="w-3 h-3" />
                          <span>{currentStage.badge}</span>
                        </span>
                      </div>
                    </div>

                    {/* Clean Text + Dish Rows on Solid Dark Surface */}
                    <div className="px-5 pb-4 pt-1 space-y-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <StageIcon className="w-4 h-4 text-orange-400 shrink-0" />
                          <h3 className="font-display font-bold text-white text-base sm:text-lg leading-snug">
                            {currentStage.headline}
                          </h3>
                        </div>
                        <p className="text-white/60 text-xs sm:text-[13px] mt-1 leading-relaxed">
                          {currentStage.sub}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        {currentStage.items.map((item, idx) => (
                          <motion.div
                            key={item.name}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.3, delay: idx * 0.06 }}
                            className="flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08]"
                          >
                            <img
                              src={item.img}
                              alt={item.name}
                              className="w-11 h-11 rounded-lg object-cover shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-white font-semibold text-xs truncate">
                                {item.name}
                              </p>
                              <p className="text-white/50 text-[11px] truncate mt-0.5">
                                {item.meta}
                              </p>
                            </div>
                            <span className="text-amber-300 font-bold text-xs tabular-nums shrink-0">
                              {item.price}
                            </span>
                          </motion.div>
                        ))}
                      </div>
                    </div>

                    <div className="px-5 py-2.5 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-white/45">
                      <span className="inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        <span>
                          {lang === 'hi'
                            ? 'लाइव कैफ़े सिस्टम प्रीव्यू'
                            : 'Real TableTap workflow preview'}
                        </span>
                      </span>
                      <span className="tabular-nums font-semibold text-amber-300/80">
                        {currentStage.step} / 0{stages.length}
                      </span>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            {/* Multi-Video Switcher (Automatically shown when 2+ videos are added) */}
            {DEMO_VIDEOS.length > 1 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {DEMO_VIDEOS.map((vid, idx) => {
                  const active = idx === activeIndex
                  return (
                    <button
                      key={vid.id}
                      type="button"
                      onClick={() => handleSelectVideo(idx)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer flex items-center gap-2 ${
                        active
                          ? 'bg-orange-500 text-white border-orange-400 shadow-lg shadow-orange-500/25'
                          : 'bg-white/[0.04] text-white/70 border-white/10 hover:border-orange-500/40 hover:text-white'
                      }`}
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>{lang === 'hi' ? vid.titleHi : vid.title}</span>
                      {vid.duration && (
                        <span className="opacity-70 tabular-nums">{vid.duration}</span>
                      )}
                    </button>
                  )
                })}
              </div>
            )}

            {/* Primary Watch + Pilot CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {resolved.type === 'mp4' && (
                <button
                  type="button"
                  onClick={handlePlayWithSound}
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-white font-semibold text-sm shadow-lg shadow-orange-500/25 transition-all hover:-translate-y-0.5 cursor-pointer"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-4 h-4 fill-current" />
                      <span>{lang === 'hi' ? 'वीडियो रोकें' : 'Pause Video'}</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" />
                      <span>
                        {lang === 'hi'
                          ? `आवाज़ के साथ देखें (${activeVideo.duration || 'Demo'})`
                          : `Watch with Sound (${activeVideo.duration || 'Demo'})`}
                      </span>
                    </>
                  )}
                </button>
              )}

              <a
                href="#pilot"
                onClick={(e) => {
                  e.preventDefault()
                  document.getElementById('pilot')?.scrollIntoView({ behavior: 'smooth' })
                }}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 text-white text-sm font-semibold transition-all"
              >
                <span>{lang === 'hi' ? 'फ्री पायलट शुरू करें' : 'Start Free Pilot'}</span>
                <ArrowRight className="w-4 h-4 text-orange-400" />
              </a>
            </div>
          </motion.div>

          {/* ── Right Column: Royal Blended Golden Ornate Video Frame (3D Scroll + Mouse Tilt) ── */}
          <motion.div
            style={{
              perspective: '1300px',
              rotateY: rightFrameRotY,
              scale: rightFrameScale,
              y: rightFrameY,
              transformStyle: 'preserve-3d',
            }}
            className="lg:col-span-5 flex flex-col items-center"
          >
            <div
              onMouseMove={handleFrameMouseMove}
              onMouseLeave={() => setFrameTilt({ rx: 0, ry: 0 })}
              style={{
                transformStyle: 'preserve-3d',
                transform: `rotateX(${frameTilt.rx}deg) rotateY(${frameTilt.ry}deg)`,
                transition: 'transform 0.25s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
              className="relative w-full max-w-[270px] sm:max-w-[288px] flex flex-col items-center"
            >
              {/* Warm Ambient Gold Halo Blended Smoothly Into Dark Canvas */}
              <div
                className="absolute inset-x-2 inset-y-8 rounded-[3rem] bg-[radial-gradient(ellipse_at_center,rgba(245,158,11,0.28)_0%,rgba(234,88,12,0.12)_48%,transparent_76%)] blur-2xl pointer-events-none"
                aria-hidden="true"
              />

              {/* Top Ornate Golden Filigree Crown */}
              <div className="relative z-20 w-full flex justify-center">
                <OrnateGoldCrest />
              </div>

              {/* Brushed Metallic Gold Double-Bevel Frame */}
              <div className="relative z-10 w-full rounded-[26px] p-[2.5px] bg-gradient-to-br from-[#FEF08A] via-[#D97706] to-[#78350F] shadow-[0_0_55px_rgba(245,158,11,0.22),0_25px_50px_rgba(0,0,0,0.85)]">
                {/* Dark Velvet Inner Bevel + Fine Gold Inner Line */}
                <div className="relative rounded-[23.5px] p-2 bg-gradient-to-b from-[#17120b] via-[#0e0b08] to-[#17120b] border border-amber-300/20">
                  {/* Subtle Gold Corner Brackets */}
                  <span className="pointer-events-none absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-amber-300/75 rounded-tl-md z-20" />
                  <span className="pointer-events-none absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-amber-300/75 rounded-tr-md z-20" />
                  <span className="pointer-events-none absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 border-amber-300/75 rounded-bl-md z-20" />
                  <span className="pointer-events-none absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-amber-300/75 rounded-br-md z-20" />

                  <div className="relative aspect-[9/16] w-full rounded-[17px] overflow-hidden bg-[#090705] ring-1 ring-amber-400/25">
                    {resolved.type === 'iframe' ? (
                      <iframe
                        src={resolved.src}
                        title={activeVideo.title}
                        className="w-full h-full border-0"
                        allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
                        allowFullScreen
                      />
                    ) : (
                      <>
                        <video
                          ref={videoRef}
                          key={resolved.src}
                          src={resolved.src}
                          poster={resolved.poster || undefined}
                          playsInline
                          preload="metadata"
                          controls={isPlaying}
                          onPlay={() => setIsPlaying(true)}
                          onPause={() => setIsPlaying(false)}
                          onEnded={() => setIsPlaying(false)}
                          className="w-full h-full object-cover"
                        />

                        {/* Soft Edge Vignette Blending Video Into Golden Frame */}
                        {!isPlaying && (
                          <div
                            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_58%,rgba(10,7,4,0.68)_100%)]"
                            aria-hidden="true"
                          />
                        )}

                        {/* Initial Center Play Overlay (guarantees unmuted crystal-clear audio on tap) */}
                        {!isPlaying && (
                          <button
                            type="button"
                            onClick={handlePlayWithSound}
                            aria-label={lang === 'hi' ? 'वीडियो चलाएं' : 'Play walkthrough video'}
                            className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/25 flex flex-col items-center justify-center gap-3 group cursor-pointer transition"
                          >
                            <span className="w-16 h-16 rounded-full bg-gradient-to-br from-amber-300 via-amber-500 to-orange-600 group-hover:scale-105 text-[#1a0e02] flex items-center justify-center shadow-[0_0_32px_rgba(245,158,11,0.55)] ring-2 ring-amber-200/60 transition-all">
                              <Play className="w-7 h-7 fill-current ml-0.5" />
                            </span>
                            <span className="px-3.5 py-1.5 rounded-full bg-black/75 backdrop-blur-md border border-amber-400/35 text-amber-100 text-xs font-semibold inline-flex items-center gap-1.5 shadow-lg">
                              <Volume2 className="w-3.5 h-3.5 text-amber-400" />
                              <span>
                                {lang === 'hi' ? 'आवाज़ के साथ चलाएं' : 'Tap to Play with Audio'}
                              </span>
                            </span>
                          </button>
                        )}

                        {/* Quick Mute / Unmute floating pill while playing */}
                        {isPlaying && (
                          <button
                            type="button"
                            onClick={handleToggleMute}
                            aria-label={isMuted ? 'Unmute video' : 'Mute video'}
                            className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-black/65 hover:bg-black/85 backdrop-blur-md border border-amber-400/35 text-white flex items-center justify-center transition cursor-pointer"
                          >
                            {isMuted ? (
                              <VolumeX className="w-4 h-4 text-rose-400" />
                            ) : (
                              <Volume2 className="w-4 h-4 text-amber-400" />
                            )}
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Bottom Ornate Golden Filigree Crest (Mirrored) */}
              <div className="relative z-20 w-full flex justify-center">
                <OrnateGoldCrest flip />
              </div>

              <p className="text-center text-xs text-amber-200/60 mt-2.5 font-medium tracking-wide">
                {lang === 'hi' ? activeVideo.titleHi : activeVideo.title} · {activeVideo.duration}
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
