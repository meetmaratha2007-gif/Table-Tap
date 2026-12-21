import * as THREE from 'three'
import { CHEF_POSES } from './chefConfig'

/**
 * Procedural animation controller for the articulated 3D Chef rig.
 * Runs every frame with smooth exponential damping so poses, gaze, blinking,
 * waving, cloche reveal, and rising aromatic steam blend seamlessly.
 */
export function updateChefRig(rig, { delta, elapsed, poseName, pointer, isCelebrating, revealPulse }) {
  if (!rig?.root) return

  const dt = Math.min(delta, 0.05)
  const pose = CHEF_POSES[poseName] || CHEF_POSES.idle
  const speed = 5.5

  // Alive breathing & subtle weight shift
  const breath = Math.sin(elapsed * 2.2)
  const bob = Math.sin(elapsed * 1.4) * 0.025
  const waveOsc = poseName === 'wave' ? Math.sin(elapsed * 9.5) * 0.34 : 0
  const cheerOsc = poseName === 'celebrate' || isCelebrating ? Math.sin(elapsed * 5.0) * 0.08 : 0

  // Subtle pointer gaze tracking (left toward product gallery by default)
  const lookX = THREE.MathUtils.clamp((pointer?.x || 0) * 0.28, -0.35, 0.35)
  const lookY = THREE.MathUtils.clamp((pointer?.y || 0) * 0.16, -0.2, 0.2)

  // Root float
  rig.root.position.y = THREE.MathUtils.damp(rig.root.position.y, bob + cheerOsc, 6, dt)

  // Torso breathing & orientation toward products
  if (rig.torso) {
    rig.torso.rotation.x = THREE.MathUtils.damp(
      rig.torso.rotation.x,
      pose.torsoRotX + breath * 0.015,
      speed,
      dt
    )
    rig.torso.rotation.y = THREE.MathUtils.damp(
      rig.torso.rotation.y,
      pose.torsoRotY + lookX * 0.25,
      speed,
      dt
    )
    rig.torso.scale.set(
      1 + breath * 0.012,
      1 + breath * 0.015,
      1 + breath * 0.018
    )
  }

  // Head tracking + welcoming tilt
  if (rig.head) {
    rig.head.rotation.x = THREE.MathUtils.damp(
      rig.head.rotation.x,
      pose.headRotX - lookY * 0.5 + breath * 0.02,
      speed,
      dt
    )
    rig.head.rotation.y = THREE.MathUtils.damp(
      rig.head.rotation.y,
      pose.headRotY + lookX * 0.85,
      speed,
      dt
    )
    rig.head.rotation.z = THREE.MathUtils.damp(
      rig.head.rotation.z,
      poseName === 'presentLeft' ? 0.08 : Math.sin(elapsed * 1.1) * 0.03,
      speed,
      dt
    )
  }

  // Subtle hat bounce following breath
  if (rig.hat) {
    rig.hat.rotation.z = THREE.MathUtils.damp(
      rig.hat.rotation.z,
      Math.sin(elapsed * 1.8 - 0.6) * 0.035 + (poseName === 'presentLeft' ? 0.06 : 0),
      4,
      dt
    )
  }

  // Natural blinking every ~3.8 seconds
  const blinkCycle = elapsed % 3.8
  const isBlinking = blinkCycle > 3.64
  if (rig.leftEye && rig.rightEye) {
    const targetScaleY = isBlinking ? 0.12 : 1
    rig.leftEye.scale.y = THREE.MathUtils.damp(rig.leftEye.scale.y, targetScaleY, 24, dt)
    rig.rightEye.scale.y = THREE.MathUtils.damp(rig.rightEye.scale.y, targetScaleY, 24, dt)
  }

  // Articulated Left Arm (Gesturing / Waving / Presenting product gallery)
  if (rig.leftShoulder && rig.leftElbow) {
    rig.leftShoulder.rotation.x = THREE.MathUtils.damp(
      rig.leftShoulder.rotation.x,
      pose.leftShoulderX,
      speed,
      dt
    )
    rig.leftShoulder.rotation.z = THREE.MathUtils.damp(
      rig.leftShoulder.rotation.z,
      pose.leftShoulderZ + waveOsc * 0.5,
      speed,
      dt
    )
    rig.leftElbow.rotation.x = THREE.MathUtils.damp(
      rig.leftElbow.rotation.x,
      pose.leftElbowX + waveOsc * 0.35,
      speed,
      dt
    )
  }

  // Articulated Right Arm (Holding gleaming silver cloche serving tray)
  if (rig.rightShoulder && rig.rightElbow) {
    rig.rightShoulder.rotation.x = THREE.MathUtils.damp(
      rig.rightShoulder.rotation.x,
      pose.rightShoulderX - (revealPulse ? 0.08 : 0),
      speed,
      dt
    )
    rig.rightShoulder.rotation.z = THREE.MathUtils.damp(
      rig.rightShoulder.rotation.z,
      pose.rightShoulderZ,
      speed,
      dt
    )
    rig.rightElbow.rotation.x = THREE.MathUtils.damp(
      rig.rightElbow.rotation.x,
      pose.rightElbowX,
      speed,
      dt
    )
  }

  // Tray & Silver Cloche Dome Reveal Animation
  if (rig.trayGroup) {
    rig.trayGroup.position.y = THREE.MathUtils.damp(
      rig.trayGroup.position.y,
      pose.trayLiftY + (revealPulse ? 0.08 : 0) + breath * 0.015,
      speed,
      dt
    )
    // Keep tray level horizontally despite arm breathing
    rig.trayGroup.rotation.z = Math.sin(elapsed * 1.4) * 0.015
  }

  if (rig.clocheLid) {
    const lidTargetY = pose.clocheLiftY + (revealPulse ? 0.25 : 0)
    rig.clocheLid.position.y = THREE.MathUtils.damp(rig.clocheLid.position.y, lidTargetY, 4.5, dt)
    rig.clocheLid.rotation.z = THREE.MathUtils.damp(
      rig.clocheLid.rotation.z,
      pose.clocheTiltZ + (revealPulse ? -0.1 : 0),
      4.5,
      dt
    )
  }

  // Rising Aromatic Steam Wisps above Dish
  if (rig.steamGroup) {
    const kids = rig.steamGroup.children
    for (let i = 0; i < kids.length; i++) {
      const puff = kids[i]
      const cycle = ((elapsed * 0.85 + i * 0.34) % 1.0)
      puff.position.y = 0.06 + cycle * 0.58
      puff.position.x = Math.sin(elapsed * 2 + i * 2.1) * 0.055
      puff.position.z = Math.cos(elapsed * 1.7 + i * 1.9) * 0.045
      const s = 0.45 + cycle * 0.85
      puff.scale.set(s, s * 1.15, s)
      if (puff.material) {
        puff.material.opacity = Math.sin(cycle * Math.PI) * 0.24 * pose.steamIntensity
      }
    }
  }
}
