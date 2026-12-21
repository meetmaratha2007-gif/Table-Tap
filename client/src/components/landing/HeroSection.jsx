import React, { useRef, useState, useEffect, Suspense } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { PerspectiveCamera } from '@react-three/drei'
import { motion, useScroll, useTransform, useSpring } from 'framer-motion'
import * as THREE from 'three'
import { useLang } from '../../context/LangContext'

// ─── Reduced-motion / low-power detection ──────────────────────────────────────
const prefersReducedMotion =
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

const isLowPower =
  typeof navigator !== 'undefined' &&
  Boolean(navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2)

// ─── FloatingPhone ──────────────────────────────────────────────────────────────
// Upright, clearly visible, rotation clamped to ±25 degrees (no edge-on turning)
function FloatingPhone() {
  const groupRef = useRef()
  const timeRef = useRef(0)
  const MAX_Y_ROT = (25 * Math.PI) / 180 // ±25°

  useFrame((_, delta) => {
    if (!groupRef.current) return
    timeRef.current += delta
    const t = timeRef.current
    // Gentle floating
    groupRef.current.position.y = 0.25 + Math.sin(t * 0.8) * 0.12
    // Clamped Y rotation around upright axis
    groupRef.current.rotation.y = Math.sin(t * 0.45) * MAX_Y_ROT
    // Very subtle pitch tilt
    groupRef.current.rotation.x = Math.sin(t * 0.3) * 0.05
  })

  // Procedural QR pattern: 7x7 grid with finder pattern corners
  const qrPixels = []
  const qrMatrix = [
    [1, 1, 1, 1, 1, 0, 1, 1, 1],
    [1, 0, 0, 0, 1, 0, 1, 0, 1],
    [1, 0, 1, 0, 1, 0, 1, 1, 1],
    [1, 0, 0, 0, 1, 1, 0, 0, 0],
    [1, 1, 1, 1, 1, 0, 1, 0, 1],
    [0, 0, 0, 0, 0, 1, 0, 1, 0],
    [1, 1, 1, 1, 1, 0, 1, 1, 1],
    [1, 0, 0, 0, 1, 1, 0, 1, 0],
    [1, 1, 1, 1, 1, 0, 1, 0, 1],
  ]
  const cellSize = 0.034
  const offset = (qrMatrix.length - 1) / 2
  qrMatrix.forEach((row, r) =>
    row.forEach((cell, c) => {
      if (cell) {
        qrPixels.push([(c - offset) * cellSize, (offset - r) * cellSize])
      }
    })
  )

  return (
    <group ref={groupRef} position={[0.42, 0.25, 0]}>
      {/* Outer Phone Chassis */}
      <mesh castShadow>
        <boxGeometry args={[0.9, 1.82, 0.1]} />
        <meshStandardMaterial
          color="#181818"
          roughness={0.25}
          metalness={0.8}
        />
      </mesh>

      {/* Outer Bezel Accent Ring */}
      <mesh position={[0, 0, 0.051]}>
        <boxGeometry args={[0.82, 1.72, 0.005]} />
        <meshStandardMaterial color="#0c0c0c" roughness={0.2} metalness={0.4} />
      </mesh>

      {/* Screen Surface (Warm luminous white/amber) */}
      <mesh position={[0, 0.02, 0.057]}>
        <boxGeometry args={[0.74, 1.54, 0.004]} />
        <meshStandardMaterial
          color="#fffdf5"
          emissive="#ffa028"
          emissiveIntensity={0.28}
          roughness={0.1}
          metalness={0.05}
        />
      </mesh>

      {/* App Header on Phone Screen: "TableTap" */}
      <mesh position={[0, 0.62, 0.061]}>
        <boxGeometry args={[0.44, 0.06, 0.002]} />
        <meshStandardMaterial color="#f97316" emissive="#f97316" emissiveIntensity={0.8} />
      </mesh>

      {/* QR Code Background Box (High contrast crisp white) */}
      <mesh position={[0, 0.18, 0.06]}>
        <boxGeometry args={[0.42, 0.42, 0.002]} />
        <meshStandardMaterial color="#ffffff" roughness={0.1} />
      </mesh>

      {/* QR Code Pixels (Deep black modules, clearly readable) */}
      {qrPixels.map(([x, y], i) => (
        <mesh key={i} position={[x, y + 0.18, 0.063]}>
          <boxGeometry args={[cellSize * 0.92, cellSize * 0.92, 0.003]} />
          <meshStandardMaterial color="#0a0a0a" roughness={0.3} />
        </mesh>
      ))}

      {/* "SCAN TO ORDER • TABLE 04" Pill Button on Phone */}
      <mesh position={[0, -0.16, 0.061]}>
        <boxGeometry args={[0.48, 0.09, 0.003]} />
        <meshStandardMaterial color="#f97316" emissive="#ea580c" emissiveIntensity={0.7} />
      </mesh>

      {/* Mock Food Items cards on bottom half of screen */}
      <mesh position={[0, -0.34, 0.06]}>
        <boxGeometry args={[0.56, 0.14, 0.002]} />
        <meshStandardMaterial color="#f3f0e8" roughness={0.2} />
      </mesh>
      <mesh position={[0, -0.52, 0.06]}>
        <boxGeometry args={[0.56, 0.14, 0.002]} />
        <meshStandardMaterial color="#f3f0e8" roughness={0.2} />
      </mesh>

      {/* Top Speaker / Camera Notch */}
      <mesh position={[0, 0.78, 0.054]}>
        <boxGeometry args={[0.18, 0.024, 0.006]} />
        <meshStandardMaterial color="#222222" roughness={0.9} />
      </mesh>

      {/* Home Indicator Bar */}
      <mesh position={[0, -0.81, 0.054]}>
        <boxGeometry args={[0.26, 0.012, 0.004]} />
        <meshStandardMaterial color="#f97316" emissive="#f97316" emissiveIntensity={0.8} />
      </mesh>

      {/* Right Power Button */}
      <mesh position={[0.455, 0.28, 0]}>
        <boxGeometry args={[0.018, 0.14, 0.06]} />
        <meshStandardMaterial color="#2c2c2c" roughness={0.3} metalness={0.8} />
      </mesh>

      {/* Left Volume Buttons */}
      <mesh position={[-0.455, 0.22, 0]}>
        <boxGeometry args={[0.018, 0.22, 0.06]} />
        <meshStandardMaterial color="#2c2c2c" roughness={0.3} metalness={0.8} />
      </mesh>
    </group>
  )
}

