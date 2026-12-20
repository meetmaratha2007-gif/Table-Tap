/**
 * Preset restaurant brand colors for Settings picker
 */
export const BRAND_COLOR_PRESETS = [
  { name: 'TableTap Orange', hex: '#f97316' },
  { name: 'Emerald Leaf', hex: '#10b981' },
  { name: 'Royal Indigo', hex: '#6366f1' },
  { name: 'Crimson Rose', hex: '#e11d48' },
  { name: 'Saffron Gold', hex: '#d97706' },
  { name: 'Espresso Dark', hex: '#1e293b' },
]

function hexToRgb(hex) {
  const clean = String(hex || '#f97316').replace('#', '')
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return { r: 249, g: 115, b: 22 }
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  }
}

function mixHex(rgb, target, weight) {
  const r = Math.round(rgb.r * (1 - weight) + target.r * weight)
  const g = Math.round(rgb.g * (1 - weight) + target.g * weight)
  const b = Math.round(rgb.b * (1 - weight) + target.b * weight)
  return `rgb(${r}, ${g}, ${b})`
}

/**
 * Apply brand color CSS variables dynamically to the document root
 */
export function applyBrandColor(brandHex = '#f97316') {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  const hex = /^#[0-9a-fA-F]{6}$/.test(String(brandHex || '')) ? brandHex : '#f97316'

  if (hex.toLowerCase() === '#f97316') {
    root.removeAttribute('data-custom-brand')
    return
  }

  const rgb = hexToRgb(hex)
  const white = { r: 255, g: 255, b: 255 }
  const black = { r: 15, g: 23, b: 42 }

  root.style.setProperty('--brand-50', mixHex(rgb, white, 0.92))
  root.style.setProperty('--brand-100', mixHex(rgb, white, 0.82))
  root.style.setProperty('--brand-200', mixHex(rgb, white, 0.65))
  root.style.setProperty('--brand-300', mixHex(rgb, white, 0.45))
  root.style.setProperty('--brand-400', mixHex(rgb, white, 0.22))
  root.style.setProperty('--brand-500', hex)
  root.style.setProperty('--brand-600', mixHex(rgb, black, 0.14))
  root.style.setProperty('--brand-700', mixHex(rgb, black, 0.28))
  root.style.setProperty('--brand-rgb', `${rgb.r}, ${rgb.g}, ${rgb.b}`)
  root.setAttribute('data-custom-brand', 'true')
}
