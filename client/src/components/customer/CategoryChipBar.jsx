import React, { useState, useRef, useEffect, useCallback, useLayoutEffect, useMemo } from 'react'
import {
  Coffee,
  Soup,
  UtensilsCrossed,
  Wheat,
  Pizza,
  IceCreamCone,
  Utensils,
} from 'lucide-react'
import BottomSheet from '../ui/BottomSheet'

export function CategoryIcon({ name = '', className = 'w-3.5 h-3.5', style }) {
  const c = (name || '').toLowerCase()
  if (
    c.includes('drink') ||
    c.includes('coffee') ||
    c.includes('chai') ||
    c.includes('tea') ||
    c.includes('beverage')
  ) {
    return <Coffee className={className} style={style} />
  }
  if (c.includes('starter') || c.includes('snack') || c.includes('appetizer')) {
    return <Soup className={className} style={style} />
  }
  if (c.includes('curry') || c.includes('sabzi') || c.includes('dal') || c.includes('main')) {
    return <UtensilsCrossed className={className} style={style} />
  }
  if (c.includes('roti') || c.includes('bread') || c.includes('naan') || c.includes('paratha')) {
    return <Wheat className={className} style={style} />
  }
  if (c.includes('fast') || c.includes('street') || c.includes('pizza') || c.includes('burger')) {
    return <Pizza className={className} style={style} />
  }
  if (c.includes('dessert') || c.includes('sweet') || c.includes('shake') || c.includes('ice')) {
    return <IceCreamCone className={className} style={style} />
  }
  if (c.includes('rice') || c.includes('biryani')) {
    return <Utensils className={className} style={style} />
  }
  return <UtensilsCrossed className={className} style={style} />
}