// ─── RestaurantTable ────────────────────────────────────────────────────────────
// Positioned beside and slightly below the phone, completely in frame
function RestaurantTable() {
  const groupRef = useRef()
  const timeRef = useRef(0)

  useFrame((_, delta) => {
    if (!groupRef.current) return
    timeRef.current += delta
    groupRef.current.position.y = -0.72 + Math.sin(timeRef.current * 0.6 + 1.2) * 0.05
  })

  return (
    <group ref={groupRef} position={[-0.82, -0.72, 0.1]}>
      {/* Table Top Surface */}
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[0.82, 0.82, 0.08, 32]} />
        <meshStandardMaterial color="#8B5A2B" roughness={0.4} metalness={0.15} />
      </mesh>

      {/* Table Top Rim Highlight */}
      <mesh position={[0, 0.041, 0]}>
        <cylinderGeometry args={[0.81, 0.81, 0.004, 32]} />
        <meshStandardMaterial color="#A56E3A" roughness={0.3} metalness={0.2} />
      </mesh>

      {/* Table Center Leg */}
      <mesh castShadow position={[0, -0.54, 0]}>
        <cylinderGeometry args={[0.08, 0.1, 1.0, 16]} />
        <meshStandardMaterial color="#4A2E12" roughness={0.6} metalness={0.2} />
      </mesh>

      {/* Table Heavy Pedestal Base */}
      <mesh position={[0, -1.05, 0]}>
        <cylinderGeometry args={[0.38, 0.38, 0.06, 32]} />
        <meshStandardMaterial color="#3D240E" roughness={0.6} metalness={0.2} />
      </mesh>

      {/* Plate */}
      <mesh position={[-0.16, 0.08, 0.06]} castShadow>
        <cylinderGeometry args={[0.22, 0.22, 0.024, 32]} />
        <meshStandardMaterial color="#f7f4ed" roughness={0.2} metalness={0.05} />
      </mesh>

      {/* Plate Inner Rim */}
      <mesh position={[-0.16, 0.093, 0.06]}>
        <cylinderGeometry args={[0.18, 0.18, 0.005, 32]} />
        <meshStandardMaterial color="#eae4d6" roughness={0.25} />
      </mesh>

      {/* Bowl */}
      <mesh position={[0.26, 0.1, -0.12]} castShadow>
        <sphereGeometry args={[0.13, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial
          color="#f2ece1"
          roughness={0.2}
          metalness={0.05}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[0.26, 0.075, -0.12]}>
        <cylinderGeometry args={[0.13, 0.13, 0.015, 20]} />
        <meshStandardMaterial color="#f2ece1" roughness={0.2} />
      </mesh>

      {/* Cup / Mug */}
      <mesh position={[0.46, 0.12, 0.24]} castShadow>
        <cylinderGeometry args={[0.07, 0.055, 0.2, 16]} />
        <meshStandardMaterial color="#d4c3a7" roughness={0.25} metalness={0.1} />
      </mesh>

      {/* Cup Saucer */}
      <mesh position={[0.46, 0.065, 0.24]}>
        <cylinderGeometry args={[0.115, 0.115, 0.016, 16]} />
        <meshStandardMaterial color="#f2ece1" roughness={0.2} />
      </mesh>
    </group>
  )
}

