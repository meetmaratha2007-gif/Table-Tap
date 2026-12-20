import React, { useState, useRef, useEffect, useCallback, useLayoutEffect, useMemo } from 'react'
import { CategoryIcon } from '../customer/CategoryChipBar'

/**
 * Reusable frosted glass category bar with a draggable & clickable
 * 3D liquid-glass sliding lens pill. Automatically adapts to Admin Light/Dark mode.
 */
export default function GlassCategoryBar({
  categories = [],
  selectedId = 'all',
  onSelect,
  allLabel = 'All Dishes',
  totalCount = 0,
}) {
  const navRef = useRef(null)
  const trackRef = useRef(null)
  const pillRef = useRef(null)
  const flipRafRef = useRef(null)
  const itemRefs = useRef(new Map())
  const rafRef = useRef(null)
  const justDraggedRef = useRef(false)
  const dragCleanupRef = useRef(null)

  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined'
      ? Boolean(document.querySelector('.admin-shell-root.admin-dark'))
      : false
  )
  const [ready, setReady] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [liveActiveId, setLiveActiveId] = useState(selectedId)
  const liveActiveIdRef = useRef(selectedId)
  const [flipDir, setFlipDir] = useState(null)
  const [iconSpinDeg, setIconSpinDeg] = useState(0)

  const prevIdRef = useRef(selectedId)
  const selectedIdRef = useRef(selectedId)
  selectedIdRef.current = selectedId
  const onSelectRef = useRef(onSelect)
  onSelectRef.current = onSelect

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

  // Watch AdminLayout dark mode class changes live
  useEffect(() => {
    const shell = document.querySelector('.admin-shell-root')
    if (!shell) return undefined
    const update = () => setIsDark(shell.classList.contains('admin-dark'))
    update()
    const observer = new MutationObserver(update)
    observer.observe(shell, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])

  const chipItems = useMemo(
    () => [
      { id: 'all', label: allLabel, name: 'all', count: totalCount, isAll: true },
      ...categories.map((cat) => ({
        id: cat.id,
        label: cat.name,
        name: cat.name,
        count: cat.count ?? 0,
        isAll: false,
      })),
    ],
    [categories, allLabel, totalCount]
  )

  const setItemRef = useCallback((id, el) => {
    if (el) itemRefs.current.set(id, el)
    else itemRefs.current.delete(id)
  }, [])

  const triggerFlip = useCallback((dir) => {
    if (flipRafRef.current) cancelAnimationFrame(flipRafRef.current)
    setFlipDir(null)
    flipRafRef.current = requestAnimationFrame(() => setFlipDir(dir))
  }, [])

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      if (flipRafRef.current) cancelAnimationFrame(flipRafRef.current)
      if (dragCleanupRef.current) dragCleanupRef.current()
    }
  }, [])

  const measureItems = useCallback(() => {
    if (!trackRef.current) return []
    const rects = []
    for (const item of chipItems) {
      const el = itemRefs.current.get(item.id)
      if (!el) continue
      const left = el.offsetLeft
      const width = el.offsetWidth
      rects.push({ id: item.id, left, width, center: left + width / 2 })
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
        const dx = st.targetX - st.x
        const ax = 360 * dx - 24 * st.vx
        st.vx += ax * dt
        st.x += st.vx * dt
        st.w += (st.targetW - st.w) * Math.min(1, dt * 18)

        const speed = Math.abs(st.vx)
        const sx = 1 + Math.min(0.11, speed / 2800)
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
          if (notifyLand) setIconSpinDeg((d) => d + 360)
          return
        }
        rafRef.current = requestAnimationFrame(step)
      }
      rafRef.current = requestAnimationFrame(step)
    },
    [applyPillTransform, updateLiveIdAtX]
  )

  useLayoutEffect(() => {
    const rects = measureItems()
    const target = rects.find((r) => r.id === selectedId) || rects[0]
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
      prevIdRef.current = selectedId
      return
    }

    const prevRect = rects.find((r) => r.id === prevIdRef.current)
    const dir = prevRect && target.left < prevRect.left ? 'left' : 'right'
    const changed = prevIdRef.current !== selectedId
    prevIdRef.current = selectedId

    if (changed) {
      triggerFlip(dir)
      scrollChipIntoView(target)
      startSpringTo(target.left, target.width, true)
    } else if (!dragRef.current.active) {
      posRef.current.x = target.left
      posRef.current.w = target.width
      applyPillTransform(target.left, target.width, 1, 1)
    }
  }, [selectedId, chipItems, ready, measureItems, applyPillTransform, startSpringTo, scrollChipIntoView, triggerFlip])

  const handlePointerDown = (e, clickedId = null) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    if (e.pointerType === 'touch' && clickedId && clickedId !== selectedId) return
    if (dragCleanupRef.current) dragCleanupRef.current()

    const rects = measureItems()
    const clickedRect = clickedId ? rects.find((r) => r.id === clickedId) : null
    const isActiveGrab = !clickedId || clickedId === selectedId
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

      const nextX = Math.max(
        minLeft - 4,
        Math.min(maxRight - posRef.current.w + 4, d.startPillX + deltaFromStart)
      )

      const now = performance.now()
      const dt = Math.max(4, now - d.lastTime)
      const instVel = ((ev.clientX - d.lastClientX) / dt) * 16
      d.velocity = d.velocity * 0.6 + instVel * 0.4
      d.lastClientX = ev.clientX
      d.lastTime = now

      const hit = updateLiveIdAtX(nextX, posRef.current.w, currentRects)
      if (hit) posRef.current.w += (hit.width - posRef.current.w) * 0.28

      const stretchX = 1 + Math.min(0.15, Math.abs(d.velocity) * 0.009)
      const stretchY = 1 - Math.min(0.05, Math.abs(d.velocity) * 0.003)

      posRef.current.x = nextX
      applyPillTransform(nextX, posRef.current.w, stretchX, stretchY)

      if (navEl) {
        const navRect = navEl.getBoundingClientRect()
        if (ev.clientX > navRect.right - 34) navEl.scrollLeft += 8
        else if (ev.clientX < navRect.left + 34) navEl.scrollLeft -= 8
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
        if (hit.id !== selectedIdRef.current) {
          onSelectRef.current?.(hit.id)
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
    if (catId !== selectedId) {
      onSelect?.(catId)
    } else {
      triggerFlip('right')
      startSpringTo(posRef.current.targetX, posRef.current.targetW, true)
    }
  }

  return (
    <div
      className="relative rounded-2xl p-1.5 overflow-hidden transition-colors"
      style={{
        background: isDark
          ? 'linear-gradient(135deg, rgba(30, 41, 59, 0.72) 0%, rgba(15, 23, 42, 0.65) 100%)'
          : 'linear-gradient(135deg, rgba(255, 255, 255, 0.78) 0%, rgba(255, 250, 245, 0.68) 100%)',
        backdropFilter: 'blur(16px) saturate(165%)',
        WebkitBackdropFilter: 'blur(16px) saturate(165%)',
        border: isDark
          ? '1px solid rgba(148, 163, 184, 0.16)'
          : '1px solid rgba(255, 255, 255, 0.9)',
        boxShadow: isDark
          ? '0 8px 24px -8px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.08)'
          : '0 6px 20px -6px rgba(15, 23, 42, 0.08), 0 1px 3px rgba(15, 23, 42, 0.04), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
      }}
    >
      <nav
        ref={navRef}
        className="overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden select-none"
        aria-label="Dish category glass filter"
      >
        <div ref={trackRef} className="relative flex items-center gap-1.5 w-max">
          {/* Floating 3D Liquid Glass Sliding Pill */}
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
            className={`absolute left-0 top-0 bottom-0 z-10 rounded-xl touch-none transition-opacity duration-150 ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
            aria-hidden="true"
          >
            <div
              onAnimationEnd={() => setFlipDir(null)}
              className={`w-full h-full rounded-xl relative overflow-hidden ${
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
                    : 'linear-gradient(135deg, rgba(255, 255, 255, 0.96) 0%, rgba(255, 237, 213, 0.85) 55%, rgba(249, 115, 22, 0.22) 100%)'
                  : isDark
                  ? 'linear-gradient(135deg, rgba(249, 115, 22, 0.28) 0%, rgba(249, 115, 22, 0.14) 60%, rgba(255, 255, 255, 0.08) 100%)'
                  : 'linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgba(255, 247, 237, 0.9) 60%, rgba(254, 215, 170, 0.5) 100%)',
                backdropFilter: 'blur(14px) saturate(180%)',
                WebkitBackdropFilter: 'blur(14px) saturate(180%)',
                border: isDark
                  ? '1px solid rgba(251, 146, 60, 0.42)'
                  : '1px solid rgba(249, 115, 22, 0.35)',
                boxShadow: isDragging
                  ? isDark
                    ? '0 10px 24px -4px rgba(249, 115, 22, 0.4), inset 0 1px 1px rgba(255, 255, 255, 0.35)'
                    : '0 8px 20px -4px rgba(249, 115, 22, 0.28), inset 0 1px 2px rgba(255, 255, 255, 0.95)'
                  : isDark
                  ? '0 4px 12px -2px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.2)'
                  : '0 3px 10px -2px rgba(249, 115, 22, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
              }}
            >
              <div
                className="absolute inset-x-3 top-0.5 h-[2px] rounded-full pointer-events-none"
                style={{
                  background:
                    'linear-gradient(90deg, transparent, rgba(255,255,255,0.95), transparent)',
                }}
              />
            </div>
          </div>

          {chipItems.map((item) => {
            const isLit = liveActiveId === item.id
            const isSelected = selectedId === item.id

            return (
              <button
                key={item.id}
                ref={(el) => setItemRef(item.id, el)}
                type="button"
                onPointerDown={(e) => handlePointerDown(e, item.id)}
                onClick={() => handleChipClick(item.id)}
                style={{ WebkitTapHighlightColor: 'transparent' }}
                className={`relative z-20 h-9 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-100 flex items-center gap-1.5 ${
                  isSelected ? 'touch-none cursor-grab' : 'cursor-pointer'
                } ${
                  isLit
                    ? isDark
                      ? 'text-orange-300 font-bold'
                      : 'text-orange-600 font-bold'
                    : isDark
                    ? 'text-slate-300 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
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
                      : 'text-slate-400'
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
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold tabular-nums transition-colors duration-100 ${
                    isLit
                      ? isDark
                        ? 'bg-orange-400/20 text-orange-200'
                        : 'bg-orange-500/15 text-orange-700'
                      : isDark
                      ? 'bg-white/10 text-slate-300'
                      : 'bg-slate-200/70 text-slate-600'
                  }`}
                >
                  {item.count}
                </span>
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
