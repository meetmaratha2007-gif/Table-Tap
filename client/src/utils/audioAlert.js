// Web Audio API order & waiter service bell alert (no audio files needed)
let audioCtx = null
let waiterLoopTimer = null
let audioUnlocked = false

const getAudioContext = () => {
  if (typeof window === 'undefined') return null
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext
    if (AudioContextClass) {
      audioCtx = new AudioContextClass()
    }
  }
  return audioCtx
}

const ensureAudioUnlocked = () => {
  const ctx = getAudioContext()
  if (!ctx) return null
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {})
  }
  return ctx
}

// Auto-unlock AudioContext on first user gesture so incoming socket alerts play cleanly
if (typeof window !== 'undefined' && !audioUnlocked) {
  audioUnlocked = true
  const unlockHandler = () => {
    const ctx = getAudioContext()
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {})
    }
  }
  window.addEventListener('pointerdown', unlockHandler, { passive: true })
  window.addEventListener('keydown', unlockHandler, { passive: true })
}

export const isSoundEnabled = () => {
  try {
    const val = localStorage.getItem('tabletap_sound_enabled')
    return val === null ? true : val === 'true'
  } catch {
    return true
  }
}

export const setSoundEnabled = (enabled) => {
  try {
    localStorage.setItem('tabletap_sound_enabled', enabled ? 'true' : 'false')
  } catch {}
  if (!enabled) {
    stopWaiterAlertLoop()
  }
}

/**
 * Play a double-chime ding for new incoming orders
 */
export const playOrderChime = () => {
  if (!isSoundEnabled()) return

  try {
    const ctx = ensureAudioUnlocked()
    if (!ctx) return

    const now = ctx.currentTime

    // First tone (high pitch, clear)
    const osc1 = ctx.createOscillator()
    const gain1 = ctx.createGain()
    osc1.type = 'sine'
    osc1.frequency.setValueAtTime(880, now) // A5
    gain1.gain.setValueAtTime(0.3, now)
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.3)
    osc1.connect(gain1)
    gain1.connect(ctx.destination)
    osc1.start(now)
    osc1.stop(now + 0.3)

    // Second tone (higher chime)
    const osc2 = ctx.createOscillator()
    const gain2 = ctx.createGain()
    osc2.type = 'sine'
    osc2.frequency.setValueAtTime(1174.66, now + 0.15) // D6
    gain2.gain.setValueAtTime(0.3, now + 0.15)
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.5)
    osc2.connect(gain2)
    gain2.connect(ctx.destination)
    osc2.start(now + 0.15)
    osc2.stop(now + 0.5)
  } catch (e) {
    console.warn('Audio alert could not play:', e)
  }
}

/**
 * Play a clear triple-chime service bell ring for waiter requests
 */
export const playServiceBellRing = () => {
  if (!isSoundEnabled()) return

  try {
    const ctx = ensureAudioUnlocked()
    if (!ctx) return

    const now = ctx.currentTime
    const notes = [
      { freq: 987.77, start: 0, dur: 0.25 }, // B5
      { freq: 1318.51, start: 0.14, dur: 0.28 }, // E6
      { freq: 1567.98, start: 0.28, dur: 0.45 }, // G6
    ]

    for (const n of notes) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(n.freq, now + n.start)
      gain.gain.setValueAtTime(0.32, now + n.start)
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.dur)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + n.start)
      osc.stop(now + n.start + n.dur)
    }
  } catch (e) {
    console.warn('Service bell sound could not play:', e)
  }
}

/**
 * Start a repeating waiter service bell alert loop until Attend is clicked
 */
export const startWaiterAlertLoop = () => {
  if (!isSoundEnabled()) return
  playServiceBellRing()
  if (waiterLoopTimer) return
  waiterLoopTimer = setInterval(() => {
    if (!isSoundEnabled()) {
      stopWaiterAlertLoop()
      return
    }
    playServiceBellRing()
  }, 2200)
}

/**
 * Stop the repeating waiter service bell alert loop
 */
export const stopWaiterAlertLoop = () => {
  if (waiterLoopTimer) {
    clearInterval(waiterLoopTimer)
    waiterLoopTimer = null
  }
}
