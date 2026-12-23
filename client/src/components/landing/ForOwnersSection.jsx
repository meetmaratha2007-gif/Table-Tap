import React, { useState, useRef } from 'react'
import { motion, useScroll, useTransform, useSpring } from 'framer-motion'
import { FileSpreadsheet } from 'lucide-react'
import { useLang } from '../../context/LangContext'

const tables = [
  { num: 1, status: 'Occupied' },
  { num: 2, status: 'Free' },
  { num: 3, status: 'Ordering' },
  { num: 4, status: 'Occupied' },
  { num: 5, status: 'Free' },
  { num: 6, status: 'Ordering' },
  { num: 7, status: 'Occupied' },
  { num: 8, status: 'Free' },
]

const statusColors = {
  Occupied: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  Free: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  Ordering: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
}

const statusDots = {
  Occupied: 'bg-orange-400',
  Free: 'bg-emerald-400',
  Ordering: 'bg-blue-400',
}

const CheckIcon = () => (
  <svg
    className="w-5 h-5 text-orange-400 shrink-0 mt-0.5"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2.5}
    aria-hidden="true"
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
  </svg>
)

const stats = [
  { label: 'Orders Today', value: '142' },
  { label: 'Revenue', value: '₹28,400' },
  { label: 'Commission', value: '₹0' },
]

export default function ForOwnersSection() {
  const { t } = useLang()
  const c = t.forOwners
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 })
  const sectionRef = useRef(null)

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  })
  const p = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.35 })
  const dashRotX = useTransform(p, [0, 0.45, 0.72, 1], [24, 0, 0, -6])
  const dashScale = useTransform(p, [0, 0.45, 0.72, 1], [0.88, 1, 1, 0.96])
  const dashY = useTransform(p, [0, 0.45, 1], [70, 0, -24])
  const bgY = useTransform(p, [0, 1], [-40, 50])

  const handleCardMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const nx = (e.clientX - rect.left) / rect.width - 0.5
    const ny = (e.clientY - rect.top) / rect.height - 0.5
    setTilt({ rx: -ny * 10, ry: nx * 12 })
  }

  return (
    <section
      id="for-owners"
      ref={sectionRef}
      className="relative py-16 sm:py-28 px-5 sm:px-6 lg:px-8 bg-[#070707] overflow-hidden border-t border-white/[0.04]"
      style={{ scrollMarginTop: '72px', perspective: '1400px' }}
    >
      {/* Background Parallax Studio Glow */}
      <motion.div style={{ y: bgY }} className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <img
          src="/landing/cafe-banner-3.webp"
          alt=""
          className="w-full h-full object-cover opacity-10"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#070707] via-[#070707]/80 to-[#070707]" />
        <div className="absolute top-1/2 -translate-y-1/2 left-0 w-[560px] h-[560px] bg-amber-500/8 blur-[140px] rounded-full" />
      </motion.div>

      <div className="relative max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
          {/* Left: text content */}
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
          >
            <span className="inline-block text-orange-400 text-sm font-semibold tracking-widest uppercase mb-4">
              {c.tag}
            </span>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-6 leading-tight">
              {c.heading}{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-amber-300">
                {c.headingAccent}
              </span>
            </h2>
            <p className="text-white/60 text-lg mb-8 leading-relaxed">
              {c.sub}
            </p>

            <ul className="flex flex-col gap-4">
              {c.bullets.map((text, i) => (
                <motion.li
                  key={i}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{ duration: 0.5, delay: i * 0.12, ease: 'easeOut' }}
                  className="flex items-start gap-3"
                >
                  <CheckIcon />
                  <span className="text-white/80 text-base">{text}</span>
                </motion.li>
              ))}
            </ul>
          </motion.div>

          {/* Right: Apple Keynote 3D Tilt-Up Live Dashboard Mock */}
          <motion.div
            style={{
              perspective: '1300px',
              rotateX: dashRotX,
              scale: dashScale,
              y: dashY,
              transformStyle: 'preserve-3d',
            }}
          >
            <div
              onMouseMove={handleCardMove}
              onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
              style={{
                transformStyle: 'preserve-3d',
                transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                transition: 'transform 0.25s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
              className="relative"
            >
              {/* Glow behind card */}
              <div className="absolute inset-0 bg-amber-500/18 blur-3xl rounded-3xl scale-95" aria-hidden="true" />

              {/* Dashboard card */}
              <div className="relative bg-gradient-to-b from-[#16120d] to-[#0e0c0a] border border-amber-400/25 rounded-3xl p-4 sm:p-6 shadow-[0_30px_90px_rgba(0,0,0,0.85)] transition-colors">
                {/* Card header */}
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-white font-semibold text-sm">TableTap Dashboard</p>
                      <span className="text-[10px] text-white/40 border border-white/10 rounded px-1.5 py-0.5 tracking-wide">
                        Sample data
                      </span>
                    </div>
                    <p className="text-white/40 text-xs mt-0.5">Live — Today</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-emerald-400 text-xs font-medium">Live</span>
                  </div>
                </div>

                {/* Stats row */}
                <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-5">
                  {stats.map((s) => (
                    <div
                      key={s.label}
                      className="bg-white/5 border border-white/5 rounded-xl p-2.5 sm:p-3 text-center"
                    >
                      <p className="text-orange-300 font-bold text-sm sm:text-lg leading-none tabular-nums">{s.value}</p>
                      <p className="text-white/40 text-[9px] sm:text-[10px] mt-1 leading-tight">{s.label}</p>
                    </div>
                  ))}
                </div>

                {/* Table grid */}
                <div className="mb-5">
                  <p className="text-white/50 text-xs font-semibold uppercase tracking-wider mb-2">
                    Tables
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {tables.map((t) => (
                      <div
                        key={t.num}
                        className={`flex flex-col items-center justify-center rounded-lg border px-2 py-2 text-center ${statusColors[t.status]}`}
                      >
                        <span className="text-white/60 text-[10px] font-medium">T{t.num}</span>
                        <div className="flex items-center gap-1 mt-0.5">
                          <span className={`w-1.5 h-1.5 rounded-full ${statusDots[t.status]}`} />
                          <span className="text-[9px] font-semibold">{t.status}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Live sync & CRM summary */}
                <div className="bg-gradient-to-br from-orange-500/10 to-amber-500/5 border border-orange-500/20 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <FileSpreadsheet className="w-4 h-4 text-orange-400 shrink-0" aria-hidden="true" />
                    <span className="text-orange-300 text-xs font-bold uppercase tracking-widest">
                      Auto-Sync &amp; CRM
                    </span>
                  </div>
                  <p className="text-white/80 text-xs leading-relaxed">
                    Synced{' '}
                    <span className="text-orange-300 font-semibold">142 orders</span> to Google Sheets.
                    Top dish:{' '}
                    <span className="text-white font-semibold">Butter Chicken</span>.
                    Repeat guest offers ready:{' '}
                    <span className="text-amber-300 font-semibold">4 customers</span>.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
