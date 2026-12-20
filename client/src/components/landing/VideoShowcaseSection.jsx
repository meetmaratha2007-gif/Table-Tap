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

export default function VideoShowcaseSection() {
  const { lang } = useLang()
  const [activeIndex, setActiveIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const videoRef = useRef(null)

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

            {/* Key Walkthrough Highlights */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {highlights.map((item, i) => {
                const Icon = item.icon
                return (
                  <div
                    key={i}
                    className="rounded-2xl bg-white/[0.03] border border-white/[0.07] hover:border-orange-500/30 p-4 space-y-2 transition-colors"
                  >
                    <div className="w-9 h-9 rounded-xl bg-orange-500/15 border border-orange-500/25 flex items-center justify-center text-orange-400">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="font-display font-bold text-white text-sm leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-white/55 text-xs leading-relaxed">{item.desc}</p>
                  </div>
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

          {/* ── Right Column: Sleek 9:16 Phone-Frame Video Player ── */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 20 }}
            whileInView={{ opacity: 1, scale: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.65, ease: 'easeOut' }}
            className="lg:col-span-5 flex flex-col items-center"
          >
            <div className="relative w-full max-w-[300px] sm:max-w-[320px]">
              {/* Glow ring behind phone */}
              <div
                className="absolute -inset-3 rounded-[2.6rem] bg-gradient-to-b from-orange-500/25 via-amber-500/10 to-transparent blur-2xl pointer-events-none"
                aria-hidden="true"
              />

              {/* Titanium Phone Frame */}
              <div className="relative rounded-[2.3rem] p-2.5 bg-gradient-to-b from-zinc-700/80 via-zinc-900 to-zinc-950 border border-white/15 shadow-2xl shadow-black/80">
                {/* Speaker Notch Bar */}
                <div className="w-20 h-1.5 rounded-full bg-zinc-700/70 mx-auto mb-2" />

                <div className="relative aspect-[9/16] w-full rounded-[1.75rem] overflow-hidden bg-black">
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

                      {/* Initial Center Play Overlay (guarantees unmuted crystal-clear audio on tap) */}
                      {!isPlaying && (
                        <button
                          type="button"
                          onClick={handlePlayWithSound}
                          aria-label={lang === 'hi' ? 'वीडियो चलाएं' : 'Play walkthrough video'}
                          className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/20 flex flex-col items-center justify-center gap-3 group cursor-pointer transition"
                        >
                          <span className="w-16 h-16 rounded-full bg-orange-500 group-hover:bg-orange-400 group-hover:scale-105 text-white flex items-center justify-center shadow-2xl shadow-orange-500/40 transition-all">
                            <Play className="w-7 h-7 fill-current ml-0.5" />
                          </span>
                          <span className="px-3.5 py-1.5 rounded-full bg-black/70 backdrop-blur-md border border-white/15 text-white text-xs font-semibold inline-flex items-center gap-1.5">
                            <Volume2 className="w-3.5 h-3.5 text-orange-400" />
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
                          className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-black/65 hover:bg-black/85 backdrop-blur-md border border-white/15 text-white flex items-center justify-center transition cursor-pointer"
                        >
                          {isMuted ? (
                            <VolumeX className="w-4 h-4 text-rose-400" />
                          ) : (
                            <Volume2 className="w-4 h-4 text-orange-400" />
                          )}
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>

              <p className="text-center text-xs text-white/45 mt-3 font-medium">
                {lang === 'hi' ? activeVideo.titleHi : activeVideo.title} · {activeVideo.duration}
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
