import React, { useMemo, useRef, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { createChefMaterials, disposeChefMaterials } from './chefMaterials'
import { updateChefRig } from './ChefAnimations'

/**
 * Fully articulated sculpted 3D Chef character presenting dishes from a gleaming silver cloche tray.
 * All meshes, PBR materials, pedestal, cloche reveal, eyes, breathing, and steam are driven locally.
 */
export default function ChefCharacterModel({
  poseName = 'presentLeft',
  accentColor = '#f97316',
  revealPulse = false,
  isCelebrating = false,
  onChefClick,
}) {
  const mats = useMemo(() => createChefMaterials(), [])

  // Update warm dish glow tint when active product changes
  useEffect(() => {
    mats.dishWarmGlow.color.set(accentColor)
    mats.dishWarmGlow.emissive.set(accentColor)
    mats.pedestalGoldRing.emissive.set(accentColor)
  }, [accentColor, mats])

  // Dispose PBR materials cleanly on unmount
  useEffect(() => {
    return () => disposeChefMaterials(mats)
  }, [mats])

  // Individual steam materials so each puff fades independently
  const steamMats = useMemo(
    () =>
      [0, 1, 2].map(
        () =>
          new THREE.MeshStandardMaterial({
            color: '#fff7ed',
            transparent: true,
            opacity: 0.16,
            roughness: 1,
            metalness: 0,
            depthWrite: false,
          })
      ),
    []
  )
  useEffect(() => {
    return () => steamMats.forEach((m) => m.dispose())
  }, [steamMats])

  // Lathe geometry for the gleaming domed silver cloche cover
  const clocheGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.25),
      new THREE.Vector2(0.06, 0.245),
      new THREE.Vector2(0.15, 0.22),
      new THREE.Vector2(0.24, 0.15),
      new THREE.Vector2(0.285, 0.06),
      new THREE.Vector2(0.295, 0.0),
      new THREE.Vector2(0.32, -0.008),
    ]
    return new THREE.LatheGeometry(pts, 40)
  }, [])

  // Lathe geometry for chef toque hat skirt
  const hatBaseGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.305, 0),
      new THREE.Vector2(0.315, 0.18),
      new THREE.Vector2(0.365, 0.34),
      new THREE.Vector2(0.32, 0.44),
      new THREE.Vector2(0.18, 0.46),
      new THREE.Vector2(0.0, 0.46),
    ]
    return new THREE.LatheGeometry(pts, 36)
  }, [])

  useEffect(() => {
    return () => {
      clocheGeo.dispose()
      hatBaseGeo.dispose()
    }
  }, [clocheGeo, hatBaseGeo])

  // Joint rig refs updated smoothly each frame
  const rootRef = useRef()
  const torsoRef = useRef()
  const headRef = useRef()
  const hatRef = useRef()
  const leftEyeRef = useRef()
  const rightEyeRef = useRef()
  const leftShoulderRef = useRef()
  const leftElbowRef = useRef()
  const rightShoulderRef = useRef()
  const rightElbowRef = useRef()
  const trayGroupRef = useRef()
  const clocheLidRef = useRef()
  const steamGroupRef = useRef()

  useFrame((state, delta) => {
    updateChefRig(
      {
        root: rootRef.current,
        torso: torsoRef.current,
        head: headRef.current,
        hat: hatRef.current,
        leftEye: leftEyeRef.current,
        rightEye: rightEyeRef.current,
        leftShoulder: leftShoulderRef.current,
        leftElbow: leftElbowRef.current,
        rightShoulder: rightShoulderRef.current,
        rightElbow: rightElbowRef.current,
        trayGroup: trayGroupRef.current,
        clocheLid: clocheLidRef.current,
        steamGroup: steamGroupRef.current,
      },
      {
        delta,
        elapsed: state.clock.elapsedTime,
        poseName,
        pointer: state.pointer,
        isCelebrating,
        revealPulse,
      }
    )
  })

  return (
    <group position={[0, -1.28, 0]}>
      {/* ── Sleek Obsidian & Brushed-Gold Studio Pedestal ── */}
      <group position={[0, -0.08, 0]}>
        <mesh receiveShadow material={mats.pedestalObsidian}>
          <cylinderGeometry args={[1.25, 1.42, 0.18, 48]} />
        </mesh>
        <mesh position={[0, 0.095, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.pedestalGoldRing}>
          <torusGeometry args={[1.23, 0.024, 16, 64]} />
        </mesh>
        <mesh position={[0, -0.07, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.goldButton}>
          <torusGeometry args={[1.4, 0.015, 12, 64]} />
        </mesh>
      </group>

      {/* ── Animated Chef Root ── */}
      <group
        ref={rootRef}
        onClick={(e) => {
          e.stopPropagation()
          onChefClick?.()
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto'
        }}
      >
        {/* Legs & Polished Leather Shoes */}
        <group position={[-0.2, 0.42, 0]}>
          <mesh castShadow material={mats.pantsDark}>
            <capsuleGeometry args={[0.13, 0.5, 12, 20]} />
          </mesh>
          <mesh position={[0, -0.34, 0.1]} castShadow material={mats.shoesLeather} scale={[1.05, 0.65, 1.5]}>
            <sphereGeometry args={[0.135, 20, 16]} />
          </mesh>
        </group>

        <group position={[0.2, 0.42, 0]}>
          <mesh castShadow material={mats.pantsDark}>
            <capsuleGeometry args={[0.13, 0.5, 12, 20]} />
          </mesh>
          <mesh position={[0, -0.34, 0.1]} castShadow material={mats.shoesLeather} scale={[1.05, 0.65, 1.5]}>
            <sphereGeometry args={[0.135, 20, 16]} />
          </mesh>
        </group>

        {/* ── Upper Body / Torso Rig ── */}
        <group ref={torsoRef} position={[0, 1.18, 0]}>
          {/* Rounded Double-Breasted Chef Coat */}
          <mesh castShadow receiveShadow material={mats.coatWhite} scale={[1.06, 1.12, 0.9]}>
            <capsuleGeometry args={[0.41, 0.34, 16, 28]} />
          </mesh>

          {/* Dark Waist Apron Wrap */}
          <mesh position={[0, -0.34, 0.04]} castShadow material={mats.apronDark} scale={[1.08, 1.0, 0.92]}>
            <cylinderGeometry args={[0.405, 0.44, 0.52, 32]} />
          </mesh>
          {/* Apron Gold Belt Ring */}
          <mesh position={[0, -0.09, 0.03]} rotation={[Math.PI / 2, 0, 0]} material={mats.hatBandGold}>
            <torusGeometry args={[0.415, 0.022, 12, 48]} />
          </mesh>

          {/* Double-Breasted Brass Buttons (2x3) */}
          {[-0.12, 0.12].map((bx) =>
            [0.24, 0.09, -0.02].map((by) => (
              <mesh key={`${bx}-${by}`} position={[bx, by, 0.365]} material={mats.goldButton}>
                <sphereGeometry args={[0.03, 14, 12]} />
              </mesh>
            ))
          )}

          {/* Signature TableTap Orange Silk Neckerchief */}
          <group position={[0, 0.44, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={mats.scarfOrange}>
              <torusGeometry args={[0.25, 0.068, 16, 36]} />
            </mesh>
            {/* Scarf knot & draped tails */}
            <mesh position={[0, -0.07, 0.25]} material={mats.scarfOrange} scale={[1.1, 0.85, 0.7]}>
              <sphereGeometry args={[0.075, 16, 14]} />
            </mesh>
            <mesh position={[-0.055, -0.19, 0.285]} rotation={[0.18, 0, 0.22]} material={mats.scarfOrange}>
              <boxGeometry args={[0.06, 0.2, 0.025]} />
            </mesh>
            <mesh position={[0.055, -0.17, 0.285]} rotation={[0.18, 0, -0.25]} material={mats.scarfOrange}>
              <boxGeometry args={[0.055, 0.17, 0.025]} />
            </mesh>
          </group>

          {/* ── Head & Expressive Face Rig ── */}
          <group ref={headRef} position={[0, 0.79, 0.02]}>
            {/* Neck */}
            <mesh position={[0, -0.26, 0]} material={mats.skin}>
              <cylinderGeometry args={[0.13, 0.15, 0.22, 20]} />
            </mesh>

            {/* Warm Sculpted Head */}
            <mesh castShadow material={mats.skin} scale={[1.0, 1.05, 0.96]}>
              <sphereGeometry args={[0.34, 32, 28]} />
            </mesh>

            {/* Ears */}
            <mesh position={[-0.33, 0.0, -0.02]} material={mats.skin}>
              <sphereGeometry args={[0.068, 16, 14]} />
            </mesh>
            <mesh position={[0.33, 0.0, -0.02]} material={mats.skin}>
              <sphereGeometry args={[0.068, 16, 14]} />
            </mesh>

            {/* Friendly Rosy Cheeks */}
            <mesh position={[-0.17, -0.055, 0.27]} scale={[1.25, 0.8, 0.45]} material={mats.cheeks}>
              <sphereGeometry args={[0.068, 16, 12]} />
            </mesh>
            <mesh position={[0.17, -0.055, 0.27]} scale={[1.25, 0.8, 0.45]} material={mats.cheeks}>
              <sphereGeometry args={[0.068, 16, 12]} />
            </mesh>

            {/* Sculpted Button Nose */}
            <mesh position={[0, -0.015, 0.345]} scale={[1.1, 0.95, 1.0]} material={mats.skin}>
              <sphereGeometry args={[0.062, 18, 14]} />
            </mesh>

            {/* Expressive Blinking Eyes with Specular Catchlights */}
            <group ref={leftEyeRef} position={[-0.115, 0.085, 0.285]}>
              <mesh material={mats.eyeWhite} scale={[0.92, 1.12, 0.6]}>
                <sphereGeometry args={[0.058, 18, 16]} />
              </mesh>
              <mesh position={[0, 0, 0.032]} material={mats.pupilDark}>
                <sphereGeometry args={[0.03, 16, 14]} />
              </mesh>
              <mesh position={[0.011, 0.013, 0.056]} material={mats.eyeWhite}>
                <sphereGeometry args={[0.009, 8, 8]} />
              </mesh>
            </group>

            <group ref={rightEyeRef} position={[0.115, 0.085, 0.285]}>
              <mesh material={mats.eyeWhite} scale={[0.92, 1.12, 0.6]}>
                <sphereGeometry args={[0.058, 18, 16]} />
              </mesh>
              <mesh position={[0, 0, 0.032]} material={mats.pupilDark}>
                <sphereGeometry args={[0.03, 16, 14]} />
              </mesh>
              <mesh position={[0.011, 0.013, 0.056]} material={mats.eyeWhite}>
                <sphereGeometry args={[0.009, 8, 8]} />
              </mesh>
            </group>

            {/* Warm Arched Eyebrows */}
            <mesh position={[-0.12, 0.175, 0.275]} rotation={[0, 0, 0.22]} material={mats.mustacheDark}>
              <capsuleGeometry args={[0.018, 0.075, 8, 12]} />
            </mesh>
            <mesh position={[0.12, 0.175, 0.275]} rotation={[0, 0, -0.22]} material={mats.mustacheDark}>
              <capsuleGeometry args={[0.018, 0.075, 8, 12]} />
            </mesh>

            {/* Iconic Handlebar Mustache */}
            <group position={[0, -0.09, 0.31]}>
              <mesh position={[-0.085, 0, 0]} rotation={[0.1, 0.2, 1.25]} material={mats.mustacheDark}>
                <capsuleGeometry args={[0.036, 0.12, 10, 16]} />
              </mesh>
              <mesh position={[0.085, 0, 0]} rotation={[0.1, -0.2, -1.25]} material={mats.mustacheDark}>
                <capsuleGeometry args={[0.036, 0.12, 10, 16]} />
              </mesh>
              <mesh position={[-0.175, 0.03, -0.025]} material={mats.mustacheDark}>
                <sphereGeometry args={[0.028, 12, 12]} />
              </mesh>
              <mesh position={[0.175, 0.03, -0.025]} material={mats.mustacheDark}>
                <sphereGeometry args={[0.028, 12, 12]} />
              </mesh>
            </group>

            {/* Friendly Smile Arc */}
            <mesh position={[0, -0.155, 0.285]} rotation={[Math.PI, 0, 0]} material={mats.mustacheDark}>
              <torusGeometry args={[0.068, 0.013, 8, 20, Math.PI * 0.78]} />
            </mesh>

            {/* Sculpted Tall Chef Toque Hat with Brushed Gold Band */}
            <group ref={hatRef} position={[0, 0.25, -0.01]} rotation={[-0.06, 0, 0]}>
              <mesh material={mats.hatBandGold} position={[0, 0.035, 0]}>
                <cylinderGeometry args={[0.312, 0.305, 0.085, 36]} />
              </mesh>
              <mesh castShadow geometry={hatBaseGeo} material={mats.hatWhite} position={[0, 0.06, 0]} />
              {/* Soft puffy cloud crown lobes */}
              {[0, 1, 2, 3, 4].map((idx) => {
                const angle = (idx / 5) * Math.PI * 2
                return (
                  <mesh
                    key={idx}
                    castShadow
                    position={[Math.cos(angle) * 0.17, 0.49, Math.sin(angle) * 0.17]}
                    material={mats.hatWhite}
                  >
                    <sphereGeometry args={[0.195, 22, 18]} />
                  </mesh>
                )
              })}
              <mesh castShadow position={[0, 0.56, 0]} material={mats.hatWhite}>
                <sphereGeometry args={[0.215, 24, 20]} />
              </mesh>
            </group>
          </group>

          {/* ── Articulated Left Arm (Gesturing / Waving toward Products) ── */}
          <group ref={leftShoulderRef} position={[-0.48, 0.28, 0]}>
            <mesh castShadow material={mats.coatWhite}>
              <sphereGeometry args={[0.135, 18, 16]} />
            </mesh>
            <mesh position={[0, -0.2, 0]} castShadow material={mats.coatWhite}>
              <capsuleGeometry args={[0.108, 0.24, 12, 18]} />
            </mesh>
            <group ref={leftElbowRef} position={[0, -0.4, 0]}>
              <mesh position={[0, -0.17, 0]} castShadow material={mats.coatWhite}>
                <capsuleGeometry args={[0.095, 0.22, 12, 18]} />
              </mesh>
              {/* Wrist Cuff */}
              <mesh position={[0, -0.31, 0]} material={mats.hatBandGold}>
                <cylinderGeometry args={[0.096, 0.09, 0.055, 20]} />
              </mesh>
              {/* Sculpted Hand */}
              <mesh position={[0, -0.4, 0.02]} castShadow material={mats.skin} scale={[1.0, 1.1, 0.8]}>
                <sphereGeometry args={[0.088, 16, 14]} />
              </mesh>
            </group>
          </group>

          {/* ── Articulated Right Arm + Gleaming Silver Cloche Serving Tray ── */}
          <group ref={rightShoulderRef} position={[0.48, 0.28, 0]}>
            <mesh castShadow material={mats.coatWhite}>
              <sphereGeometry args={[0.135, 18, 16]} />
            </mesh>
            <mesh position={[0, -0.2, 0]} castShadow material={mats.coatWhite}>
              <capsuleGeometry args={[0.108, 0.24, 12, 18]} />
            </mesh>
            <group ref={rightElbowRef} position={[0, -0.4, 0]}>
              <mesh position={[0, -0.17, 0]} castShadow material={mats.coatWhite}>
                <capsuleGeometry args={[0.095, 0.22, 12, 18]} />
              </mesh>
              <mesh position={[0, -0.31, 0]} material={mats.hatBandGold}>
                <cylinderGeometry args={[0.096, 0.09, 0.055, 20]} />
              </mesh>
              <mesh position={[0, -0.4, 0.02]} castShadow material={mats.skin} scale={[1.0, 1.1, 0.8]}>
                <sphereGeometry args={[0.088, 16, 14]} />
              </mesh>
            </group>
          </group>

          {/* ── Gleaming Serving Tray & Animated Cloche Dome (Independent World-Level Orientation) ── */}
          <group ref={trayGroupRef} position={[0.56, 0.14, 0.56]}>
            {/* Chrome Platter */}
            <mesh castShadow receiveShadow material={mats.trayChrome}>
              <cylinderGeometry args={[0.42, 0.36, 0.036, 44]} />
            </mesh>
            <mesh position={[0, 0.022, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.clocheGoldRim}>
              <torusGeometry args={[0.415, 0.015, 12, 48]} />
            </mesh>

            {/* Ceramic Plate inside Tray */}
            <mesh position={[0, 0.028, 0]} material={mats.plateCeramic}>
              <cylinderGeometry args={[0.31, 0.25, 0.022, 36]} />
            </mesh>

            {/* Warm Glowing Signature Dish Centerpiece */}
            <mesh position={[0, 0.085, 0]} material={mats.dishWarmGlow} scale={[1.0, 0.65, 1.0]}>
              <sphereGeometry args={[0.175, 24, 18]} />
            </mesh>

            {/* Rising Aromatic Steam Wisps */}
            <group ref={steamGroupRef} position={[0, 0.11, 0]}>
              {steamMats.map((sm, idx) => (
                <mesh key={idx} material={sm}>
                  <sphereGeometry args={[0.09, 14, 12]} />
                </mesh>
              ))}
            </group>

            {/* Animated Silver Cloche Lid (Lifts when presenting dish!) */}
            <group ref={clocheLidRef} position={[0, 0.04, 0]}>
              <mesh castShadow geometry={clocheGeo} material={mats.trayChrome} />
              <mesh position={[0, 0.002, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.clocheGoldRim}>
                <torusGeometry args={[0.315, 0.016, 12, 48]} />
              </mesh>
              {/* Ornate Gold Handle Knob */}
              <mesh position={[0, 0.275, 0]} material={mats.clocheGoldRim}>
                <sphereGeometry args={[0.044, 18, 16]} />
              </mesh>
              <mesh position={[0, 0.245, 0]} material={mats.clocheGoldRim}>
                <cylinderGeometry args={[0.02, 0.032, 0.04, 16]} />
              </mesh>
            </group>
          </group>
        </group>
      </group>
    </group>
  )
}
