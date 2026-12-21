import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { resolveImageUrl } from '../../utils/imageUrl'

export const DEFAULT_BANNER_PATHS = [
  '/landing/cafe-banner.webp',
  '/landing/cafe-banner-2.webp',
  '/landing/cafe-banner-3.webp',
]

export default function CafeBannerCarousel({
  restaurant,
  heightClass = 'h-32',
  titleAs = 'h2',
  autoPlayMs = 3800,
  className = '',
}) {
  const slides = useMemo(() => {
    const rawList = Array.isArray(restaurant?.banners)
      ? restaurant.banners
      : Array.isArray(restaurant?.settings?.banners)
      ? restaurant.settings.banners
      : []

    return DEFAULT_BANNER_PATHS.map((fallbackPath, idx) => {
      const custom = String(rawList[idx] || '').trim()
      return {
        src: resolveImageUrl(custom || fallbackPath),
        fallback: fallbackPath,
      }
    })
  }, [restaurant?.banners, restaurant?.settings?.banners])

  const [activeIdx, setActiveIdx] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [dragDelta, setDragDelta] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const containerRef = useRef(null)
  const dragStartX = useRef(null)
  const dragStartY = useRef(null)
  const isHorizontalLock = useRef(false)

  const totalSlides = slides.length

  const goTo = useCallback(
    (next) => {
      if (totalSlides <= 1) return
      setActiveIdx(((next % totalSlides) + totalSlides) % totalSlides)
    },
    [totalSlides]
  )

  useEffect(() => {
    if (totalSlides <= 1 || isPaused || isDragging) return undefined
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % totalSlides)
    }, autoPlayMs)
    return () => clearInterval(timer)
  }, [totalSlides, isPaused, isDragging, autoPlayMs])

  const handleTouchStart = (e) => {
    if (totalSlides <= 1) return
    const touch = e.touches[0]
    dragStartX.current = touch.clientX
    dragStartY.current = touch.clientY
    isHorizontalLock.current = false
    setIsDragging(true)
    setDragDelta(0)
  }

  const handleTouchMove = (e) => {
    if (!isDragging || dragStartX.current === null) return
    const touch = e.touches[0]
    const dx = touch.clientX - dragStartX.current
    const dy = touch.clientY - dragStartY.current
    if (!isHorizontalLock.current) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
        isHorizontalLock.current = true
      } else if (Math.abs(dy) > 10) {
        setIsDragging(false)
        setDragDelta(0)
        dragStartX.current = null
        return
      }
    }
    if (isHorizontalLock.current) {
      setDragDelta(dx)
    }
  }

  const finishDrag = (dx) => {
    const width = containerRef.current?.offsetWidth || 320
    const threshold = Math.min(52, width * 0.16)
    if (dx <= -threshold) {
      goTo(activeIdx + 1)
    } else if (dx >= threshold) {
      goTo(activeIdx - 1)
    }
    setIsDragging(false)
    setDragDelta(0)
    dragStartX.current = null
    dragStartY.current = null
    isHorizontalLock.current = false
  }

  const handleTouchEnd = () => {
    if (!isDragging) return
    finishDrag(dragDelta)
  }

  const handleMouseDown = (e) => {
    if (totalSlides <= 1 || e.button !== 0) return
    dragStartX.current = e.clientX
    setIsDragging(true)
    setDragDelta(0)
  }

  const handleMouseMove = (e) => {
    if (!isDragging || dragStartX.current === null) return
    setDragDelta(e.clientX - dragStartX.current)
  }

  const handleMouseUp = () => {
    if (!isDragging) return
    finishDrag(dragDelta)
  }

  const handleMouseLeave = () => {
    setIsPaused(false)
    if (isDragging) finishDrag(dragDelta)
  }

  const TitleTag = titleAs

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={handleMouseLeave}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className={`relative ${heightClass} rounded-2xl overflow-hidden bg-slate-900 shadow-xs select-none cursor-grab active:cursor-grabbing ${className}`}
      aria-roledescription="carousel"
      aria-label={`${restaurant?.name || 'Cafe'} ambiance gallery`}
    >
      {/* Sliding Image Track */}
      <div
        className={`flex h-full w-full ${
          isDragging ? '' : 'transition-transform duration-500 ease-out'
        }`}
        style={{
          transform: `translate3d(calc(-${activeIdx * 100}% + ${dragDelta}px), 0, 0)`,
        }}
      >
        {slides.map((slide, idx) => (
          <div key={`${idx}-${slide.src}`} className="w-full h-full shrink-0 relative bg-slate-900">
            <img
              src={slide.src}
              alt={`${restaurant?.name || 'Cafe'} ambiance ${idx + 1}`}
              draggable={false}
              className="w-full h-full object-cover pointer-events-none"
              onError={(e) => {
                if (e.currentTarget.dataset.fallbackApplied) {
                  e.currentTarget.style.opacity = '0'
                } else {
                  e.currentTarget.dataset.fallbackApplied = '1'
                  e.currentTarget.src = slide.fallback
                }
              }}
            />
          </div>
        ))}
      </div>

      {/* Bottom Readability Gradient */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent pointer-events-none" />

      {/* Bottom Text + Slide Indicators */}
      <div className="absolute inset-x-0 bottom-0 p-3.5 flex items-end justify-between gap-3 pointer-events-none">
        <div className="min-w-0 text-white">
          <TitleTag className="font-bold text-base leading-tight truncate">
            {restaurant?.name || 'Demo Cafe'}
          </TitleTag>
          <p className="text-[11px] text-white/80 truncate mt-0.5">
            {restaurant?.address || restaurant?.city || 'Dine-in Digital Menu'}
          </p>
        </div>

        {totalSlides > 1 && (
          <div className="flex items-center gap-1.5 shrink-0 pb-0.5 pointer-events-auto">
            {slides.map((_, idx) => {
              const isCurrent = idx === activeIdx
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    goTo(idx)
                  }}
                  aria-label={`View banner ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                    isCurrent
                      ? 'w-4 bg-white shadow-xs'
                      : 'w-1.5 bg-white/45 hover:bg-white/75'
                  }`}
                />
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