// ─── Floating Food-themed Abstract Shapes ───────────────────────────────────────
const SHAPES = [
  { type: 'torus',       pos: [-1.8,  1.1, -0.6], scale: 0.14, speed: 0.45, color: '#f97316' },
  { type: 'icosahedron', pos: [ 1.6,  1.3, -0.8], scale: 0.12, speed: 0.55, color: '#fb923c' },
  { type: 'octahedron',  pos: [-1.4, -0.1,  0.5], scale: 0.10, speed: 0.35, color: '#ea580c' },
  { type: 'torus',       pos: [ 1.8, -0.6, -0.4], scale: 0.11, speed: 0.60, color: '#ff7700' },
  { type: 'icosahedron', pos: [-0.3,  1.5, -0.7], scale: 0.08, speed: 0.48, color: '#fdba74' },
]

function FloatingShapeItem({ type, pos, scale, speed, color }) {
  const meshRef = useRef()
  const offset = useRef(Math.random() * Math.PI * 2)

  useFrame((state) => {
    if (!meshRef.current) return
    const t = state.clock.elapsedTime * speed + offset.current
    meshRef.current.rotation.x = t * 0.7
    meshRef.current.rotation.y = t * 0.9
    meshRef.current.position.y = pos[1] + Math.sin(t * 0.6) * 0.12
  })

  return (
    <mesh ref={meshRef} position={pos} scale={scale} castShadow>
      {type === 'torus' && <torusGeometry args={[1, 0.4, 12, 28]} />}
      {type === 'icosahedron' && <icosahedronGeometry args={[1, 0]} />}
      {type === 'octahedron' && <octahedronGeometry args={[1, 0]} />}
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.3}
        roughness={0.4}
        metalness={0.4}
      />
    </mesh>
  )
}

// ─── Star Field ─────────────────────────────────────────────────────────────────
function StarField() {
  const pointsRef = useRef()
  const count = 220
  const positions = React.useMemo(() => {
    const arr = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      arr[i * 3 + 0] = (Math.random() - 0.5) * 16
      arr[i * 3 + 1] = (Math.random() - 0.5) * 12
      arr[i * 3 + 2] = (Math.random() - 0.5) * 8 - 2
    }
    return arr
  }, [])

  useFrame((state) => {
    if (!pointsRef.current) return
    pointsRef.current.rotation.y = state.clock.elapsedTime * 0.008
  })

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.035}
        color="#ff9940"
        transparent
        opacity={0.45}
        sizeAttenuation
      />
    </points>
  )
}

// ─── 3D Scene Group (with mouse parallax) ───────────────────────────────────────
function SceneGroup({ mousePos }) {
  const groupRef = useRef()

  useFrame(() => {
    if (!groupRef.current) return
    // Gentle mouse parallax tilt
    groupRef.current.rotation.x = THREE.MathUtils.lerp(
      groupRef.current.rotation.x,
      mousePos.current.y * 0.08,
      0.05
    )
    groupRef.current.rotation.y = THREE.MathUtils.lerp(
      groupRef.current.rotation.y,
      mousePos.current.x * 0.08,
      0.05
    )
  })

  return (
    <group ref={groupRef}>
      <FloatingPhone />
      <RestaurantTable />
      {SHAPES.map((s, i) => (
        <FloatingShapeItem key={i} {...s} />
      ))}
      <StarField />
    </group>
  )
}