export default function CategoryChipBar({
  categories = [],
  selectedCategory = 'all',
  onSelectCategory,
  headerHeight = 110,
  lang = 'en',
  loc,
  hasCart = false,
  isDark = false,
}) {
  const [isMenuSheetOpen, setIsMenuSheetOpen] = useState(false)

  const navRef = useRef(null)
  const trackRef = useRef(null)
  const pillRef = useRef(null)
  const flipRafRef = useRef(null)
  const itemRefs = useRef(new Map())
  const rafRef = useRef(null)
  const justDraggedRef = useRef(false)
  const dragCleanupRef = useRef(null)

  const [ready, setReady] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [liveActiveId, setLiveActiveId] = useState(selectedCategory)
  const liveActiveIdRef = useRef(selectedCategory)

  // Persistent 3D flip direction ('left' | 'right' | null) without remounting DOM
  const [flipDir, setFlipDir] = useState(null)
  const [iconSpinDeg, setIconSpinDeg] = useState(0)
  const prevIdRef = useRef(selectedCategory)
  const selectedCategoryRef = useRef(selectedCategory)
  selectedCategoryRef.current = selectedCategory
  const onSelectCategoryRef = useRef(onSelectCategory)
  onSelectCategoryRef.current = onSelectCategory

  // Horizontal spring physics state kept in refs for smooth 60/120fps DOM updates
  const posRef = useRef({ x: 0, w: 96, targetX: 0, targetW: 96, vx: 0 })
  const dragRef = useRef({
    active: false,
    moved: false,
    startClientX: 0,
    startScrollLeft: 0,
    startPillX: 0,
    startPillW: 96,
    lastClientX: 0,
    lastTime: 0,
    velocity: 0,
  })

  const chipItems = useMemo(
    () => [
      {
        id: 'all',
        label: lang === 'hi' ? 'सभी व्यंजन' : 'All Items',
        name: 'all',
        count: null,
        isAll: true,
      },
      ...categories.map((cat) => ({
        id: cat.id,
        label: loc ? loc(cat.name, cat.nameHi) : cat.name,
        name: cat.name,
        count: cat.items?.length || 0,
        isAll: false,
      })),
    ],
    [categories, lang, loc]
  )

  const setItemRef = useCallback((id, el) => {
    if (el) {
      itemRefs.current.set(id, el)
    } else {
      itemRefs.current.delete(id)
    }
  }, [])

  const triggerFlip = useCallback((dir) => {
    if (flipRafRef.current) cancelAnimationFrame(flipRafRef.current)
    setFlipDir(null)
    flipRafRef.current = requestAnimationFrame(() => {
      setFlipDir(dir)
    })
  }, [])

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      if (flipRafRef.current) cancelAnimationFrame(flipRafRef.current)
      if (dragCleanupRef.current) dragCleanupRef.current()
    }
  }, [])

  // Measure all category chips relative to trackRef
  const measureItems = useCallback(() => {
    const trackEl = trackRef.current
    if (!trackEl) return []
    const rects = []
    for (const item of chipItems) {
      const el = itemRefs.current.get(item.id)
      if (!el) continue
      const left = el.offsetLeft
      const width = el.offsetWidth
      rects.push({
        id: item.id,
        left,
        width,
        center: left + width / 2,
      })
    }
    return rects
  }, [chipItems])

  const findNearestItem = useCallback(
    (centerX, rectsInput = null) => {
      const rects = rectsInput || measureItems()
      if (rects.length === 0) return null
      let best = rects[0]
      let bestDist = Math.abs(centerX - rects[0].center)
      for (let i = 1; i < rects.length; i++) {
        const d = Math.abs(centerX - rects[i].center)
        if (d < bestDist) {
          bestDist = d
          best = rects[i]
        }
      }
      return best
    },
    [measureItems]
  )

  const updateLiveIdAtX = useCallback(
    (pillX, pillW, rectsInput = null) => {
      const hit = findNearestItem(pillX + pillW / 2, rectsInput)
      if (hit && hit.id !== liveActiveIdRef.current) {
        liveActiveIdRef.current = hit.id
        setLiveActiveId(hit.id)
      }
      return hit
    },
    [findNearestItem]
  )

  const applyPillTransform = useCallback((x, w, stretchX = 1, stretchY = 1) => {
    const pillEl = pillRef.current
    if (!pillEl) return
    pillEl.style.width = `${w}px`
    pillEl.style.transform = `translate3d(${x}px, 0, 0) scale(${stretchX}, ${stretchY})`
  }, [])

  const scrollChipIntoView = useCallback((rect) => {
    const navEl = navRef.current
    if (!navEl || !rect) return
    const targetScroll = Math.max(0, rect.left - (navEl.clientWidth - rect.width) / 2)
    navEl.scrollTo({ left: targetScroll, behavior: 'smooth' })
  }, [])

  // Spring physics animation toward targetX/targetW
  const startSpringTo = useCallback(
    (targetX, targetW, notifyLand = false) => {
      posRef.current.targetX = targetX
      posRef.current.targetW = targetW

      if (rafRef.current) cancelAnimationFrame(rafRef.current)

      let prevTime = performance.now()
      const step = (now) => {
        if (dragRef.current.active) return
        const dt = Math.min(0.032, (now - prevTime) / 1000) || 0.016
        prevTime = now

        const st = posRef.current
        const stiffness = 360
        const damping = 24
        const dx = st.targetX - st.x
        const ax = stiffness * dx - damping * st.vx
        st.vx += ax * dt
        st.x += st.vx * dt
        st.w += (st.targetW - st.w) * Math.min(1, dt * 18)

        const speed = Math.abs(st.vx)
        const sx = 1 + Math.min(0.12, speed / 2800)
        const sy = 1 - Math.min(0.05, speed / 6400)

        applyPillTransform(st.x, st.w, sx, sy)
        updateLiveIdAtX(st.x, st.w)

        if (Math.abs(dx) < 0.45 && Math.abs(st.vx) < 8) {
          st.x = st.targetX
          st.w = st.targetW
          st.vx = 0
          applyPillTransform(st.x, st.w, 1, 1)
          updateLiveIdAtX(st.x, st.w)
          rafRef.current = null
          if (notifyLand) {
            setIconSpinDeg((d) => d + 360)
          }
          return
        }

        rafRef.current = requestAnimationFrame(step)
      }

      rafRef.current = requestAnimationFrame(step)
    },
    [applyPillTransform, updateLiveIdAtX]
  )

  // Sync glass pill position when selectedCategory, language, or categories change
  useLayoutEffect(() => {
    const rects = measureItems()
    const target = rects.find((r) => r.id === selectedCategory) || rects[0]
    if (!target) return

    if (!ready) {
      posRef.current.x = target.left
      posRef.current.w = target.width
      posRef.current.targetX = target.left
      posRef.current.targetW = target.width
      applyPillTransform(target.left, target.width, 1, 1)
      liveActiveIdRef.current = target.id
      setLiveActiveId(target.id)
      setReady(true)
      prevIdRef.current = selectedCategory
      return
    }

    const prevRect = rects.find((r) => r.id === prevIdRef.current)
    const dir = prevRect && target.left < prevRect.left ? 'left' : 'right'
    const changed = prevIdRef.current !== selectedCategory
    prevIdRef.current = selectedCategory

    if (changed) {
      triggerFlip(dir)
      scrollChipIntoView(target)
      startSpringTo(target.left, target.width, true)
    } else if (!dragRef.current.active) {
      posRef.current.x = target.left
      posRef.current.w = target.width
      applyPillTransform(target.left, target.width, 1, 1)
    }
  }, [
    selectedCategory,
    chipItems,
    ready,
    measureItems,
    applyPillTransform,
    startSpringTo,
    scrollChipIntoView,
    triggerFlip,
  ])

  // Start potential drag on window listeners without capturing pointer prematurely,
  // so native <button onClick> always fires on clicks/taps!
  const handlePointerDown = (e, clickedId = null) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    if (e.pointerType === 'touch' && clickedId && clickedId !== selectedCategory) {
      return
    }

    if (dragCleanupRef.current) {
      dragCleanupRef.current()
    }

    const rects = measureItems()
    const clickedRect = clickedId ? rects.find((r) => r.id === clickedId) : null
    const isActiveGrab = !clickedId || clickedId === selectedCategory
    const startX = isActiveGrab ? posRef.current.x : clickedRect?.left ?? posRef.current.x
    const startW = isActiveGrab ? posRef.current.w : clickedRect?.width ?? posRef.current.w

    dragRef.current = {
      active: true,
      moved: false,
      startClientX: e.clientX,
      startScrollLeft: navRef.current?.scrollLeft || 0,
      startPillX: startX,
      startPillW: startW,
      lastClientX: e.clientX,
      lastTime: performance.now(),
      velocity: 0,
    }

    const onWindowMove = (ev) => {
      const d = dragRef.current
      if (!d.active) return

      const navEl = navRef.current
      const scrollDelta = (navEl?.scrollLeft || 0) - d.startScrollLeft
      const deltaFromStart = ev.clientX - d.startClientX + scrollDelta

      if (!d.moved && Math.abs(ev.clientX - d.startClientX) < 6) return

      if (!d.moved) {
        d.moved = true
        justDraggedRef.current = true
        if (rafRef.current) {
          cancelAnimationFrame(rafRef.current)
          rafRef.current = null
        }
        setIsDragging(true)
        setFlipDir(null)
        posRef.current.x = d.startPillX
        posRef.current.w = d.startPillW
      }

      const currentRects = measureItems()
      if (currentRects.length === 0) return
      const minLeft = currentRects[0].left
      const maxRight =
        currentRects[currentRects.length - 1].left +
        currentRects[currentRects.length - 1].width

      const rawX = d.startPillX + deltaFromStart
      const nextX = Math.max(minLeft - 6, Math.min(maxRight - posRef.current.w + 6, rawX))

      const now = performance.now()
      const dt = Math.max(4, now - d.lastTime)
      const instVel = ((ev.clientX - d.lastClientX) / dt) * 16
      d.velocity = d.velocity * 0.6 + instVel * 0.4
      d.lastClientX = ev.clientX
      d.lastTime = now

      // Morph pill width smoothly toward the hovered chip
      const hit = updateLiveIdAtX(nextX, posRef.current.w, currentRects)
      if (hit) {
        posRef.current.w += (hit.width - posRef.current.w) * 0.28
      }

      const stretchX = 1 + Math.min(0.16, Math.abs(d.velocity) * 0.009)
      const stretchY = 1 - Math.min(0.06, Math.abs(d.velocity) * 0.003)

      posRef.current.x = nextX
      applyPillTransform(nextX, posRef.current.w, stretchX, stretchY)

      if (navEl) {
        const navRect = navEl.getBoundingClientRect()
        if (ev.clientX > navRect.right - 34) {
          navEl.scrollLeft += 8
        } else if (ev.clientX < navRect.left + 34) {
          navEl.scrollLeft -= 8
        }
      }
    }

    const onWindowUp = () => {
      cleanup()
      const d = dragRef.current
      if (!d.active) return
      d.active = false

      if (!d.moved) {
        setIsDragging(false)
        return
      }

      setIsDragging(false)
      setTimeout(() => {
        justDraggedRef.current = false
      }, 80)

      const hit = findNearestItem(posRef.current.x + posRef.current.w / 2)
      if (hit) {
        if (hit.id !== selectedCategoryRef.current) {
          onSelectCategoryRef.current?.(hit.id)
        } else {
          triggerFlip(d.velocity < 0 ? 'left' : 'right')
          scrollChipIntoView(hit)
          startSpringTo(hit.left, hit.width, true)
        }
      }
    }

    const cleanup = () => {
      window.removeEventListener('pointermove', onWindowMove)
      window.removeEventListener('pointerup', onWindowUp)
      window.removeEventListener('pointercancel', onWindowUp)
      dragCleanupRef.current = null
    }

    dragCleanupRef.current = cleanup
    window.addEventListener('pointermove', onWindowMove)
    window.addEventListener('pointerup', onWindowUp)
    window.addEventListener('pointercancel', onWindowUp)
  }

  const handleChipClick = (catId) => {
    if (justDraggedRef.current) return
    if (catId !== selectedCategory) {
      onSelectCategory?.(catId)
    } else {
      triggerFlip('right')
      startSpringTo(posRef.current.targetX, posRef.current.targetW, true)
    }
  }

  const handleSheetCategoryClick = (catId) => {
    setIsMenuSheetOpen(false)
    setTimeout(() => {
      onSelectCategory?.(catId)
    }, 50)
  }

  return (
    <>
      {/* ── Sticky Frosted Glass Category Slider Bar (No shake) ── */}
      <nav
        ref={navRef}
        style={{ top: `${headerHeight}px` }}
        className={`sticky z-20 px-4 py-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden select-none transition-colors ${
          isDark ? 'customer-glass-bar-dark' : 'customer-glass-bar'
        }`}
        aria-label="Category Navigation"
      >
        <div ref={trackRef} className="relative flex items-center gap-2 w-max">
          {/* ── Floating 3D Liquid Glass Sliding Pill ── */}
          <div
            ref={pillRef}
            onPointerDown={(e) => {
              e.stopPropagation()
              handlePointerDown(e, null)
            }}
            style={{
              opacity: ready ? 1 : 0,
              transformOrigin: 'center center',
              willChange: 'transform, width',
            }}
            className={`absolute left-0 top-0 bottom-0 z-20 rounded-full touch-none transition-opacity duration-150 ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
            title="Drag liquid lens between categories"
            aria-hidden="true"
          >
            {/* Persistent inner glass lens (never unmounts, flips smoothly on class toggle) */}
            <div
              onAnimationEnd={() => setFlipDir(null)}
              className={`w-full h-full rounded-full relative overflow-hidden ${
                flipDir === 'left'
                  ? 'animate-glass-flip-left'
                  : flipDir === 'right'
                  ? 'animate-glass-flip-right'
                  : ''
              }`}
              style={{
                background: isDragging
                  ? isDark
                    ? 'linear-gradient(135deg, rgba(251, 146, 60, 0.36) 0%, rgba(249, 115, 22, 0.2) 55%, rgba(255, 255, 255, 0.14) 100%)'
                    : 'linear-gradient(135deg, rgba(255, 255, 255, 0.92) 0%, rgba(255, 237, 213, 0.78) 55%, rgba(249, 115, 22, 0.24) 100%)'
                  : isDark
                  ? 'linear-gradient(135deg, rgba(249, 115, 22, 0.3) 0%, rgba(249, 115, 22, 0.14) 60%, rgba(255, 255, 255, 0.08) 100%)'
                  : 'linear-gradient(135deg, rgba(255, 255, 255, 0.94) 0%, rgba(255, 247, 237, 0.86) 60%, rgba(254, 215, 170, 0.55) 100%)',
                backdropFilter: isDragging
                  ? 'blur(16px) saturate(190%)'
                  : 'blur(12px) saturate(160%)',
                WebkitBackdropFilter: isDragging
                  ? 'blur(16px) saturate(190%)'
                  : 'blur(12px) saturate(160%)',
                border: isDark
                  ? '1px solid rgba(251, 146, 60, 0.45)'
                  : '1px solid rgba(249, 115, 22, 0.42)',
                boxShadow: isDragging
                  ? isDark
                    ? '0 10px 26px -4px rgba(249, 115, 22, 0.42), inset 0 1px 1px rgba(255, 255, 255, 0.35)'
                    : '0 10px 26px -4px rgba(249, 115, 22, 0.34), inset 0 1px 2px rgba(255, 255, 255, 0.95)'
                  : isDark
                  ? '0 4px 14px -2px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.2)'
                  : '0 4px 14px -2px rgba(249, 115, 22, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
              }}
            >
              {/* Refractive liquid specular highlight */}
              <div
                className="absolute inset-x-3 top-0.5 h-[2px] rounded-full pointer-events-none"
                style={{
                  background:
                    'linear-gradient(90deg, transparent, rgba(255,255,255,0.98), transparent)',
                }}
              />
            </div>
          </div>

          {/* ── Category Buttons (Native onClick + Smooth Liquid Glide & Flip) ── */}
          {chipItems.map((item) => {
            const isLit = liveActiveId === item.id
            const isSelected = selectedCategory === item.id

            return (
              <button
                key={item.id}
                ref={(el) => setItemRef(item.id, el)}
                type="button"
                onPointerDown={(e) => handlePointerDown(e, item.id)}
                onClick={() => handleChipClick(item.id)}
                style={{ WebkitTapHighlightColor: 'transparent' }}
                className={`relative z-30 min-h-[40px] px-3.5 rounded-full text-xs font-black whitespace-nowrap shrink-0 transition-colors duration-100 flex items-center gap-1.5 border ${
                  isSelected ? 'touch-none cursor-grab' : 'cursor-pointer'
                } ${
                  isLit
                    ? isDark
                      ? 'text-orange-300 border-transparent'
                      : 'text-orange-600 border-transparent'
                    : isDark
                    ? 'text-slate-300 hover:text-white bg-white/8 border-white/10'
                    : 'text-stone-700 hover:text-stone-900 bg-white/55 border-stone-200/75'
                }`}
              >
                <CategoryIcon
                  name={item.name}
                  className={`w-3.5 h-3.5 shrink-0 transition-colors duration-100 ${
                    isLit
                      ? isDark
                        ? 'text-orange-300'
                        : 'text-orange-600'
                      : isDark
                      ? 'text-slate-400'
                      : 'text-stone-500'
                  }`}
                  style={
                    item.isAll
                      ? {
                          transform: `rotate(${iconSpinDeg}deg)`,
                          transition: 'transform 0.72s cubic-bezier(0.22, 1, 0.36, 1)',
                        }
                      : undefined
                  }
                />
                <span>{item.label}</span>
                {item.count !== null && (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold tabular-nums transition-colors duration-100 ${
                      isLit
                        ? isDark
                          ? 'bg-orange-400/20 text-orange-200'
                          : 'bg-orange-500/15 text-orange-700'
                        : isDark
                        ? 'bg-white/10 text-slate-300'
                        : 'bg-stone-200/70 text-stone-600'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </nav>

      {/* ── Floating "Menu" Button (Aligned inside mobile view above Cart Bar) ── */}
      <div
        className={`fixed inset-x-0 z-30 pointer-events-none transition-all duration-200 ${
          hasCart ? 'bottom-[88px] sm:bottom-[104px]' : 'bottom-5 sm:bottom-8'
        }`}
      >
        <div className="max-w-[430px] mx-auto px-4 flex justify-end">
          <button
            type="button"
            onClick={() => setIsMenuSheetOpen(true)}
            className="pointer-events-auto min-h-[44px] px-4 py-2.5 bg-stone-900/95 hover:bg-stone-800 text-amber-300 rounded-full shadow-xl shadow-stone-900/30 border border-amber-500/30 flex items-center gap-2 cursor-pointer transition-transform active:scale-95 select-none"
            aria-label={lang === 'hi' ? 'मेनू श्रेणियां' : 'Menu categories'}
          >
            <svg
              className="w-4 h-4 text-amber-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
              />
            </svg>
            <span className="text-xs font-black tracking-wider uppercase text-white">
              {lang === 'hi' ? 'मेनू' : 'Menu'}
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
          </button>
        </div>
      </div>

      {/* ── Category Quick Jump Bottom Sheet ── */}
      <BottomSheet
        isOpen={isMenuSheetOpen}
        onClose={() => setIsMenuSheetOpen(false)}
        title={lang === 'hi' ? 'मेनू श्रेणियां' : 'Menu Categories'}
        subtitle={
          lang === 'hi'
            ? 'किसी भी श्रेणी पर टैप करके तुरंत वहां पहुंचें'
            : 'Tap any section to jump directly'
        }
      >
        <div className="space-y-1.5 pb-4">
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat.id
            const itemCount = cat.items?.length || 0

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleSheetCategoryClick(cat.id)}
                className={`w-full p-3.5 rounded-2xl flex items-center justify-between text-left transition-colors cursor-pointer border ${
                  isSelected
                    ? 'bg-orange-50 border-orange-200 text-orange-950 font-black'
                    : 'bg-white hover:bg-stone-50 border-stone-200/80 text-stone-800 font-bold'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-stone-100 text-stone-700 flex items-center justify-center shrink-0">
                    <CategoryIcon name={cat.name} className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-sm block">
                      {loc ? loc(cat.name, cat.nameHi) : cat.name}
                    </span>
                    <span className="text-[11px] text-stone-400 font-normal">
                      {itemCount}{' '}
                      {lang === 'hi'
                        ? 'व्यंजन'
                        : itemCount === 1
                        ? 'item'
                        : 'items'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {isSelected && <span className="w-2 h-2 rounded-full bg-orange-500" />}
                  <span className="text-stone-400 text-xs">→</span>
                </div>
              </button>
            )
          })}
        </div>
      </BottomSheet>
    </>
  )
}
