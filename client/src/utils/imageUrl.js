/**
 * Resolve an image URL: handles external URLs (https://) and local server-served
 * upload paths (/uploads/...) across development, LAN testing, and production.
 */
export function resolveImageUrl(pathOrUrl) {
  if (!pathOrUrl) return ''
  if (/^https?:\/\//i.test(pathOrUrl) || pathOrUrl.startsWith('data:')) {
    return pathOrUrl
  }
  const cleanPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`

  // Frontend static assets in /public/landing/ are always served same-origin (never from API host)
  if (cleanPath.startsWith('/landing/')) {
    return cleanPath
  }

  if (import.meta.env.DEV) {
    const envUrl = import.meta.env.VITE_API_URL
    if (envUrl && !envUrl.includes('localhost') && !envUrl.includes('127.0.0.1')) {
      return `${envUrl.replace(/\/$/, '')}${cleanPath}`
    }
    // Same-origin relative path served via Vite's /uploads proxy
    return cleanPath
  }

  // Production: use VITE_API_URL if configured, otherwise relative path
  const base = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
  return base ? `${base}${cleanPath}` : cleanPath
}
