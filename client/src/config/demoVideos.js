/**
 * Centralized TableTap demo walkthrough video configuration.
 * Supports:
 * 1. Cloudinary Embed URLs: https://player.cloudinary.com/embed/?cloud_name=...&public_id=...
 * 2. Direct MP4 / WebM URLs: https://res.cloudinary.com/.../video/upload/.../file.mp4
 * 3. YouTube / Vimeo links
 */
export function parseVideoSource(rawUrl) {
  const input = String(rawUrl || '').trim()
  if (!input) return { type: 'none', src: '' }

  // Convert Cloudinary embed link into high-quality direct MP4 CDN stream
  if (input.includes('player.cloudinary.com/embed')) {
    try {
      const parsed = new URL(input)
      const cloudName = parsed.searchParams.get('cloud_name')
      const publicId = parsed.searchParams.get('public_id')
      if (cloudName && publicId) {
        return {
          type: 'mp4',
          src: `https://res.cloudinary.com/${encodeURIComponent(cloudName)}/video/upload/${publicId}.mp4`,
          poster: `https://res.cloudinary.com/${encodeURIComponent(cloudName)}/video/upload/so_1,f_jpg/${publicId}.jpg`,
        }
      }
    } catch {
      // Fallback to iframe embed if URL parsing fails
    }
    return { type: 'iframe', src: input }
  }

  // YouTube watch / share links -> embed URL
  const ytMatch = input.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{6,})/i
  )
  if (ytMatch?.[1]) {
    return {
      type: 'iframe',
      src: `https://www.youtube.com/embed/${ytMatch[1]}?rel=0`,
    }
  }

  return { type: 'mp4', src: input, poster: '' }
}

export const DEMO_VIDEOS = [
  {
    id: 'tabletap-overview',
    badge: 'Product Walkthrough',
    badgeHi: 'लाइव डेमो वीडियो',
    title: 'Complete TableTap Experience',
    titleHi: 'TableTap कैसे काम करता है',
    duration: '1:36',
    url: 'https://player.cloudinary.com/embed/?cloud_name=oxhfcd4o&public_id=lv_0_20261220221100_1',
    description:
      'Watch how guests scan the table QR, customize spice, allergies & deals, and send instant live orders to your kitchen & waiter counter.',
    descriptionHi:
      'देखें कि ग्राहक कैसे टेबल QR स्कैन करके अपनी पसंद के हिसाब से ऑर्डर भेजते हैं और कैसे किचन व वेटर काउंटर पर तुरंत अलर्ट आता है।',
  },
]
