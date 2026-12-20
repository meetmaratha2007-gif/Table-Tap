import React, { useState, useRef, useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  QrCode,
  ChefHat,
  BellRing,
  Sparkles,
  ArrowRight,
} from 'lucide-react'
import { useLang } from '../../context/LangContext'
import { DEMO_VIDEOS, parseVideoSource } from '../../config/demoVideos'

const HIGHLIGHTS = {
  en: [
    {
      icon: QrCode,
      title: 'Instant Table QR Menu',
      desc: 'Guests scan and browse live dishes, photos, combos & offers without any app download.',
    },
    {
      icon: Sparkles,
      title: 'Custom Spice, Size & Allergies',
      desc: 'Every preference goes straight to the kitchen ticket cleanly — zero verbal confusion.',
    },
    {
      icon: ChefHat,
      title: 'Live Kitchen & Waiter Sync',
      desc: 'Real-time sound alerts, dish status updates, table bell requests, and Google Sheet sync.',
    },
  ],
  hi: [
    {
      icon: QrCode,
      title: 'तुरंत टेबल QR मेनू',
      desc: 'बिना किसी ऐप के ग्राहक तुरंत मेन्यू, फोटो, डील और ऑफर्स देख सकते हैं।',
    },
    {
      icon: Sparkles,
      title: 'तीखापन, साइज और एलर्जी चॉइस',
      desc: 'हर कस्टमाइजेशन साफ-साफ किचन टिकट पर दिखता है — गलत ऑर्डर की कोई गुंजाइश नहीं।',
    },
    {
      icon: BellRing,
      title: 'लाइव किचन, वेटर और बिलिंग सिंक',
      desc: 'तुरंत साउंड अलर्ट, वेटर कॉल, बिलिंग और गूगल शीट में ऑटो सेव।',
    },
  ],
}

function OrnateGoldCrest({ flip = false }) {
  return (
    <svg
      viewBox="0 0 420 96"
      fill="none"
      aria-hidden="true"
      className={`w-[88%] max-w-[300px] mx-auto select-none pointer-events-none drop-shadow-[0_4px_14px_rgba(245,158,11,0.35)] ${
        flip ? 'scale-y-[-1] -mt-1.5' : '-mb-1.5'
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

      {/* Center Crown Heart / Lotus Crest */}
      <path
        d="M210 18 C203 7, 188 10, 192 25 C195 34, 206 42, 210 49 C214 42, 225 34, 228 25 C232 10, 217 7, 210 18 Z"
        stroke="url(#tabletapGoldGrad)"
        strokeWidth="3.5"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="210" cy="59" r="3.2" fill="url(#tabletapGoldGrad)" />

      {/* Inner Symmetrical Swirls (Left & Right) */}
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

      {/* Secondary Outer Flourish Vines */}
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

      {/* Outer Trailing Scrolls */}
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

      {/* Accent Leaves & Dots */}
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
  const videoRef = useRef(null)

  const handleFrameMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const nx = (e.clientX - rect.left) / rect.width - 0.5
    const ny = (e.clientY - rect.top) / rect.height - 0.5
    setFrameTilt({ rx: -ny * 10, ry: nx * 12 })
  }

  const handleFrameMouseLeave = () => {
    setFrameTilt({ rx: 0, ry: 0 })
  }

  const activeVideo = DEMO_VIDEOS[activeIndex] || DEMO_VIDEOS[0]
  const resolved = useMemo(() => parseVideoSource(activeVideo?.url), [activeVideo?.url])
  const highlights = HIGHLIGHTS[lang === 'hi' ? 'hi' : 'en']

  const handlePlayWithSound = () => {
    const vid = videoRef.current
    if (!vid) return
    vid.muted = false
    vid.volume = 1
    setIsMuted(false)
    if (vid.paused) {
      vid.play().catch(() => {
        // Fallback if browser blocks unmuted programmatic play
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
      className="relative py-20 sm:py-24 px-4 sm:px-6 lg:px-8 bg-[#0d0d0d] overflow-hidden border-t border-white/[0.04]"
      style={{ scrollMarginTop: '64px' }}
    >
      {/* Subtle Ambient Glow */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute top-1/2 right-1/4 -translate-y-1/2 w-[520px] h-[520px] bg-orange-500/10 blur-[140px] rounded-full" />
        <div className="absolute bottom-0 left-1/4 w-[420px] h-[420px] bg-amber-500/5 blur-[130px] rounded-full" />
      </div>

      <div className="relative max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* ── Left Column: Explanation, Highlights & Video Switcher ── */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="lg:col-span-7 space-y-7"
          >
            <div className="space-y-4">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-500/12 border border-orange-500/30 text-orange-400 text-xs font-bold tracking-widest uppercase">
                <span className="w-2 h-2 rounded-full bg-orange-400 animate-pulse" />
                {lang === 'hi' ? activeVideo.badgeHi : activeVideo.badge}
              </span>

              <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-[1.12] tracking-tight">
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

              <p className="text-white/65 text-base sm:text-lg leading-relaxed max-w-xl">
                {lang === 'hi' ? activeVideo.descriptionHi : activeVideo.description}
              </p>
            </div>

            {/* Key Walkthrough Highlights with 3D Hover Tilt */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5" style={{ perspective: '1000px' }}>
              {highlights.map((item, i) => {
                const Icon = item.icon
                return (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 20, rotateX: 16 }}
                    whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
                    whileHover={{ y: -5, rotateX: 6, rotateY: -5, scale: 1.02 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.45, delay: i * 0.08 }}
                    style={{ transformStyle: 'preserve-3d' }}
                    className="rounded-2xl bg-white/[0.03] border border-white/[0.07] hover:border-orange-500/40 p-4 space-y-2 transition-colors shadow-lg shadow-black/40"
                  >
                    <div className="w-9 h-9 rounded-xl bg-orange-500/15 border border-orange-500/25 flex items-center justify-center text-orange-400">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="font-display font-bold text-white text-sm leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-white/55 text-xs leading-relaxed">{item.desc}</p>
                  </motion.div>
                )
              })}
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

          {/* ── Right Column: Royal Blended Golden Ornate Video Frame (3D Tilt) ── */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, rotateY: -12, y: 20 }}
            whileInView={{ opacity: 1, scale: 1, rotateY: 0, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            style={{ perspective: '1200px' }}
            className="lg:col-span-5 flex flex-col items-center"
          >
            <div
              onMouseMove={handleFrameMouseMove}
              onMouseLeave={handleFrameMouseLeave}
              style={{
                transformStyle: 'preserve-3d',
                transform: `rotateX(${frameTilt.rx}deg) rotateY(${frameTilt.ry}deg)`,
                transition: 'transform 0.25s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
              className="relative w-full max-w-[315px] sm:max-w-[340px] flex flex-col items-center"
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
