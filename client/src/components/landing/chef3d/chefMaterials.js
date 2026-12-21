import * as THREE from 'three'

/**
 * Shared studio PBR material palette for the TableTap 3D Chef character.
 * Created once per character instance and disposed on unmount.
 */
export function createChefMaterials() {
  return {
    skin: new THREE.MeshStandardMaterial({
      color: '#f2c19c',
      roughness: 0.58,
      metalness: 0.04,
    }),
    cheeks: new THREE.MeshStandardMaterial({
      color: '#ea9479',
      roughness: 0.72,
      metalness: 0.0,
      transparent: true,
      opacity: 0.55,
    }),
    coatWhite: new THREE.MeshStandardMaterial({
      color: '#f8f5ef',
      roughness: 0.78,
      metalness: 0.02,
    }),
    hatWhite: new THREE.MeshStandardMaterial({
      color: '#fffdf9',
      roughness: 0.72,
      metalness: 0.02,
    }),
    hatBandGold: new THREE.MeshStandardMaterial({
      color: '#d97706',
      roughness: 0.34,
      metalness: 0.65,
    }),
    scarfOrange: new THREE.MeshStandardMaterial({
      color: '#f97316',
      roughness: 0.62,
      metalness: 0.08,
    }),
    apronDark: new THREE.MeshStandardMaterial({
      color: '#1b1612',
      roughness: 0.85,
      metalness: 0.05,
    }),
    goldButton: new THREE.MeshStandardMaterial({
      color: '#fbbf24',
      roughness: 0.24,
      metalness: 0.9,
      emissive: '#78350f',
      emissiveIntensity: 0.12,
    }),
    mustacheDark: new THREE.MeshStandardMaterial({
      color: '#2b1b12',
      roughness: 0.82,
      metalness: 0.05,
    }),
    eyeWhite: new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.18,
      metalness: 0.0,
    }),
    pupilDark: new THREE.MeshStandardMaterial({
      color: '#14100d',
      roughness: 0.08,
      metalness: 0.1,
    }),
    trayChrome: new THREE.MeshStandardMaterial({
      color: '#f0ece4',
      roughness: 0.16,
      metalness: 0.92,
    }),
    clocheGoldRim: new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      roughness: 0.2,
      metalness: 0.9,
    }),
    dishWarmGlow: new THREE.MeshStandardMaterial({
      color: '#fb923c',
      emissive: '#f59e0b',
      emissiveIntensity: 1.35,
      roughness: 0.35,
      metalness: 0.2,
    }),
    plateCeramic: new THREE.MeshStandardMaterial({
      color: '#faf8f4',
      roughness: 0.22,
      metalness: 0.06,
    }),
    pantsDark: new THREE.MeshStandardMaterial({
      color: '#181410',
      roughness: 0.85,
      metalness: 0.04,
    }),
    shoesLeather: new THREE.MeshStandardMaterial({
      color: '#23160c',
      roughness: 0.32,
      metalness: 0.2,
    }),
    steam: new THREE.MeshStandardMaterial({
      color: '#fff7ed',
      transparent: true,
      opacity: 0.22,
      roughness: 1,
      metalness: 0,
      depthWrite: false,
    }),
    pedestalObsidian: new THREE.MeshStandardMaterial({
      color: '#14100c',
      roughness: 0.35,
      metalness: 0.55,
    }),
    pedestalGoldRing: new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      emissive: '#d97706',
      emissiveIntensity: 0.45,
      roughness: 0.24,
      metalness: 0.92,
    }),
  }
}

export function disposeChefMaterials(mats) {
  Object.values(mats).forEach((m) => m?.dispose?.())
}
