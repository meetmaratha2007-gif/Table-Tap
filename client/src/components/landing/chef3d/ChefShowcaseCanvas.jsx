import React, { Suspense, useMemo, useRef, Component } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, PerspectiveCamera } from '@react-three/drei'
import { ChefHat } from 'lucide-react'
import ChefCharacterModel from './ChefCharacterModel'

class CanvasErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }
  static getDerivedStateFromError() {
    return { hasError: true }
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback
    }
    return this.props.children
  }
}

/**
 * Floating warm golden spice/ember motes giving the Chef stage an Apple-studio atmosphere.
 */
function AmbientGoldMotes({ color = '#fbbf24' }) {
  const ref = useRef()
  const positions = useMemo(() => {
    const arr = new Float32Array(26 * 3)
    for (let i = 0; i < 26; i++) {
      arr[i * 3] = (Math.sin(i * 4.3) * 1.9)
      arr[i * 3 + 1] = -0.9 + ((i * 0.13) % 2.9)
      arr[i * 3 + 2] = (Math.cos(i * 3.1) * 1.2) - 0.3
    }
    return arr
  }, [])

  useFrame((_, delta) => {
    if (ref.current) {
      ref.current.rotation.y += Math.min(delta, 0.05) * 0.1
    }
  })

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={26}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        color={color}
        size={0.045}
        transparent
        opacity={0.55}
        sizeAttenuation
      />
    </points>
  )
}

function ChefFallbackCard() {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-center px-6">
      <div className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center text-amber-300">
        <ChefHat className="w-8 h-8" />
      </div>
      <p className="text-white font-display font-bold text-sm">Chef Companion</p>
      <p className="text-white/50 text-xs max-w-[200px]">
        Interactive 3D Chef preview requires WebGL on your device.
      </p>
    </div>
  )
}

export default function ChefShowcaseCanvas({
  poseName = 'presentLeft',
  accentColor = '#f97316',
  revealPulse = false,
  isCelebrating = false,
  onChefClick,
}) {
  return (
    <CanvasErrorBoundary fallback={<ChefFallbackCard />}>
      <Suspense fallback={<ChefFallbackCard />}>
        <Canvas
          shadows
          dpr={[1, 1.5]}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          className="w-full h-full"
        >
          <PerspectiveCamera makeDefault position={[-0.35, 0.48, 4.9]} fov={38} />

          {/* Apple-Studio 3-Point Warm Lighting Rig */}
          <ambientLight intensity={0.48} color="#fff7ed" />
          <directionalLight
            position={[3.2, 5.0, 4.2]}
            intensity={1.55}
            color="#fff2dc"
            castShadow
          />
          <pointLight
            position={[-2.8, 2.2, 2.4]}
            intensity={1.8}
            color={accentColor}
            distance={10}
            decay={2}
          />
          <pointLight
            position={[0.6, 2.8, -2.6]}
            intensity={1.45}
            color="#fde68a"
            distance={9}
            decay={2}
          />
          <hemisphereLight args={['#fff7ed', '#1b140d', 0.45]} />

          <AmbientGoldMotes color={accentColor} />

          <ChefCharacterModel
            poseName={poseName}
            accentColor={accentColor}
            revealPulse={revealPulse}
            isCelebrating={isCelebrating}
            onChefClick={onChefClick}
          />

          {/* Horizontal drag rotate only — never hijacks vertical page scroll */}
          <OrbitControls
            enableZoom={false}
            enablePan={false}
            minPolarAngle={Math.PI * 0.36}
            maxPolarAngle={Math.PI * 0.56}
            minAzimuthAngle={-0.75}
            maxAzimuthAngle={0.75}
            target={[0.05, 0.12, 0]}
          />
        </Canvas>
      </Suspense>
    </CanvasErrorBoundary>
  )
}
