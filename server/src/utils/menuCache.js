/**
 * In-memory TTL Cache for Public Menu Responses
 * Default TTL: 10 seconds per restaurant slug
 */

const cache = new Map() // slug -> { data, expiresAt, restaurantId }
const restaurantSlugMap = new Map() // restaurantId -> Set<slug>

const DEFAULT_TTL_MS = 10 * 1000 // 10 seconds

export const getMenuCache = (slug) => {
  if (!slug) return null
  const entry = cache.get(slug.toLowerCase().trim())
  if (!entry) return null

  if (Date.now() > entry.expiresAt) {
    cache.delete(slug.toLowerCase().trim())
    return null
  }

  return entry.data
}

export const setMenuCache = (slug, data, restaurantId = null, ttlMs = DEFAULT_TTL_MS) => {
  if (!slug) return
  const normalizedSlug = slug.toLowerCase().trim()
  const cleanId = restaurantId ? restaurantId.toString() : null

  cache.set(normalizedSlug, {
    data,
    expiresAt: Date.now() + ttlMs,
    restaurantId: cleanId,
  })

  if (cleanId) {
    if (!restaurantSlugMap.has(cleanId)) {
      restaurantSlugMap.set(cleanId, new Set())
    }
    restaurantSlugMap.get(cleanId).add(normalizedSlug)
  }
}

/**
 * Invalidate cache for a restaurant whenever its categories, items, or availability changes
 * @param {string|ObjectId} restaurantId
 * @param {string} [slug]
 */
export const clearMenuCache = (restaurantId = null, slug = null) => {
  if (slug) {
    cache.delete(slug.toLowerCase().trim())
  }

  if (restaurantId) {
    const cleanId = restaurantId.toString()
    const slugs = restaurantSlugMap.get(cleanId)
    if (slugs) {
      slugs.forEach(s => cache.delete(s))
      restaurantSlugMap.delete(cleanId)
    }

    // Also check any cache entry directly
    for (const [key, val] of cache.entries()) {
      if (val.restaurantId === cleanId) {
        cache.delete(key)
      }
    }
  }
}

export const clearAllMenuCache = () => {
  cache.clear()
  restaurantSlugMap.clear()
}
