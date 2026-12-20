import React, { useRef, useState, useEffect, useCallback, useLayoutEffect } from 'react'
import { GripVertical } from 'lucide-react'

/**
 * Interactive 3D Glass Sidebar Navigation with:
 * - 3D glass tab that flips over onto the next tab
 * - Draggable liquid lens you can grab and slide between icons
 * - Sliding pill with live text/icon color switching as it passes over items
 * - Landing callback for compass spin & bar micro-shake
 */
export default function GlassSidebarNav({
  sections = [],
  collapsed = false,
  isDark = false,
  currentPath = '',
  onNavigate,
  onTabLand,
  compassDeg = 0,
}) {
  const listRef = useRef(null)
  const pillRef = useRef(null)
  const itemRefs = useRef(new Map())
  const rafRef = useRef(null)

  // Spring physics state kept in refs for 60/120fps DOM updates without React jitter
  const posRef = useRef({ y: 0, h: 42, targetY: 0, targetH: 42, vy: 0 })
  const dragRef = useRef({
    active: false,
    moved: false,
    startClientY: 0,
    startPillY: 0,
    lastClientY: 0,
    lastTime: 0,
    velocity: 0,
    originPath: '',
  })

  const [ready, setReady] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [liveActivePath, setLiveActivePath] = useState(currentPath)
  const liveActivePathRef = useRef(currentPath)

  // 3D flip animation trigger state
  const [flipState, setFlipState] = useState({ key: 0, dir: 'down' })
  const prevPathRef = useRef(currentPath)

  const setItemRef = useCallback((path, el) => {
    if (el) {
      itemRefs.current.set(path, el)
    } else {
      itemRefs.current.delete(path)
    }
  }, [])

  // Measure all nav items relative to listRef
  const measureItems = useCallback(() => {
    const listEl = listRef.current
    if (!listEl) return []
    const listRect = listEl.getBoundingClientRect()
    const rects = []
    for (const sec of sections) {
      for (const item of sec.items) {
        const el = itemRefs.current.get(item.path)
        if (!el) continue
        const r = el.getBoundingClientRect()
        rects.push({
          path: item.path,
          top: r.top - listRect.top,
          height: r.height,
          center: r.top - listRect.top + r.height / 2,
        })
      }
    }
    return rects
  }, [sections])

  const findNearestItem = useCallback(
    (centerY) => {
      const rects = measureItems()
      if (rects.length === 0) return null
      let best = rects[0]
      let bestDist = Math.abs(centerY - rects[0].center)
      for (let i = 1; i < rects.length; i++) {
        const d = Math.abs(centerY - rects[i].center)
        if (d < bestDist) {
          bestDist = d
          best = rects[i]
        }
      }
      return best
    },
    [measureItems]
  )

  const updateLivePathAtY = useCallback(
    (pillY, pillH) => {
      const hit = findNearestItem(pillY + pillH / 2)
      if (hit && hit.path !== liveActivePathRef.current) {
        liveActivePathRef.current = hit.path
        setLiveActivePath(hit.path)
      }
    },
    [findNearestItem]
  )

  const applyPillTransform = useCallback((y, h, stretchY = 1, stretchX = 1) => {
    const pillEl = pillRef.current
    if (!pillEl) return
    pillEl.style.height = `${h}px`
    pillEl.style.transform = `translate3d(0, ${y}px, 0) scale(${stretchX}, ${stretchY})`
  }, [])

  // Run smooth spring animation toward targetY/targetH when not dragging
  const startSpringTo = useCallback(
    (targetY, targetH, notifyLand = false) => {
      posRef.current.targetY = targetY
      posRef.current.targetH = targetH

      if (rafRef.current) cancelAnimationFrame(rafRef.current)

      let prevTime = performance.now()
      const step = (now) => {
        if (dragRef.current.active) return
        const dt = Math.min(0.032, (now - prevTime) / 1000) || 0.016
        prevTime = now

        const st = posRef.current
        const stiffness = 380
        const damping = 22
        const dy = st.targetY - st.y
        const ay = stiffness * dy - damping * st.vy
        st.vy += ay * dt
        st.y += st.vy * dt
        st.h += (st.targetH - st.h) * Math.min(1, dt * 18)

        // Subtle liquid stretch proportional to spring velocity
        const speed = Math.abs(st.vy)
        const sy = 1 + Math.min(0.14, speed / 2600)
        const sx = 1 - Math.min(0.05, speed / 6000)

        applyPillTransform(st.y, st.h, sy, sx)
        updateLivePathAtY(st.y, st.h)

        if (Math.abs(dy) < 0.45 && Math.abs(st.vy) < 8) {
          st.y = st.targetY
          st.h = st.targetH
          st.vy = 0
          applyPillTransform(st.y, st.h, 1, 1)
          updateLivePathAtY(st.y, st.h)
          rafRef.current = null
          if (notifyLand) {
            onTabLand?.()
          }
          return
        }

        rafRef.current = requestAnimationFrame(step)
      }

      rafRef.current = requestAnimationFrame(step)
    },
    [applyPillTransform, updateLivePathAtY, onTabLand]
  )

  // Sync pill position when route changes or sidebar collapses/expands
  useLayoutEffect(() => {
    const rects = measureItems()
    const target = rects.find((r) => r.path === currentPath) || rects[0]
    if (!target) return

    if (!ready) {
      posRef.current.y = target.top
      posRef.current.h = target.height
      posRef.current.targetY = target.top
      posRef.current.targetH = target.height
      applyPillTransform(target.top, target.height, 1, 1)
      liveActivePathRef.current = target.path
      setLiveActivePath(target.path)
      setReady(true)
      prevPathRef.current = currentPath
      return
    }

    const prevRect = rects.find((r) => r.path === prevPathRef.current)
    const dir = prevRect && target.top < prevRect.top ? 'up' : 'down'
    const routeChanged = prevPathRef.current !== currentPath
    prevPathRef.current = currentPath

    if (routeChanged) {
      setFlipState((s) => ({ key: s.key + 1, dir }))
      startSpringTo(target.top, target.height, true)
    } else {
      // Layout change (e.g. sidebar collapse toggle): snap cleanly
      posRef.current.y = target.top
      posRef.current.h = target.height
      applyPillTransform(target.top, target.height, 1, 1)
    }
  }, [currentPath, collapsed, sections, ready, measureItems, applyPillTransform, startSpringTo])

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [])

  // Pointer drag handlers for the draggable liquid lens
  const handlePointerDown = (e, clickedPath = null) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    const listEl = listRef.current
    if (!listEl) return

    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }

    const rects = measureItems()
    const clickedRect = clickedPath ? rects.find((r) => r.path === clickedPath) : null
    const startY = clickedRect ? clickedRect.top : posRef.current.y

    dragRef.current = {
      active: true,
      moved: false,
      startClientY: e.clientY,
      startPillY: startY,
      lastClientY: e.clientY,
      lastTime: performance.now(),
      velocity: 0,
      originPath: clickedPath || currentPath,
    }

    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {}
  }

  const handlePointerMove = (e) => {
    const d = dragRef.current
    if (!d.active) return

    const deltaFromStart = e.clientY - d.startClientY
    if (!d.moved && Math.abs(deltaFromStart) < 5) return

    if (!d.moved) {
      d.moved = true
      setIsDragging(true)
      posRef.current.y = d.startPillY
      applyPillTransform(d.startPillY, posRef.current.h, 1.05, 0.98)
    }

    const rects = measureItems()
    if (rects.length === 0) return
    const minTop = rects[0].top
    const maxTop = rects[rects.length - 1].top

    const nextY = Math.max(minTop - 6, Math.min(maxTop + 6, d.startPillY + deltaFromStart))

    const now = performance.now()
    const dt = Math.max(4, now - d.lastTime)
    const instVel = ((e.clientY - d.lastClientY) / dt) * 16
    d.velocity = d.velocity * 0.6 + instVel * 0.4
    d.lastClientY = e.clientY
    d.lastTime = now

    const stretchY = 1 + Math.min(0.22, Math.abs(d.velocity) * 0.012)
    const stretchX = 1 - Math.min(0.07, Math.abs(d.velocity) * 0.004)

    posRef.current.y = nextY
    applyPillTransform(nextY, posRef.current.h, stretchY, stretchX)
    updateLivePathAtY(nextY, posRef.current.h)
  }

  const handlePointerUp = (e, clickedPath = null) => {
    const d = dragRef.current
    if (!d.active) return
    d.active = false

    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {}

    if (!d.moved) {
      // Standard click on a tab
      setIsDragging(false)
      if (clickedPath && clickedPath !== currentPath) {
        onNavigate?.(clickedPath)
      }
      return
    }

    // Drop the dragged liquid lens onto the nearest tab
    setIsDragging(false)
    const hit = findNearestItem(posRef.current.y + posRef.current.h / 2)
    if (hit) {
      if (hit.path !== currentPath) {
        onNavigate?.(hit.path)
      } else {
        setFlipState((s) => ({ key: s.key + 1, dir: d.velocity < 0 ? 'up' : 'down' }))
        startSpringTo(hit.top, hit.height, true)
      }
    }
  }

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-3 py-4 select-none">
      <div
        ref={listRef}
        className="relative space-y-6"
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => handlePointerUp(e, null)}
        onPointerCancel={(e) => handlePointerUp(e, null)}
      >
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
            willChange: 'transform, height',
          }}
          className={`absolute left-0 right-0 top-0 z-20 rounded-xl touch-none transition-opacity duration-150 ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          title="Drag liquid lens between icons"
          aria-hidden="true"
        >
          {/* Inner 3D flipping glass lens */}
          <div
            key={flipState.key}
            className={`w-full h-full rounded-xl relative overflow-hidden ${
              flipState.key > 0
                ? flipState.dir === 'up'
                  ? 'animate-glass-flip-up'
                  : 'animate-glass-flip-down'
                : ''
            }`}
            style={{
              background: isDragging
                ? isDark
                  ? 'linear-gradient(135deg, rgba(251, 146, 60, 0.34) 0%, rgba(249, 115, 22, 0.18) 55%, rgba(255, 255, 255, 0.14) 100%)'
                  : 'linear-gradient(135deg, rgba(255, 255, 255, 0.85) 0%, rgba(255, 237, 213, 0.72) 55%, rgba(249, 115, 22, 0.2) 100%)'
                : isDark
                ? 'linear-gradient(135deg, rgba(249, 115, 22, 0.28) 0%, rgba(249, 115, 22, 0.12) 60%, rgba(255, 255, 255, 0.08) 100%)'
                : 'linear-gradient(135deg, rgba(255, 255, 255, 0.92) 0%, rgba(255, 247, 237, 0.82) 100%)',
              backdropFilter: isDragging ? 'blur(14px) saturate(190%)' : 'blur(10px) saturate(150%)',
              WebkitBackdropFilter: isDragging ? 'blur(14px) saturate(190%)' : 'blur(10px) saturate(150%)',
              border: isDark
                ? '1px solid rgba(251, 146, 60, 0.42)'
                : '1px solid rgba(249, 115, 22, 0.35)',
              boxShadow: isDragging
                ? isDark
                  ? '0 10px 28px -4px rgba(249, 115, 22, 0.45), inset 0 1px 1px rgba(255, 255, 255, 0.35)'
                  : '0 10px 26px -4px rgba(249, 115, 22, 0.28), inset 0 1px 2px rgba(255, 255, 255, 0.95)'
                : isDark
                ? '0 4px 14px -2px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.2)'
                : '0 4px 14px -2px rgba(249, 115, 22, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.9)',
            }}
          >
            {/* Refractive liquid specular highlight */}
            <div
              className="absolute inset-x-2 top-0.5 h-[2px] rounded-full pointer-events-none"
              style={{
                background: isDark
                  ? 'linear-gradient(90deg, transparent, rgba(255,255,255,0.45), transparent)'
                  : 'linear-gradient(90deg, transparent, rgba(255,255,255,0.95), transparent)',
              }}
            />
            {!collapsed && (
              <GripVertical
                className={`w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 transition-opacity ${
                  isDragging
                    ? 'opacity-90 text-orange-500'
                    : isDark
                    ? 'opacity-35 text-orange-300'
                    : 'opacity-40 text-orange-500'
                }`}
              />
            )}
          </div>
        </div>

        {/* ── Navigation Sections ── */}
        {sections.map((section) => (
          <div key={section.title}>
            {!collapsed && (
              <p
                className={`px-3 text-[10px] font-bold uppercase tracking-wider mb-1.5 ${
                  isDark ? 'text-slate-300/80' : 'text-slate-500'
                }`}
              >
                {section.title}
              </p>
            )}
            <nav className="space-y-1 relative z-30 pointer-events-none">
              {section.items.map((item) => {
                const Icon = item.icon
                const isLit = liveActivePath === item.path
                const isCompassItem = item.spinOnLand

                return (
                  <button
                    key={item.path}
                    ref={(el) => setItemRef(item.path, el)}
                    type="button"
                    title={collapsed ? item.label : undefined}
                    onPointerDown={(e) => handlePointerDown(e, item.path)}
                    onPointerUp={(e) => {
                      e.stopPropagation()
                      handlePointerUp(e, item.path)
                    }}
                    className={`pointer-events-auto w-full group flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-sm transition-colors duration-100 cursor-pointer touch-none ${
                      collapsed ? 'justify-center px-0' : 'pr-7'
                    } ${
                      isLit
                        ? isDark
                          ? 'text-orange-200 font-bold'
                          : 'text-orange-600 font-bold'
                        : isDark
                        ? 'text-slate-100 hover:text-white'
                        : 'text-slate-700 hover:text-slate-950'
                    }`}
                  >
                    <Icon
                      style={
                        isCompassItem
                          ? {
                              transform: `rotate(${compassDeg}deg)`,
                              transition: 'transform 0.7s cubic-bezier(0.22, 1, 0.36, 1)',
                            }
                          : undefined
                      }
                      className={`w-5 h-5 shrink-0 transition-colors duration-100 ${
                        isLit
                          ? isDark
                            ? 'text-orange-300'
                            : 'text-orange-600'
                          : isDark
                          ? 'text-slate-300 group-hover:text-white'
                          : 'text-slate-500 group-hover:text-slate-900'
                      }`}
                    />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </button>
                )
              })}
            </nav>
          </div>
        ))}
      </div>
    </div>
  )
}
