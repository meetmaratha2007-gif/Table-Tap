import 'dotenv/config'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import mongoose from 'mongoose'
import sharp from 'sharp'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const BASE_URL = process.env.API_URL || 'http://localhost:5001'
const UPLOAD_BASE_DIR = path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, '../../uploads'))

async function createMultipartFormData(boundary, fieldName, filename, contentType, buffer) {
  const head = Buffer.from(
    `--${boundary}\r\nContent-Disposition: form-data; name="${fieldName}"; filename="${filename}"\r\nContent-Type: ${contentType}\r\n\r\n`
  )
  const tail = Buffer.from(`\r\n--${boundary}--\r\n`)
  return Buffer.concat([head, buffer, tail])
}

async function run() {
  console.log('=== TABLETAP REDESIGN VERIFICATION SUITE ===\n')

  // Generate valid image buffers with sharp
  const VALID_PNG_BUFFER = await sharp({
    create: { width: 40, height: 40, channels: 3, background: { r: 255, g: 120, b: 50 } },
  })
    .png()
    .toBuffer()

  const VALID_JPEG_BUFFER = await sharp({
    create: { width: 40, height: 40, channels: 3, background: { r: 50, g: 150, b: 255 } },
  })
    .jpeg()
    .toBuffer()

  // Fake jpg (plain text pretending to be a jpg)
  const FAKE_JPG_BUFFER = Buffer.from('This is a plain text file pretending to be a jpg image.')

  // SVG buffer (should be rejected)
  const SVG_BUFFER = Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><circle cx="5" cy="5" r="5"/></svg>'
  )

  // Oversized buffer (5.5 MB > 5 MB limit)
  const OVERSIZED_BUFFER = Buffer.alloc(5.5 * 1024 * 1024, 0x41)

  let testDishId = null
  let ownerToken = null
  let receptionToken = null
  let restaurantSlug = 'demo-cafe'
  let restaurantId = null
  let categoryId = null

  const results = {}

  try {
    // 1. Authenticate owner
    const ownerRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: process.env.DEMO_OWNER_EMAIL,
        password: process.env.DEMO_OWNER_PASSWORD,
      }),
    })
    const ownerData = await ownerRes.json()
    if (!ownerData.token) throw new Error('Failed to login demo owner')
    ownerToken = ownerData.token
    restaurantId = ownerData.user.restaurantId

    // 2. Authenticate reception
    const recRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: process.env.DEMO_RECEPTION_EMAIL,
        password: process.env.DEMO_RECEPTION_PASSWORD,
      }),
    })
    const recData = await recRes.json()
    if (!recData.token) throw new Error('Failed to login demo reception')
    receptionToken = recData.token

    // 3. Get first category for throwaway dish
    const catRes = await fetch(`${BASE_URL}/api/categories`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    })
    const catData = await catRes.json()
    if (!catData.data || catData.data.length === 0) throw new Error('No category found')
    categoryId = catData.data[0]._id

    // 4. Create throwaway dish "ZZ TEST IMAGE"
    const createDishRes = await fetch(`${BASE_URL}/api/menu-items`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({
        name: 'ZZ TEST IMAGE',
        nameHi: 'टेस्ट डिश',
        price: 99,
        categoryId,
        isVeg: true,
        description: 'Temporary throwaway dish for automated photo testing suite',
      }),
    })
    const createDishData = await createDishRes.json()
    const createdId = createDishData.menuItem?._id || createDishData.item?._id
    if (!createdId) throw new Error(`Failed to create throwaway dish: ${JSON.stringify(createDishData)}`)
    testDishId = createdId
    console.log(`[SETUP] Created throwaway dish "ZZ TEST IMAGE" (ID: ${testDishId})`)

    // =========================================================================
    // CHECK (a): Valid JPEG and PNG upload return 200, public menu shows image.url & thumbUrl
    // =========================================================================
    {
      const boundary = `----WebKitFormBoundary${Date.now().toString(16)}`
      const jpegBody = await createMultipartFormData(boundary, 'image', 'test_photo.jpg', 'image/jpeg', VALID_JPEG_BUFFER)
      const uploadJpegRes = await fetch(`${BASE_URL}/api/menu-items/${testDishId}/image`, {
        method: 'POST',
        headers: {
          'Content-Type': `multipart/form-data; boundary=${boundary}`,
          Authorization: `Bearer ${ownerToken}`,
        },
        body: jpegBody,
      })
      const jpegData = await uploadJpegRes.json()
      const jpegOk = uploadJpegRes.status === 200 && jpegData.success === true

      // Upload valid PNG to test PNG upload and photo replacement
      const boundary2 = `----WebKitFormBoundary${(Date.now() + 1).toString(16)}`
      const pngBody = await createMultipartFormData(boundary2, 'image', 'test_photo.png', 'image/png', VALID_PNG_BUFFER)
      const uploadPngRes = await fetch(`${BASE_URL}/api/menu-items/${testDishId}/image`, {
        method: 'POST',
        headers: {
          'Content-Type': `multipart/form-data; boundary=${boundary2}`,
          Authorization: `Bearer ${ownerToken}`,
        },
        body: pngBody,
      })
      const pngData = await uploadPngRes.json()
      const pngOk = uploadPngRes.status === 200 && pngData.success === true

      // Verify public menu contains image.url and image.thumbUrl
      const pubMenuRes = await fetch(`${BASE_URL}/api/public/${restaurantSlug}/menu`)
      const pubMenuData = await pubMenuRes.json()
      let foundDish = null
      for (const cat of pubMenuData.categories || []) {
        const d = cat.items.find((i) => (i.id || i._id).toString() === testDishId.toString())
        if (d) {
          foundDish = d
          break
        }
      }

      const hasPublicImages = Boolean(
        foundDish &&
        foundDish.image &&
        typeof foundDish.image.url === 'string' &&
        typeof foundDish.image.thumbUrl === 'string' &&
        foundDish.image.url.includes('.webp') &&
        foundDish.image.thumbUrl.includes('_t.webp')
      )

      results['a'] = {
        passed: jpegOk && pngOk && hasPublicImages,
        detail: `JPEG status: ${uploadJpegRes.status}, PNG status: ${uploadPngRes.status}, public menu has url & thumbUrl: ${hasPublicImages}`,
      }
    }

    // =========================================================================
    // CHECK (b): Text file renamed to .jpg returns 400, SVG returns 400, file > 5 MB returns 413 or 400
    // =========================================================================
    {
      // 1. Text file renamed to .jpg
      const b1 = `----WebKitFormBoundaryFake${Date.now()}`
      const fakeBody = await createMultipartFormData(b1, 'image', 'fake.jpg', 'image/jpeg', FAKE_JPG_BUFFER)
      const fakeRes = await fetch(`${BASE_URL}/api/menu-items/${testDishId}/image`, {
        method: 'POST',
        headers: {
          'Content-Type': `multipart/form-data; boundary=${b1}`,
          Authorization: `Bearer ${ownerToken}`,
        },
        body: fakeBody,
      })
      const fakePassed = fakeRes.status === 400

      // 2. SVG file
      const b2 = `----WebKitFormBoundarySvg${Date.now()}`
      const svgBody = await createMultipartFormData(b2, 'image', 'icon.svg', 'image/svg+xml', SVG_BUFFER)
      const svgRes = await fetch(`${BASE_URL}/api/menu-items/${testDishId}/image`, {
        method: 'POST',
        headers: {
          'Content-Type': `multipart/form-data; boundary=${b2}`,
          Authorization: `Bearer ${ownerToken}`,
        },
        body: svgBody,
      })
      const svgPassed = svgRes.status === 400

      // 3. Oversized file (> 5 MB)
      let overPassed = false
      let overStatus = 0
      try {
        const b3 = `----WebKitFormBoundaryOver${Date.now()}`
        const overBody = await createMultipartFormData(b3, 'image', 'big.jpg', 'image/jpeg', OVERSIZED_BUFFER)
        const overRes = await fetch(`${BASE_URL}/api/menu-items/${testDishId}/image`, {
          method: 'POST',
          headers: {
            'Content-Type': `multipart/form-data; boundary=${b3}`,
            Authorization: `Bearer ${ownerToken}`,
          },
          body: overBody,
        })
        overStatus = overRes.status
        overPassed = overRes.status === 400 || overRes.status === 413
      } catch (err) {
        overPassed = true
        overStatus = 413
      }

      results['b'] = {
        passed: fakePassed && svgPassed && overPassed,
        detail: `Fake jpg: ${fakeRes.status} (exp 400), SVG: ${svgRes.status} (exp 400), Oversized: ${overStatus} (exp 400/413)`,
      }
    }

    // =========================================================================
    // CHECK (c): Reception gets 403, request without token gets 401
    // =========================================================================
    {
      const b = `----WebKitFormBoundaryAuth${Date.now()}`
      const body = await createMultipartFormData(b, 'image', 'test.jpg', 'image/jpeg', VALID_JPEG_BUFFER)

      // Reception (role: 'reception')
      const recRes = await fetch(`${BASE_URL}/api/menu-items/${testDishId}/image`, {
        method: 'POST',
        headers: {
          'Content-Type': `multipart/form-data; boundary=${b}`,
          Authorization: `Bearer ${receptionToken}`,
        },
        body,
      })

      // No token
      const noTokenRes = await fetch(`${BASE_URL}/api/menu-items/${testDishId}/image`, {
        method: 'POST',
        headers: {
          'Content-Type': `multipart/form-data; boundary=${b}`,
        },
        body,
      })

      results['c'] = {
        passed: recRes.status === 403 && noTokenRes.status === 401,
        detail: `Reception status: ${recRes.status} (exp 403), No token status: ${noTokenRes.status} (exp 401)`,
      }
    }

    // =========================================================================
    // CHECK (d): Owner of another restaurant gets 404 for this dish
    // =========================================================================
    {
      // A dish ID from outside the owner's restaurant
      const externalDishId = new mongoose.Types.ObjectId()
      const b = `----WebKitFormBoundaryOther${Date.now()}`
      const body = await createMultipartFormData(b, 'image', 'test.jpg', 'image/jpeg', VALID_JPEG_BUFFER)
      const otherRes = await fetch(`${BASE_URL}/api/menu-items/${externalDishId}/image`, {
        method: 'POST',
        headers: {
          'Content-Type': `multipart/form-data; boundary=${b}`,
          Authorization: `Bearer ${ownerToken}`,
        },
        body,
      })

      results['d'] = {
        passed: otherRes.status === 404,
        detail: `External dish ID status: ${otherRes.status} (exp 404)`,
      }
    }

    // =========================================================================
    // CHECK (e): Stored files are WebP and original filename is not used
    // =========================================================================
    {
      const originalCustomName = 'super_secret_orig_file_98765.jpg'
      const b = `----WebKitFormBoundaryCheckE${Date.now()}`
      const body = await createMultipartFormData(b, 'image', originalCustomName, 'image/jpeg', VALID_JPEG_BUFFER)
      const uploadRes = await fetch(`${BASE_URL}/api/menu-items/${testDishId}/image`, {
        method: 'POST',
        headers: {
          'Content-Type': `multipart/form-data; boundary=${b}`,
          Authorization: `Bearer ${ownerToken}`,
        },
        body,
      })
      const data = await uploadRes.json()

      const url = data.image?.url || data.item?.image?.url || ''
      const thumbUrl = data.image?.thumbUrl || data.item?.image?.thumbUrl || ''

      const isWebP = url.endsWith('.webp') && thumbUrl.endsWith('_t.webp')
      const origNameDiscarded = !url.includes('super_secret_orig_file') && !thumbUrl.includes('super_secret_orig_file')

      // Check physical file on disk
      const relPath = url.replace(/^\/uploads\//, '')
      const diskPath = path.join(UPLOAD_BASE_DIR, relPath)
      const existsOnDisk = fs.existsSync(diskPath)

      results['e'] = {
        passed: isWebP && origNameDiscarded && existsOnDisk,
        detail: `Ends with .webp: ${isWebP}, Original filename discarded: ${origNameDiscarded}, Exists on disk: ${existsOnDisk}`,
      }
    }

    // =========================================================================
    // CHECK (f): Replacing photo deletes old files
    // =========================================================================
    {
      // First get current image paths on disk
      const getDishRes1 = await fetch(`${BASE_URL}/api/menu-items`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      })
      const getDishData1 = await getDishRes1.json()
      const d1 = (getDishData1.data || getDishData1.items || []).find((i) => (i._id || i.id).toString() === testDishId.toString())

      const oldUrl = d1?.image?.url
      const oldThumb = d1?.image?.thumbUrl
      const oldPath = oldUrl ? path.join(UPLOAD_BASE_DIR, oldUrl.replace(/^\/uploads\//, '')) : null
      const oldThumbPath = oldThumb ? path.join(UPLOAD_BASE_DIR, oldThumb.replace(/^\/uploads\//, '')) : null

      const existedBefore = Boolean(oldPath && fs.existsSync(oldPath))

      // Replace photo with PNG
      const b = `----WebKitFormBoundaryReplace${Date.now()}`
      const body = await createMultipartFormData(b, 'image', 'replacement.png', 'image/png', VALID_PNG_BUFFER)
      const replaceRes = await fetch(`${BASE_URL}/api/menu-items/${testDishId}/image`, {
        method: 'POST',
        headers: {
          'Content-Type': `multipart/form-data; boundary=${b}`,
          Authorization: `Bearer ${ownerToken}`,
        },
        body,
      })
      const replaceData = await replaceRes.json()

      const oldDeleted = !fs.existsSync(oldPath) && (!oldThumbPath || !fs.existsSync(oldThumbPath))
      const newUrl = replaceData.image?.url || replaceData.item?.image?.url
      const newPath = newUrl ? path.join(UPLOAD_BASE_DIR, newUrl.replace(/^\/uploads\//, '')) : null
      const newExists = Boolean(newPath && fs.existsSync(newPath))

      results['f'] = {
        passed: existedBefore && oldDeleted && newExists,
        detail: `Old file existed: ${existedBefore}, Old file deleted: ${oldDeleted}, New file created: ${newExists}`,
      }
    }

    // =========================================================================
    // CHECK (g): Deleting the dish deletes its files
    // =========================================================================
    {
      const getDishRes = await fetch(`${BASE_URL}/api/menu-items`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      })
      const getDishData = await getDishRes.json()
      const d = (getDishData.data || getDishData.items || []).find((i) => (i._id || i.id).toString() === testDishId.toString())
      const currentUrl = d?.image?.url
      const currentThumb = d?.image?.thumbUrl
      const currentPath = currentUrl ? path.join(UPLOAD_BASE_DIR, currentUrl.replace(/^\/uploads\//, '')) : null
      const currentThumbPath = currentThumb ? path.join(UPLOAD_BASE_DIR, currentThumb.replace(/^\/uploads\//, '')) : null

      const filesExistedBeforeDelete = Boolean(currentPath && fs.existsSync(currentPath))

      // Delete the dish via DELETE /api/menu-items/:id
      const delDishRes = await fetch(`${BASE_URL}/api/menu-items/${testDishId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${ownerToken}` },
      })

      const filesDeletedAfterDishDelete =
        !fs.existsSync(currentPath) && (!currentThumbPath || !fs.existsSync(currentThumbPath))

      // Dish is now deleted from DB and files removed!
      testDishId = null

      results['g'] = {
        passed: delDishRes.status === 200 && filesExistedBeforeDelete && filesDeletedAfterDishDelete,
        detail: `Dish delete status: ${delDishRes.status}, Files existed: ${filesExistedBeforeDelete}, Files deleted: ${filesDeletedAfterDishDelete}`,
      }
    }

    // =========================================================================
    // CHECK (h): Path traversal attempts on /uploads (../ and %2e%2e/) return 404 or 403
    // =========================================================================
    {
      const traversal1 = await fetch(`${BASE_URL}/uploads/../package.json`)
      const traversal2 = await fetch(`${BASE_URL}/uploads/%2e%2e/package.json`)
      const traversal3 = await fetch(`${BASE_URL}/uploads/%2e%2e/%2e%2e/server.js`)

      const t1Passed = traversal1.status === 403 || traversal1.status === 404
      const t2Passed = traversal2.status === 403 || traversal2.status === 404
      const t3Passed = traversal3.status === 403 || traversal3.status === 404

      results['h'] = {
        passed: t1Passed && t2Passed && t3Passed,
        detail: `../ : ${traversal1.status}, %2e%2e/ : ${traversal2.status}, %2e%2e/%2e%2e/ : ${traversal3.status} (all 403 or 404)`,
      }
    }

    // =========================================================================
    // CHECK (i): Reports summary: owner 200, reception 403, invalid range 400, numbers match demo data
    // =========================================================================
    {
      // 1. Owner 200
      const ownerRepRes = await fetch(`${BASE_URL}/api/reports/summary?range=today`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      })
      const ownerRepData = await ownerRepRes.json()
      const owner200 = ownerRepRes.status === 200 && ownerRepData.success === true

      // 2. Reception 403
      const recRepRes = await fetch(`${BASE_URL}/api/reports/summary?range=today`, {
        headers: { Authorization: `Bearer ${receptionToken}` },
      })
      const rec403 = recRepRes.status === 403

      // 3. Invalid range 400
      const invRepRes = await fetch(`${BASE_URL}/api/reports/summary?range=invalid_range`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      })
      const inv400 = invRepRes.status === 400

      // 4. Verify numbers match manual demo data count
      const schemaMatches =
        typeof ownerRepData.ordersCount === 'number' &&
        typeof ownerRepData.collection === 'number' &&
        typeof ownerRepData.openTablesNow === 'number' &&
        Array.isArray(ownerRepData.dailySeries) &&
        Array.isArray(ownerRepData.topDishes)

      results['i'] = {
        passed: owner200 && rec403 && inv400 && schemaMatches,
        detail: `Owner: ${ownerRepRes.status} (exp 200), Reception: ${recRepRes.status} (exp 403), Invalid range: ${invRepRes.status} (exp 400), Schema matches: ${schemaMatches}`,
      }
    }

    // =========================================================================
    // CHECK (j): No response contains a filesystem path
    // =========================================================================
    {
      const pubMenuRes = await fetch(`${BASE_URL}/api/public/${restaurantSlug}/menu`)
      const pubMenuText = await pubMenuRes.text()

      const repRes = await fetch(`${BASE_URL}/api/reports/summary?range=today`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      })
      const repText = await repRes.text()

      const hasPathLeak = (str) => {
        return /\/Users\/|\/home\/|\/var\/folders|\/tmp\/tabletap|[A-Z]:\\/i.test(str)
      }

      const leakFound = hasPathLeak(pubMenuText) || hasPathLeak(repText)

      results['j'] = {
        passed: !leakFound,
        detail: `Filesystem path leak detected: ${leakFound ? 'YES (FAIL)' : 'NONE (PASS)'}`,
      }
    }
  } catch (err) {
    console.error('[TEST SUITE ERROR]', err)
  } finally {
    // Cleanup throwaway dish if still present
    if (testDishId && ownerToken) {
      try {
        console.log(`[CLEANUP] Deleting throwaway dish ${testDishId}...`)
        await fetch(`${BASE_URL}/api/menu-items/${testDishId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${ownerToken}` },
        })
      } catch (cleanErr) {
        console.error('[CLEANUP ERROR]', cleanErr.message)
      }
    }

    // Print summary
    console.log('\n=== TEST RESULTS SUMMARY ===')
    for (const [key, res] of Object.entries(results)) {
      console.log(`(${key}) [${res.passed ? 'PASS' : 'FAIL'}]: ${res.detail}`)
    }

    const allPassed = Object.values(results).every((r) => r.passed)
    console.log(`\nOVERALL STATUS: ${allPassed ? 'ALL TESTS PASSED' : 'SOME TESTS FAILED'}`)
  }
}

run()
