import crypto from 'crypto'
import os from 'os'

/**
 * Detect local active WiFi/Ethernet LAN IPv4 address
 * for seamless QR scanning on physical mobile phones connected to same WiFi.
 */
export const getLocalNetworkIp = () => {
  try {
    const nets = os.networkInterfaces()
    for (const name of Object.keys(nets)) {
      for (const net of nets[name]) {
        if (net.family === 'IPv4' && !net.internal) {
          return net.address
        }
      }
    }
  } catch {}
  return null
}

/**
 * Generate a cryptographically strong, URL-safe QR security token
 * 32 characters hexadecimal
 */
export const generateQrToken = () => {
  return crypto.randomBytes(16).toString('hex')
}

/**
 * Timing-safe comparison of QR tokens to prevent timing attacks
 * @param {string} tokenA
 * @param {string} tokenB
 * @returns {boolean}
 */
export const safeTokenCompare = (tokenA, tokenB) => {
  if (typeof tokenA !== 'string' || typeof tokenB !== 'string') return false
  const cleanA = tokenA.trim()
  const cleanB = tokenB.trim()
  const bufA = Buffer.from(cleanA)
  const bufB = Buffer.from(cleanB)
  if (bufA.length === 0 || bufA.length !== bufB.length) return false
  return crypto.timingSafeEqual(bufA, bufB)
}

/**
 * Get base application URL for customer QR scans
 * Priority: In dev, prefer LAN IP over localhost so phones on same WiFi can open QR;
 * In production or when explicitly configured with non-localhost domain, use PUBLIC_APP_URL.
 */
export const getPublicAppUrl = () => {
  let url = process.env.PUBLIC_APP_URL

  // If in development and PUBLIC_APP_URL is not set or points to localhost/LAN IP,
  // automatically use the Mac's active live WiFi IP so phones on the same WiFi can scan and open!
  if (process.env.NODE_ENV !== 'production') {
    if (
      !url ||
      url.includes('localhost') ||
      url.includes('127.0.0.1') ||
      /^https?:\/\/(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(url)
    ) {
      const lanIp = getLocalNetworkIp()
      if (lanIp) {
        return `http://${lanIp}:5173`
      }
    }
  }

  url = url || (process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',')[0].trim() : 'http://localhost:5173')
  return url.replace(/\/+$/, '')
}

const TUNNEL_DOMAINS = [
  'try' + 'cloudflare.com',
  'ngrok.io',
  'ngrok-free.app',
  'loca.lt',
  'lhr.life',
  'serveo.net',
]

/**
 * Check if the configured base URL is safe for real customer printing
 * Safe = Must be HTTPS, NOT localhost/127.0.0.1, NOT private LAN IP, and NOT a temporary tunnel
 * @param {string} [url]
 * @returns {{ safe: boolean, reason: string | null }}
 */
export const checkQrBaseUrlSafety = (url = null) => {
  const target = (url || getPublicAppUrl()).toLowerCase().trim()

  // 1. Must use HTTPS
  if (!target.startsWith('https://')) {
    return {
      safe: false,
      reason: 'URL does not use HTTPS (insecure HTTP). Real customer QR codes require HTTPS.',
    }
  }

  // 2. Must not be localhost or loopback
  if (target.includes('localhost') || target.includes('127.0.0.1')) {
    return {
      safe: false,
      reason: 'URL points to localhost / 127.0.0.1 (not reachable outside this machine).',
    }
  }

  // 3. Must not be private LAN IPs (10.x, 192.168.x, 172.16-31.x)
  const privateIpRegex = /(?:^|\/\/)(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(?::|\/|$)/
  if (privateIpRegex.test(target)) {
    return {
      safe: false,
      reason: 'URL uses a private local network IP (e.g. 192.168.x.x or 10.x.x.x).',
    }
  }

  // 4. Must not be a temporary tunnel domain
  const matchedTunnel = TUNNEL_DOMAINS.find((domain) => target.includes(domain))
  if (matchedTunnel) {
    return {
      safe: false,
      reason: `URL uses a temporary development tunnel domain (${matchedTunnel}).`,
    }
  }

  return { safe: true, reason: null }
}

/**
 * Convenience boolean checker
 * @param {string} [url]
 * @returns {boolean}
 */
export const isUrlSafeForQr = (url = null) => {
  return checkQrBaseUrlSafety(url).safe
}

/**
 * Format full customer QR destination URL with security token
 * @param {string} slug Restaurant slug
 * @param {string|number} tableNumber
 * @param {string} qrToken
 */
export const formatTableQrUrl = (slug, tableNumber, qrToken) => {
  const baseUrl = getPublicAppUrl()
  return `${baseUrl}/r/${encodeURIComponent(slug)}/t/${encodeURIComponent(tableNumber)}?k=${encodeURIComponent(qrToken)}`
}