// ─── 2D Fallback for Low-Power / Reduced-Motion ──────────────────────────────────
function FallbackIllustration() {
  return (
    <div className="relative w-full h-full flex items-center justify-center p-6">
      <div className="relative w-64 sm:w-72 bg-[#161616] border border-orange-500/30 rounded-3xl p-5 shadow-2xl shadow-orange-950/40">
        <div className="w-full flex items-center justify-between pb-3 border-b border-white/10">
          <span className="text-xs font-bold text-orange-400">TABLETAP</span>
          <span className="text-[10px] text-white/50">TABLE 04</span>
        </div>
        <div className="my-5 p-4 bg-white rounded-2xl flex flex-col items-center justify-center">
          <svg className="w-36 h-36" viewBox="0 0 24 24" fill="none">
            <rect x="2" y="2" width="8" height="8" rx="1" stroke="#111" strokeWidth="2" />
            <rect x="4" y="4" width="4" height="4" fill="#111" />
            <rect x="14" y="2" width="8" height="8" rx="1" stroke="#111" strokeWidth="2" />
            <rect x="16" y="4" width="4" height="4" fill="#111" />
            <rect x="2" y="14" width="8" height="8" rx="1" stroke="#111" strokeWidth="2" />
            <rect x="4" y="16" width="4" height="4" fill="#111" />
            <rect x="14" y="14" width="3" height="3" fill="#111" />
            <rect x="18" y="14" width="3" height="3" fill="#111" />
            <rect x="14" y="18" width="3" height="3" fill="#111" />
            <rect x="18" y="18" width="3" height="3" fill="#111" />
          </svg>
          <span className="text-[11px] font-bold text-orange-600 mt-2">
            SCAN TO ORDER
          </span>
        </div>
        <div className="bg-orange-500 text-white text-center py-2.5 rounded-xl font-semibold text-xs shadow-md">
          View Menu & Pay
        </div>
      </div>
    </div>
  )
}

// ─── Animation Variants ────────────────────────────────────────────────────────
const overlayVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.15, delayChildren: 0.2 } },
}

const itemVariants = {
  hidden: { opacity: 0, y: 26 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] },
  },
}

