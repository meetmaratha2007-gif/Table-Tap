import path from 'path'
import fs from 'fs'
import crypto from 'crypto'
import sharp from 'sharp'

// Determine upload directory: default to ./uploads relative to cwd, or env UPLOAD_DIR
const getUploadDir = () => {
  const dir = process.env.UPLOAD_DIR || './uploads'
  return path.resolve(process.cwd(), dir)
}

export const UPLOAD_DIR = getUploadDir()

// Ensure upload base directory exists and sync bundled demo-dishes to persistent disk if needed
export const initUploadDir = () => {
  try {
    if (!fs.existsSync(UPLOAD_DIR)) {
      fs.mkdirSync(UPLOAD_DIR, { recursive: true })
    }

    const bundledDemoDir = path.resolve(process.cwd(), './uploads/demo-dishes')
    const targetDemoDir = path.join(UPLOAD_DIR, 'demo-dishes')
    if (fs.existsSync(bundledDemoDir) && path.resolve(bundledDemoDir) !== path.resolve(targetDemoDir)) {
      if (!fs.existsSync(targetDemoDir)) {
        fs.mkdirSync(targetDemoDir, { recursive: true })
      }
      for (const file of fs.readdirSync(bundledDemoDir)) {
        const src = path.join(bundledDemoDir, file)
        const dest = path.join(targetDemoDir, file)
        if (!fs.existsSync(dest) && fs.statSync(src).isFile()) {
          fs.copyFileSync(src, dest)
        }
      }
    }
  } catch (err) {
    console.error('Failed to initialize upload directory:', err.message)
  }
}

/**
 * Validate image magic bytes:
 * Accepts ONLY JPEG, PNG, and WebP.
 * Strictly rejects GIF, SVG, executable binaries, text files, etc.
 */
export const validateImageMagicBytes = (buffer) => {
  if (!buffer || buffer.length < 12) return false

  // 1. JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpeg'
  }

  // 2. PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'png'
  }

  // 3. WebP: RIFF ... WEBP
  const riff = buffer.subarray(0, 4).toString('ascii')
  const webp = buffer.subarray(8, 12).toString('ascii')
  if (riff === 'RIFF' && webp === 'WEBP') {
    return 'webp'
  }

  return false
}

/**
 * Process image with sharp and save main WebP and thumbnail WebP.
 * - Cover-crop 800x600 (quality 80)
 * - Thumbnail 400x300 (quality 80)
 * - EXIF rotation, metadata stripped
 * - limitInputPixels ~40 megapixels
 */
export const processAndSaveDishImage = async (buffer, restaurantId) => {
  const restaurantDir = path.join(UPLOAD_DIR, restaurantId.toString())
  if (!fs.existsSync(restaurantDir)) {
    fs.mkdirSync(restaurantDir, { recursive: true })
  }

  const randomHex = crypto.randomBytes(16).toString('hex')
  const mainFilename = `${randomHex}.webp`
  const thumbFilename = `${randomHex}_t.webp`

  const mainFilePath = path.join(restaurantDir, mainFilename)
  const thumbFilePath = path.join(restaurantDir, thumbFilename)

  const limitInputPixels = 40000000 // 40 MP

  // 800x600 cover-crop WebP
  await sharp(buffer, { limitInputPixels })
    .rotate() // rotate according to EXIF
    .resize(800, 600, {
      fit: 'cover',
      position: 'centre',
    })
    .webp({ quality: 80 })
    .toFile(mainFilePath)

  // 400x300 cover-crop WebP thumbnail
  await sharp(buffer, { limitInputPixels })
    .rotate()
    .resize(400, 300, {
      fit: 'cover',
      position: 'centre',
    })
    .webp({ quality: 80 })
    .toFile(thumbFilePath)

  return {
    url: `/uploads/${restaurantId}/${mainFilename}`,
    thumbUrl: `/uploads/${restaurantId}/${thumbFilename}`,
  }
}

/**
 * Safely delete image files associated with a URL
 */
export const deleteImageFiles = (imageUrl, thumbUrl) => {
  const deleteSingle = (relUrl) => {
    if (!relUrl || !relUrl.startsWith('/uploads/')) return
    try {
      const sanitized = relUrl.replace(/^\/uploads\//, '')
      // Check for path traversal attempts
      const safePath = path.resolve(UPLOAD_DIR, sanitized)
      if (safePath.startsWith(UPLOAD_DIR) && fs.existsSync(safePath)) {
        fs.unlinkSync(safePath)
      }
    } catch (err) {
      console.warn('Could not delete image file:', err.message)
    }
  }

  deleteSingle(imageUrl)
  deleteSingle(thumbUrl)
}

/**
 * Count total stored images for a restaurant (soft limit 400)
 */
export const countRestaurantImages = (restaurantId) => {
  try {
    const restaurantDir = path.join(UPLOAD_DIR, restaurantId.toString())
    if (!fs.existsSync(restaurantDir)) return 0
    const files = fs.readdirSync(restaurantDir)
    // Filter non-thumbnails to count dishes
    return files.filter((f) => f.endsWith('.webp') && !f.endsWith('_t.webp')).length
  } catch (err) {
    return 0
  }
}

/**
 * Process restaurant logo image (400x400 contain WebP, preserving aspect ratio & transparency)
 */
export const processAndSaveLogoImage = async (buffer, restaurantId) => {
  const restaurantDir = path.join(UPLOAD_DIR, restaurantId.toString())
  if (!fs.existsSync(restaurantDir)) {
    fs.mkdirSync(restaurantDir, { recursive: true })
  }

  const randomHex = crypto.randomBytes(12).toString('hex')
  const filename = `logo_${randomHex}.webp`
  const filePath = path.join(restaurantDir, filename)

  await sharp(buffer, { limitInputPixels: 40000000 })
    .rotate()
    .resize(400, 400, {
      fit: 'contain',
      background: { r: 255, g: 255, b: 255, alpha: 0 },
    })
    .webp({ quality: 88 })
    .toFile(filePath)

  return `/uploads/${restaurantId}/${filename}`
}

/**
 * Process restaurant ordering-screen hero banner image (1200x480 cover WebP)
 */
export const processAndSaveBannerImage = async (buffer, restaurantId) => {
  const restaurantDir = path.join(UPLOAD_DIR, restaurantId.toString())
  if (!fs.existsSync(restaurantDir)) {
    fs.mkdirSync(restaurantDir, { recursive: true })
  }

  const randomHex = crypto.randomBytes(12).toString('hex')
  const filename = `banner_${randomHex}.webp`
  const filePath = path.join(restaurantDir, filename)

  await sharp(buffer, { limitInputPixels: 40000000 })
    .rotate()
    .resize(1200, 480, {
      fit: 'cover',
      position: 'centre',
    })
    .webp({ quality: 84 })
    .toFile(filePath)

  return `/uploads/${restaurantId}/${filename}`
}
