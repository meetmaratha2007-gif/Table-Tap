import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { RotateCw } from 'lucide-react'

/**
 * Interactive 3D Flip Card with smooth perspective flip (hover on desktop, tap on mobile/desktop)
 * and 3D scroll-in entrance animation.
 */
export default function FlipCard3D({
  front,
  back,
  index = 0,
  minHeightClass = 'min-h-[250px]',
  className = '',
  flipHint = 'Flip',
}) {
  const [isFlipped, setIsFlipped] = useState(false)
  const [isHovered, setIsHovered] = useState(false)

  const flipped = isFlipped || isHovered

  return (
    <motion.div
      initial={{ opacity: 0, y: 36, rotateX: 18, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: 0.58,
        delay: Math.min(index * 0.06, 0.36),
        ease: [0.22, 1, 0.36, 1],
      }}
      style={{ perspective: '1200px' }}
      className={`w-full ${minHeightClass} ${className}`}
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') setIsHovered(true)
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') setIsHovered(false)
      }}
      onClick={() => setIsFlipped((prev) => !prev)}
      role="button"
      tabIndex={0}
      aria-pressed={flipped}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          setIsFlipped((prev) => !prev)
        }
      }}
    >
      <div
        style={{
          transformStyle: 'preserve-3d',
          WebkitTransformStyle: 'preserve-3d',
          transform: flipped ? 'rotateY(180deg) scale(1.02)' : 'rotateY(0deg) scale(1)',
          transition: 'transform 0.65s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className={`relative w-full h-full ${minHeightClass} cursor-pointer select-none`}
      >
        {/* ── Front Face ── */}
        <div
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(0deg) translateZ(1px)',
          }}
          className="absolute inset-0 rounded-2xl bg-gradient-to-b from-white/[0.06] to-white/[0.02] border border-white/10 hover:border-orange-500/40 p-6 flex flex-col justify-between shadow-[0_18px_40px_rgba(0,0,0,0.45)] overflow-hidden"
        >
          <div className="pointer-events-none absolute -top-12 -right-12 w-32 h-32 rounded-full bg-orange-500/10 blur-2xl" />
          <div className="relative z-10">{front}</div>
          <div className="relative z-10 pt-3 flex items-center justify-between text-[11px] text-white/35 font-medium">
            <span className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent mr-3" />
            <span className="inline-flex items-center gap-1 text-orange-400/75 shrink-0">
              <RotateCw className="w-3 h-3" />
              <span>{flipHint}</span>
            </span>
          </div>
        </div>

        {/* ── Back Face (Rotated 180deg in 3D) ── */}
        <div
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(180deg) translateZ(1px)',
          }}
          className="absolute inset-0 rounded-2xl bg-gradient-to-br from-[#231407] via-[#140e09] to-[#0c0c0c] border border-orange-500/50 p-6 flex flex-col justify-between shadow-[0_20px_50px_rgba(249,115,22,0.2)] overflow-hidden"
        >
          <div className="pointer-events-none absolute -bottom-10 -left-10 w-36 h-36 rounded-full bg-orange-500/20 blur-2xl" />
          <div className="relative z-10 h-full flex flex-col justify-between">{back}</div>
        </div>
      </div>
    </motion.div>
  )
}