// ─── Main HeroSection ───────────────────────────────────────────────────────────
export default function HeroSection() {
  const mousePos = useRef({ x: 0, y: 0 })
  const heroRef = useRef(null)
  const { t } = useLang()

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  })
  const heroP = useSpring(heroScroll, { stiffness: 100, damping: 28, mass: 0.35 })
  const heroTextY = useTransform(heroP, [0, 1], [0, -68])
  const heroTextOpacity = useTransform(heroP, [0, 0.72, 1], [1, 0.55, 0])
  const heroCanvasScale = useTransform(heroP, [0, 1], [1, 0.88])
  const heroCanvasY = useTransform(heroP, [0, 1], [0, -40])
  const heroCanvasRotY = useTransform(heroP, [0, 1], [0, -14])
  const heroBgScale = useTransform(heroP, [0, 1], [1.02, 1.16])
  const heroBgY = useTransform(heroP, [0, 1], [0, 70])

  useEffect(() => {
    if (prefersReducedMotion) return
    const handleMouseMove = (e) => {
      mousePos.current = {
        x: (e.clientX / window.innerWidth - 0.5) * 2,
        y: (e.clientY / window.innerHeight - 0.5) * 2,
      }
    }
    window.addEventListener('mousemove', handleMouseMove, { passive: true })
    return () => window.removeEventListener('mousemove', handleMouseMove)
  }, [])

  const handleNav = (e, id) => {
    e.preventDefault()
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section
      id="hero"
      ref={heroRef}
      className="relative w-full overflow-hidden bg-[#070707] flex flex-col justify-between"
      style={{ minHeight: '100svh', perspective: '1400px' }}
      aria-label="Hero"
    >
      {/* Subtle Studio Backdrop Parallax Layer */}
      <motion.div
        style={{ scale: heroBgScale, y: heroBgY }}
        className="pointer-events-none absolute inset-0"
        aria-hidden="true"
      >
        <img
          src="/landing/studio-cafe-hero.webp"
          alt=""
          className="w-full h-full object-cover opacity-20"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#070707]/85 via-[#070707]/60 to-[#070707]" />
      </motion.div>

      {/* Background ambient lighting */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute top-1/4 left-10 w-[500px] h-[500px] bg-orange-600/12 blur-[140px] rounded-full" />
        <div className="absolute top-1/3 right-10 w-[600px] h-[600px] bg-amber-600/10 blur-[160px] rounded-full" />
      </div>

      {/* Main 2-Column Hero Grid: Left (Text & Buttons) / Right (3D Scene) */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 pt-24 sm:pt-32 lg:pt-28 pb-12 sm:pb-16 my-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 sm:gap-12 lg:gap-16 items-center">
          {/* ── Left Column: One Headline, Clean Subtext, Primary + Demo CTA ── */}
          <motion.div
            style={{ y: heroTextY, opacity: heroTextOpacity }}
            className="flex flex-col items-start z-20 max-w-xl"
            variants={overlayVariants}
            initial="hidden"
            animate="visible"
          >
            {/* Single Dominant Headline */}
            <motion.h1
              variants={itemVariants}
              className="font-display text-[32px] sm:text-5xl lg:text-6xl font-bold text-white leading-[1.1] mb-4 sm:mb-6 tracking-tight"
            >
              {t.hero.headlineStart}{' '}
              <span className="bg-gradient-to-r from-orange-400 via-orange-500 to-amber-300 bg-clip-text text-transparent">
                {t.hero.headlineAccent}
              </span>
            </motion.h1>

            {/* Subtext */}
            <motion.p
              variants={itemVariants}
              className="text-[15px] sm:text-lg text-white/60 mb-7 sm:mb-10 max-w-md leading-relaxed font-normal"
            >
              {t.hero.sub}
            </motion.p>

            {/* Primary + Demo CTAs */}
            <motion.div variants={itemVariants} className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 w-full sm:w-auto">
              <a
                href="#pilot"
                onClick={(e) => handleNav(e, 'pilot')}
                className="group inline-flex items-center justify-center gap-2.5 rounded-xl bg-orange-500 px-6 sm:px-8 py-3.5 sm:py-4 text-sm sm:text-base font-semibold text-white shadow-lg shadow-orange-500/25 transition-all duration-200 hover:bg-orange-400 hover:shadow-orange-400/40 hover:-translate-y-0.5 active:translate-y-0"
              >
                {t.hero.cta1}
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5"
                >
                  <path
                    fillRule="evenodd"
                    d="M3 10a.75.75 0 01.75-.75h10.638L10.23 5.29a.75.75 0 111.04-1.08l5.5 5.25a.75.75 0 010 1.08l-5.5 5.25a.75.75 0 11-1.04-1.08l4.158-3.96H3.75A.75.75 0 013 10z"
                    clipRule="evenodd"
                  />
                </svg>
              </a>

              <a
                href="#demo-videos"
                onClick={(e) => handleNav(e, 'demo-videos')}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 px-6 py-3.5 sm:py-4 text-sm sm:text-base font-semibold text-white/90 transition-all duration-200 hover:-translate-y-0.5"
              >
                <span className="w-6 h-6 rounded-full bg-orange-500/20 text-orange-400 flex items-center justify-center text-xs">
                  ▶
                </span>
                <span>{t.hero.cta2}</span>
              </a>
            </motion.div>
          </motion.div>

          {/* ── Right Column: 3D Scene with Scroll-Linked Depth ── */}
          <motion.div
            style={{
              scale: heroCanvasScale,
              y: heroCanvasY,
              rotateY: heroCanvasRotY,
              transformStyle: 'preserve-3d',
            }}
            className="relative w-full h-[290px] sm:h-[440px] lg:h-[580px] xl:h-[620px] rounded-3xl overflow-hidden bg-gradient-to-b from-amber-500/[0.06] to-transparent border border-amber-400/15 shadow-[0_30px_90px_rgba(0,0,0,0.85)]"
          >
            {prefersReducedMotion || isLowPower ? (
              <FallbackIllustration />
            ) : (
              <Suspense fallback={<FallbackIllustration />}>
                <Canvas
                  dpr={[1, 1.5]}
                  gl={{
                    antialias: true,
                    alpha: true,
                    powerPreference: 'high-performance',
                  }}
                  className="w-full h-full"
                >
                  <PerspectiveCamera makeDefault position={[0, 0, 5.0]} fov={46} />
                  <ambientLight intensity={0.4} />
                  <directionalLight
                    position={[4, 6, 4]}
                    intensity={1.2}
                    color="#ffffff"
                    castShadow
                  />
                  <pointLight
                    position={[-2, 2, 3]}
                    intensity={1.4}
                    color="#f97316"
                    distance={8}
                    decay={2}
                  />
                  <pointLight
                    position={[3, -1, 2]}
                    intensity={0.6}
                    color="#fb923c"
                    distance={6}
                    decay={2}
                  />
                  <pointLight
                    position={[0, 3, -1]}
                    intensity={0.4}
                    color="#fff7ed"
                    distance={8}
                    decay={2}
                  />
                  <SceneGroup mousePos={mousePos} />
                </Canvas>
              </Suspense>
            )}
          </motion.div>
        </div>
      </div>
    </section>
  )
}
