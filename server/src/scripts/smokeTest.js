import 'dotenv/config'
import mongoose from 'mongoose'
import { io } from 'socket.io-client'

const BASE_URL = (process.env.BASE_URL || 'http://localhost:5001').replace(/\/+$/, '')
const RESTAURANT_SLUG = process.env.RESTAURANT_SLUG || 'demo-cafe'

// Remote execution safety check
const parsedUrl = new URL(BASE_URL)
const isLocal =
  parsedUrl.hostname === 'localhost' ||
  parsedUrl.hostname === '127.0.0.1' ||
  parsedUrl.hostname === '::1'

if (!isLocal && process.env.SMOKE_ALLOW_REMOTE !== 'true') {
  console.error('\n❌ Refusing to run smoke test against remote host without SMOKE_ALLOW_REMOTE=true\n')
  process.exit(1)
}

const credentials = {
  owner: {
    email: process.env.DEMO_OWNER_EMAIL,
    password: process.env.DEMO_OWNER_PASSWORD,
  },
  manager: {
    email: process.env.DEMO_MANAGER_EMAIL,
    password: process.env.DEMO_MANAGER_PASSWORD,
  },
  reception: {
    email: process.env.DEMO_RECEPTION_EMAIL,
    password: process.env.DEMO_RECEPTION_PASSWORD,
  },
  staff: {
    email: process.env.DEMO_STAFF_EMAIL,
    password: process.env.DEMO_STAFF_PASSWORD,
  },
}

const results = []
let anyRateLimitHit = false

function recordResult(stepNumber, stepName, passed, httpStatus, notes = '') {
  results.push({
    step: stepNumber,
    name: stepName,
    passed: Boolean(passed),
    status: httpStatus !== null && httpStatus !== undefined ? String(httpStatus) : '-',
    notes,
  })
}

// Monitored fetch helper to detect any unexpected 429
async function safeFetch(url, options = {}) {
  const res = await fetch(url, options)
  if (res.status === 429) {
    anyRateLimitHit = true
  }
  return res
}

async function runSmokeTests() {
  console.log(`\n============================================================`)
  console.log(`🧪 TableTap End-to-End Smoke Test Suite`)
  console.log(`   Target: ${BASE_URL} (Slug: ${RESTAURANT_SLUG})`)
  console.log(`============================================================\n`)

  const tokens = {}
  const tables = {}
  let testItem1 = null
  let testItem2 = null
  let restaurantId = null
  let step4SessionToken = null
  let initialSessionDoc = null
  const sessionsToClose = new Set()
  const ordersToDelete = new Set()
  const categoriesToDelete = new Set()
  const originalItemAvailability = new Map()

  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/tabletap'
  let db = null
  try {
    await mongoose.connect(mongoUri)
    db = mongoose.connection.db
  } catch (dbErr) {
    console.warn('⚠️ Warning: Direct DB connection could not be established:', dbErr.message)
  }

  const trackSessionId = (id) => {
    if (!id) return
    const objId = typeof id === 'string' && mongoose.Types.ObjectId.isValid(id)
      ? new mongoose.Types.ObjectId(id)
      : id
    const idStr = objId.toString()
    for (const existing of sessionsToClose) {
      if (existing.toString() === idStr) return
    }
    sessionsToClose.add(objId)
  }

  const trackSessionToken = async (token) => {
    if (!token || !db) return
    try {
      const s = await db.collection('tablesessions').findOne({ sessionToken: token.trim() })
      if (s && s._id) {
        trackSessionId(s._id)
      }
    } catch (_) {}
  }

  const trackOrderId = (id) => {
    if (!id) return
    const objId = typeof id === 'string' && mongoose.Types.ObjectId.isValid(id)
      ? new mongoose.Types.ObjectId(id)
      : id
    const idStr = objId.toString()
    for (const existing of ordersToDelete) {
      if (existing.toString() === idStr) return
    }
    ordersToDelete.add(objId)
  }

  const trackOrder = async ({ orderNumber, idempotencyKey, orderId } = {}) => {
    if (orderId) {
      trackOrderId(orderId)
      return
    }
    if (!db) return
    try {
      let ord = null
      if (orderNumber) {
        ord = await db.collection('orders').findOne({ orderNumber })
      } else if (idempotencyKey) {
        ord = await db.collection('orders').findOne({ idempotencyKey: idempotencyKey.trim() })
      }
      if (ord && ord._id) {
        trackOrderId(ord._id)
      }
    } catch (_) {}
  }

  const trackCategoryId = (id) => {
    if (!id) return
    const objId = typeof id === 'string' && mongoose.Types.ObjectId.isValid(id)
      ? new mongoose.Types.ObjectId(id)
      : id
    const idStr = objId.toString()
    for (const existing of categoriesToDelete) {
      if (existing.toString() === idStr) return
    }
    categoriesToDelete.add(objId)
  }

  try {
    // -------------------------------------------------------------------------
    // STEP 1: Health endpoint returns status ok and db up
    // -------------------------------------------------------------------------
    try {
      const res = await safeFetch(`${BASE_URL}/api/health`)
      const data = await res.json()
      const passed = res.status === 200 && data.status === 'ok' && data.db === 'up'
      recordResult(1, 'Health endpoint (status ok, db up)', passed, res.status)
    } catch (err) {
      recordResult(1, 'Health endpoint (status ok, db up)', false, 'ERR', err.message)
    }

    // -------------------------------------------------------------------------
    // STEP 2: Login owner, manager, reception, staff; wrong password returns 401
    // -------------------------------------------------------------------------
    try {
      let allLoginsOk = true
      let lastStatus = 200

      for (const role of ['owner', 'manager', 'reception', 'staff']) {
        const cred = credentials[role]
        if (!cred.email || !cred.password) {
          allLoginsOk = false
          break
        }
        const res = await safeFetch(`${BASE_URL}/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: cred.email, password: cred.password }),
        })
        lastStatus = res.status
        const data = await res.json()
        if (res.status === 200 && data.success && data.token) {
          tokens[role] = data.token
          if (!restaurantId && data.user?.restaurantId) {
            restaurantId = data.user.restaurantId
          }
        } else {
          allLoginsOk = false
          break
        }
      }

      // Wrong password test
      const wrongRes = await safeFetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: credentials.owner.email,
          password: 'IncorrectPassword999!',
        }),
      })

      const passed = allLoginsOk && wrongRes.status === 401
      recordResult(2, 'Login all roles (4 roles OK, wrong pass 401)', passed, lastStatus)
    } catch (err) {
      recordResult(2, 'Login all roles (4 roles OK, wrong pass 401)', false, 'ERR', err.message)
    }

    // Load tables QR tokens using manager token
    if (tokens.manager) {
      try {
        const tRes = await safeFetch(`${BASE_URL}/api/tables/qr/all`, {
          headers: { Authorization: `Bearer ${tokens.manager}` },
        })
        const tData = await tRes.json()
        if (Array.isArray(tData.data)) {
          for (const tbl of tData.data) {
            tables[String(tbl.number)] = tbl.qrToken
          }
        }
      } catch (_) {}
    }

    // -------------------------------------------------------------------------
    // STEP 3: Public menu for demo-cafe loads; response contains no tokens;
    // canOrder is false without table key k, true with correct k
    // -------------------------------------------------------------------------
    try {
      const menuResNoTable = await safeFetch(`${BASE_URL}/api/public/${RESTAURANT_SLUG}/menu`)
      const dataNoTable = await menuResNoTable.json()

      const rawJson = JSON.stringify(dataNoTable)
      const hasLeakedToken =
        rawJson.includes('"token"') ||
        rawJson.includes('"qrToken"') ||
        rawJson.includes('"sessionToken"') ||
        rawJson.includes('"password"')

      const t1Token = tables['1'] || ''

      const menuResNoKey = await safeFetch(`${BASE_URL}/api/public/${RESTAURANT_SLUG}/menu?table=1`)
      const dataNoKey = await menuResNoKey.json()

      const menuResWithKey = await safeFetch(
        `${BASE_URL}/api/public/${RESTAURANT_SLUG}/menu?table=1&k=${t1Token}`
      )
      const dataWithKey = await menuResWithKey.json()

      // Extract menu items for subsequent steps
      if (Array.isArray(dataNoTable.categories)) {
        for (const cat of dataNoTable.categories) {
          if (Array.isArray(cat.items) && cat.items.length > 0) {
            if (!testItem1 && cat.items[0]) testItem1 = cat.items[0]
            if (!testItem2 && cat.items[1]) testItem2 = cat.items[1]
          }
        }
      }

      const passed =
        menuResNoTable.status === 200 &&
        !hasLeakedToken &&
        dataNoKey.table?.canOrder === false &&
        dataWithKey.table?.canOrder === true &&
        Boolean(testItem1)

      recordResult(
        3,
        'Public menu loading & QR table key validation',
        passed,
        menuResWithKey.status
      )
    } catch (err) {
      recordResult(3, 'Public menu loading & QR table key validation', false, 'ERR', err.message)
    }

    // -------------------------------------------------------------------------
    // STEP 4: Order submission: without table token -> 403;
    // with token of another table -> 403; valid order -> 201
    // -------------------------------------------------------------------------
    let step4OrderId = null
    try {
      const t1Token = tables['1'] || ''
      const t2Token = tables['2'] || 'wrong-dummy-token-abc'

      // 1. Without token -> 403
      const resNoToken = await safeFetch(`${BASE_URL}/api/public/${RESTAURANT_SLUG}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tableNumber: '1',
          idempotencyKey: `smoke-no-token-${Date.now()}`,
          items: [{ menuItemId: testItem1.id, quantity: 1 }],
        }),
      })

      // 2. Token of another table -> 403
      const resWrongToken = await safeFetch(`${BASE_URL}/api/public/${RESTAURANT_SLUG}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tableNumber: '1',
          qrToken: t2Token,
          idempotencyKey: `smoke-wrong-token-${Date.now()}`,
          items: [{ menuItemId: testItem1.id, quantity: 1 }],
        }),
      })

      // 3. Valid order -> 201
      const keyValid = `smoke-valid-order-${Date.now()}`
      const resValid = await safeFetch(`${BASE_URL}/api/public/${RESTAURANT_SLUG}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tableNumber: '1',
          qrToken: t1Token,
          idempotencyKey: keyValid,
          items: [{ menuItemId: testItem1.id, quantity: 1 }],
        }),
      })
      const dataValid = await resValid.json()
      if (dataValid.sessionToken) {
        step4SessionToken = dataValid.sessionToken
        await trackSessionToken(step4SessionToken)
      }
      if (dataValid.order?.orderNumber) {
        await trackOrder({ orderNumber: dataValid.order.orderNumber, idempotencyKey: keyValid })
      }
      if (step4SessionToken && db) {
        initialSessionDoc = await db.collection('tablesessions').findOne({ sessionToken: step4SessionToken })
        if (initialSessionDoc?._id) trackSessionId(initialSessionDoc._id)
      }

      const passed =
        resNoToken.status === 403 &&
        resWrongToken.status === 403 &&
        resValid.status === 201 &&
        Boolean(step4SessionToken)

      recordResult(4, 'Order submission & QR token verification (403/403/201)', passed, resValid.status)
    } catch (err) {
      recordResult(4, 'Order submission & QR token verification (403/403/201)', false, 'ERR', err.message)
    }

    // -------------------------------------------------------------------------
    // STEP 5: Price tampering: order body with manipulated item price ->
    // server uses database price
    // -------------------------------------------------------------------------
    try {
      const t5Token = tables['5'] || tables['1'] || ''
      const tamperedPrice = 0.05 // Manipulated price in body
      const keyTamper = `smoke-tamper-${Date.now()}`

      const resTamper = await safeFetch(`${BASE_URL}/api/public/${RESTAURANT_SLUG}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tableNumber: '5',
          qrToken: t5Token,
          idempotencyKey: keyTamper,
          items: [{ menuItemId: testItem1.id, price: tamperedPrice, quantity: 1 }],
        }),
      })
      const dataTamper = await resTamper.json()
      if (dataTamper.sessionToken) {
        await trackSessionToken(dataTamper.sessionToken)
      }
      if (dataTamper.order?.orderNumber) {
        await trackOrder({ orderNumber: dataTamper.order.orderNumber, idempotencyKey: keyTamper })
      }
      const returnedItem = dataTamper.order?.items?.[0]

      const passed =
        resTamper.status === 201 &&
        returnedItem &&
        returnedItem.price === testItem1.price &&
        returnedItem.price !== tamperedPrice

      recordResult(5, 'Price tampering prevention (server uses DB price)', passed, resTamper.status)
    } catch (err) {
      recordResult(5, 'Price tampering prevention (server uses DB price)', false, 'ERR', err.message)
    }

    // -------------------------------------------------------------------------
    // STEP 6: Unavailable dish: toggle a dish unavailable (as reception),
    // customer order including it -> 409, toggle back available
    // -------------------------------------------------------------------------
    try {
      const t6Token = tables['6'] || tables['1'] || ''
      const targetItem = testItem2 || testItem1

      // Record original isAvailable value before toggling
      if (db && targetItem?.id) {
        const itemDoc = await db.collection('menuitems').findOne({ _id: new mongoose.Types.ObjectId(targetItem.id) })
        const origAvailable = itemDoc ? Boolean(itemDoc.isAvailable) : (targetItem.isAvailable !== undefined ? Boolean(targetItem.isAvailable) : true)
        originalItemAvailability.set(targetItem.id.toString(), origAvailable)
      } else if (targetItem?.id) {
        originalItemAvailability.set(targetItem.id.toString(), targetItem.isAvailable !== undefined ? Boolean(targetItem.isAvailable) : true)
      }

      // 1. Reception marks dish unavailable
      const resToggleOff = await safeFetch(
        `${BASE_URL}/api/menu-items/${targetItem.id}/availability`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${tokens.reception}`,
          },
          body: JSON.stringify({ isAvailable: false }),
        }
      )

      // 2. Customer attempts to order it -> 409
      const resOrderUnavail = await safeFetch(`${BASE_URL}/api/public/${RESTAURANT_SLUG}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tableNumber: '6',
          qrToken: t6Token,
          idempotencyKey: `smoke-unavail-${Date.now()}`,
          items: [{ menuItemId: targetItem.id, quantity: 1 }],
        }),
      })
      try {
        const dataUnavail = await resOrderUnavail.json()
        if (dataUnavail?.sessionToken) await trackSessionToken(dataUnavail.sessionToken)
      } catch (_) {}

      // 3. Reception marks dish available again (restoring original state)
      const origVal = originalItemAvailability.get(targetItem.id.toString()) ?? true
      const resToggleOn = await safeFetch(
        `${BASE_URL}/api/menu-items/${targetItem.id}/availability`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${tokens.reception}`,
          },
          body: JSON.stringify({ isAvailable: origVal }),
        }
      )

      const passed =
        resToggleOff.status === 200 &&
        resOrderUnavail.status === 409 &&
        resToggleOn.status === 200

      recordResult(6, 'Unavailable dish protection (toggle off -> 409 -> toggle on)', passed, resOrderUnavail.status)
    } catch (err) {
      recordResult(6, 'Unavailable dish protection (toggle off -> 409 -> toggle on)', false, 'ERR', err.message)
    }

    // -------------------------------------------------------------------------
    // STEP 7: Idempotency: duplicate submission with same idempotencyKey
    // returns existing order, creates only one
    // -------------------------------------------------------------------------
    try {
      const t7Token = tables['7'] || tables['1'] || ''
      const fixedKey = `smoke-idempotency-${Date.now()}`

      const res1 = await safeFetch(`${BASE_URL}/api/public/${RESTAURANT_SLUG}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tableNumber: '7',
          qrToken: t7Token,
          idempotencyKey: fixedKey,
          items: [{ menuItemId: testItem1.id, quantity: 1 }],
        }),
      })
      const data1 = await res1.json()
      if (data1.sessionToken) {
        await trackSessionToken(data1.sessionToken)
      }
      if (data1.order?.orderNumber) {
        await trackOrder({ orderNumber: data1.order.orderNumber, idempotencyKey: fixedKey })
      }

      const res2 = await safeFetch(`${BASE_URL}/api/public/${RESTAURANT_SLUG}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tableNumber: '7',
          qrToken: t7Token,
          idempotencyKey: fixedKey,
          items: [{ menuItemId: testItem1.id, quantity: 1 }],
        }),
      })
      const data2 = await res2.json()
      if (data2.sessionToken) {
        await trackSessionToken(data2.sessionToken)
      }
      if (data2.order?.orderNumber) {
        await trackOrder({ orderNumber: data2.order.orderNumber, idempotencyKey: fixedKey })
      }

      const passed =
        res1.status === 201 &&
        res2.status === 200 &&
        data2.idempotent === true &&
        data1.order?.orderNumber === data2.order?.orderNumber

      recordResult(7, 'Idempotency key enforcement (duplicate returns 200 existing)', passed, res2.status)
    } catch (err) {
      recordResult(7, 'Idempotency key enforcement (duplicate returns 200 existing)', false, 'ERR', err.message)
    }

    // -------------------------------------------------------------------------
    // STEP 8: Reorder: second order from same table while session active joins
    // existing session with isReorder: true, session total increases
    // -------------------------------------------------------------------------
    try {
      const t1Token = tables['1'] || ''
      const keyReorder = `smoke-reorder-${Date.now()}`
      const resReorder = await safeFetch(`${BASE_URL}/api/public/${RESTAURANT_SLUG}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tableNumber: '1',
          qrToken: t1Token,
          sessionToken: step4SessionToken,
          idempotencyKey: keyReorder,
          items: [{ menuItemId: testItem1.id, quantity: 2 }],
        }),
      })
      const dataReorder = await resReorder.json()
      if (dataReorder.sessionToken) {
        await trackSessionToken(dataReorder.sessionToken)
      }
      if (dataReorder.order?.orderNumber) {
        await trackOrder({ orderNumber: dataReorder.order.orderNumber, idempotencyKey: keyReorder })
      }

      // Fetch the session again from the database or authenticated session endpoint
      let updatedSessionDoc = null
      if (db && step4SessionToken) {
        updatedSessionDoc = await db.collection('tablesessions').findOne({ sessionToken: step4SessionToken })
      }

      const reorderAmount = dataReorder.order?.total || 0
      const initialTotal = initialSessionDoc?.total ?? 0
      const updatedTotal = updatedSessionDoc?.total ?? 0

      // Assert that its cumulative total increased by the reorder amount
      const totalIncreasedCorrectly =
        updatedSessionDoc &&
        updatedTotal > initialTotal &&
        Math.abs(updatedTotal - (initialTotal + reorderAmount)) < 0.05

      // Also assert isReorder is true and the session identity is unchanged
      const isReorderTrue = dataReorder.order?.isReorder === true
      const sessionIdentityUnchanged =
        Boolean(dataReorder.sessionToken) &&
        dataReorder.sessionToken === step4SessionToken &&
        (!updatedSessionDoc || !initialSessionDoc || updatedSessionDoc._id.toString() === initialSessionDoc._id.toString())

      const passed =
        resReorder.status === 201 &&
        isReorderTrue &&
        sessionIdentityUnchanged &&
        totalIncreasedCorrectly

      recordResult(8, 'Reorder in active session (isReorder: true)', passed, resReorder.status)
    } catch (err) {
      recordResult(8, 'Reorder in active session (isReorder: true)', false, 'ERR', err.message)
    }

    // -------------------------------------------------------------------------
    // STEP 9: Order state transitions: reception moves placed -> with_staff;
    // staff moves with_staff -> ready -> served; staff CANNOT cancel (403);
    // staff CANNOT view "placed" orders; invalid transition -> 400
    // -------------------------------------------------------------------------
    try {
      const t2Token = tables['2'] || ''
      const keyTrans = `smoke-trans-${Date.now()}`
      // Create dedicated order on table 2
      const resCreate = await safeFetch(`${BASE_URL}/api/public/${RESTAURANT_SLUG}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tableNumber: '2',
          qrToken: t2Token,
          idempotencyKey: keyTrans,
          items: [{ menuItemId: testItem1.id, quantity: 1 }],
        }),
      })
      const dataCreate = await resCreate.json()
      if (dataCreate.sessionToken) {
        await trackSessionToken(dataCreate.sessionToken)
      }
      const orderNumber = dataCreate.order?.orderNumber
      if (orderNumber) {
        await trackOrder({ orderNumber, idempotencyKey: keyTrans })
      }

      // Find order in reception orders
      const resRecOrders = await safeFetch(`${BASE_URL}/api/orders?active=true`, {
        headers: { Authorization: `Bearer ${tokens.reception}` },
      })
      const dataRecOrders = await resRecOrders.json()
      const targetOrder = (dataRecOrders.orders || []).find((o) => o.orderNumber === orderNumber)

      if (!targetOrder) throw new Error('Could not find created test order')
      const orderId = targetOrder._id
      trackOrderId(orderId)

      // 1. Staff CANNOT view "placed" orders
      const resStaffOrders = await safeFetch(`${BASE_URL}/api/orders`, {
        headers: { Authorization: `Bearer ${tokens.staff}` },
      })
      const dataStaffOrders = await resStaffOrders.json()
      const staffSeesPlaced = (dataStaffOrders.orders || []).some((o) => o.status === 'placed')

      // 2. Reception moves placed -> with_staff (200)
      const resMoveWithStaff = await safeFetch(`${BASE_URL}/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokens.reception}`,
        },
        body: JSON.stringify({ status: 'with_staff' }),
      })

      // 3. Staff CANNOT cancel (403)
      const resStaffCancel = await safeFetch(`${BASE_URL}/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokens.staff}`,
        },
        body: JSON.stringify({ status: 'cancelled' }),
      })

      // 4. Staff moves with_staff -> ready (200)
      const resMoveReady = await safeFetch(`${BASE_URL}/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokens.staff}`,
        },
        body: JSON.stringify({ status: 'ready' }),
      })

      // 5. Invalid transition: ready -> placed (400)
      const resInvalidTrans = await safeFetch(`${BASE_URL}/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokens.staff}`,
        },
        body: JSON.stringify({ status: 'placed' }),
      })

      // 6. Staff moves ready -> served (200)
      const resMoveServed = await safeFetch(`${BASE_URL}/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokens.staff}`,
        },
        body: JSON.stringify({ status: 'served' }),
      })

      const passed =
        !staffSeesPlaced &&
        resMoveWithStaff.status === 200 &&
        resStaffCancel.status === 403 &&
        resMoveReady.status === 200 &&
        resInvalidTrans.status === 400 &&
        resMoveServed.status === 200

      recordResult(
        9,
        'Order state transitions & RBAC (staff view/cancel restricted, valid flow)',
        passed,
        resMoveServed.status
      )
    } catch (err) {
      recordResult(
        9,
        'Order state transitions & RBAC (staff view/cancel restricted, valid flow)',
        false,
        'ERR',
        err.message
      )
    }

    // -------------------------------------------------------------------------
    // STEP 10: Payment flow: attempt payment while orders are not served ->
    // 409 ORDERS_PENDING; after serving, cash payment succeeds -> 200;
    // second payment -> 409
    // -------------------------------------------------------------------------
    let step10OldSessionToken = null
    try {
      const t3Token = tables['3'] || ''

      const keyPay = `smoke-pay-flow-${Date.now()}`
      // 1. Place order on table 3
      const resOrderT3 = await safeFetch(`${BASE_URL}/api/public/${RESTAURANT_SLUG}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tableNumber: '3',
          qrToken: t3Token,
          idempotencyKey: keyPay,
          items: [{ menuItemId: testItem1.id, quantity: 1 }],
        }),
      })
      const dataOrderT3 = await resOrderT3.json()
      step10OldSessionToken = dataOrderT3.sessionToken
      if (step10OldSessionToken) {
        await trackSessionToken(step10OldSessionToken)
      }
      if (dataOrderT3.order?.orderNumber) {
        await trackOrder({ orderNumber: dataOrderT3.order.orderNumber, idempotencyKey: keyPay })
      }

      // Find session ID from table 3 status
      const resStatusT3 = await safeFetch(`${BASE_URL}/api/tables/status`, {
        headers: { Authorization: `Bearer ${tokens.reception}` },
      })
      const dataStatusT3 = await resStatusT3.json()
      const t3Status = (dataStatusT3.tables || []).find((t) => String(t.number) === '3')
      const sessionIdT3 = t3Status?.session?.sessionId
      if (!sessionIdT3) throw new Error('Active session not found for table 3')
      trackSessionId(sessionIdT3)

      // 2. Attempt payment while order is 'placed' -> 409 ORDERS_PENDING
      const resPayEarly = await safeFetch(`${BASE_URL}/api/sessions/${sessionIdT3}/pay`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokens.reception}`,
        },
        body: JSON.stringify({ method: 'cash' }),
      })
      const dataPayEarly = await resPayEarly.json()

      // Find table 3 order and advance to served
      const resOrdersRec = await safeFetch(`${BASE_URL}/api/orders?active=true`, {
        headers: { Authorization: `Bearer ${tokens.reception}` },
      })
      const dataOrdersRec = await resOrdersRec.json()
      const t3Order = (dataOrdersRec.orders || []).find(
        (o) => o.orderNumber === dataOrderT3.order?.orderNumber
      )
      if (t3Order?._id) {
        trackOrderId(t3Order._id)
      }

      if (t3Order) {
        // reception: placed -> with_staff
        await safeFetch(`${BASE_URL}/api/orders/${t3Order._id}/status`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${tokens.reception}`,
          },
          body: JSON.stringify({ status: 'with_staff' }),
        })
        // staff: with_staff -> ready -> served
        await safeFetch(`${BASE_URL}/api/orders/${t3Order._id}/status`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${tokens.staff}`,
          },
          body: JSON.stringify({ status: 'ready' }),
        })
        await safeFetch(`${BASE_URL}/api/orders/${t3Order._id}/status`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${tokens.staff}`,
          },
          body: JSON.stringify({ status: 'served' }),
        })
      }

      // 3. Take payment after serving -> 200
      const resPaySuccess = await safeFetch(`${BASE_URL}/api/sessions/${sessionIdT3}/pay`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokens.reception}`,
        },
        body: JSON.stringify({ method: 'cash' }),
      })

      // 4. Second payment attempt -> 409
      const resPayDuplicate = await safeFetch(`${BASE_URL}/api/sessions/${sessionIdT3}/pay`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokens.reception}`,
        },
        body: JSON.stringify({ method: 'cash' }),
      })

      const dataPaySuccess = await resPaySuccess.json()
      const dataPayDuplicate = await resPayDuplicate.json()

      const passed =
        resPayEarly.status === 409 &&
        dataPayEarly.code === 'ORDERS_PENDING' &&
        resPaySuccess.status === 200 &&
        resPayDuplicate.status === 409

      if (!passed) {
        console.error('Debug Step 10 failed:', {
          earlyStatus: resPayEarly.status,
          earlyCode: dataPayEarly.code,
          successStatus: resPaySuccess.status,
          successBody: dataPaySuccess,
          dupStatus: resPayDuplicate.status,
          dupBody: dataPayDuplicate,
        })
      }

      recordResult(
        10,
        'Payment flow (409 pending -> 200 cash payment -> 409 duplicate)',
        passed,
        resPaySuccess.status
      )
    } catch (err) {
      recordResult(
        10,
        'Payment flow (409 pending -> 200 cash payment -> 409 duplicate)',
        false,
        'ERR',
        err.message
      )
    }

    // -------------------------------------------------------------------------
    // STEP 11: Session close: after payment, old sessionToken cannot read status
    // (403); new order from table creates a fresh session
    // -------------------------------------------------------------------------
    try {
      const t3Token = tables['3'] || ''

      // 1. Old session token read status -> 403
      const resOldStatus = await safeFetch(
        `${BASE_URL}/api/public/${RESTAURANT_SLUG}/orders/status?table=3&token=${step10OldSessionToken}`
      )

      // 2. New order on table 3 creates fresh session
      const keyFresh = `smoke-fresh-session-${Date.now()}`
      const resNewOrder = await safeFetch(`${BASE_URL}/api/public/${RESTAURANT_SLUG}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tableNumber: '3',
          qrToken: t3Token,
          idempotencyKey: keyFresh,
          items: [{ menuItemId: testItem1.id, quantity: 1 }],
        }),
      })
      const dataNewOrder = await resNewOrder.json()
      const newSessionToken = dataNewOrder.sessionToken
      if (newSessionToken) {
        await trackSessionToken(newSessionToken)
      }
      if (dataNewOrder.order?.orderNumber) {
        await trackOrder({ orderNumber: dataNewOrder.order.orderNumber, idempotencyKey: keyFresh })
      }

      const passed =
        resOldStatus.status === 403 &&
        resNewOrder.status === 201 &&
        Boolean(newSessionToken) &&
        newSessionToken !== step10OldSessionToken

      recordResult(
        11,
        'Session lifecycle (closed session 403 -> fresh session created)',
        passed,
        resNewOrder.status
      )
    } catch (err) {
      recordResult(
        11,
        'Session lifecycle (closed session 403 -> fresh session created)',
        false,
        'ERR',
        err.message
      )
    }

    // -------------------------------------------------------------------------
    // STEP 12: Multi-tenant security: forged restaurantId in body is ignored;
    // invalid ObjectId -> 400 or 404, never 500
    // -------------------------------------------------------------------------
    try {
      const fakeRestaurantId = new mongoose.Types.ObjectId().toString()

      // 1. Submit create request with forged restaurantId
      const resCreateCat = await safeFetch(`${BASE_URL}/api/categories`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokens.owner || tokens.manager}`,
        },
        body: JSON.stringify({
          name: `Smoke-Test-Cat-${Date.now()}`,
          restaurantId: fakeRestaurantId,
        }),
      })
      const dataCreateCat = await resCreateCat.json()
      const createdCatId = dataCreateCat.category?._id
      if (createdCatId) {
        trackCategoryId(createdCatId)
      }

      // Verify from database that the created record still belongs to the authenticated owner's actual restaurantId
      let catInDb = null
      if (db && createdCatId) {
        catInDb = await db.collection('categories').findOne({ _id: new mongoose.Types.ObjectId(createdCatId) })
      }
      const tenantIdorProtected =
        Boolean(catInDb) &&
        Boolean(restaurantId) &&
        catInDb.restaurantId.toString() === restaurantId.toString() &&
        catInDb.restaurantId.toString() !== fakeRestaurantId

      // Clean up the temporary test category immediately
      if (db && createdCatId) {
        await db.collection('categories').deleteOne({ _id: new mongoose.Types.ObjectId(createdCatId) })
      }

      // 2. Submit patch request containing forged restaurantId
      const resForged = await safeFetch(
        `${BASE_URL}/api/menu-items/${testItem1.id}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${tokens.manager}`,
          },
          body: JSON.stringify({
            name: testItem1.name,
            restaurantId: fakeRestaurantId,
          }),
        }
      )
      let itemInDb = null
      if (db && testItem1.id) {
        itemInDb = await db.collection('menuitems').findOne({ _id: new mongoose.Types.ObjectId(testItem1.id) })
      }
      const itemProtected =
        Boolean(itemInDb) &&
        Boolean(restaurantId) &&
        itemInDb.restaurantId.toString() === restaurantId.toString() &&
        itemInDb.restaurantId.toString() !== fakeRestaurantId

      // 3. Invalid ObjectId path -> 400 or 404, never 500
      const resInvalidId = await safeFetch(`${BASE_URL}/api/orders/invalid-object-id-12345/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokens.staff}`,
        },
        body: JSON.stringify({ status: 'ready' }),
      })

      const passed =
        resCreateCat.status === 201 &&
        tenantIdorProtected &&
        resForged.status === 200 &&
        itemProtected &&
        (resInvalidId.status === 400 || resInvalidId.status === 404) &&
        resInvalidId.status !== 500

      recordResult(
        12,
        'Multi-tenant IDOR & invalid ObjectId handling (no 500)',
        passed,
        resInvalidId.status
      )
    } catch (err) {
      recordResult(
        12,
        'Multi-tenant IDOR & invalid ObjectId handling (no 500)',
        false,
        'ERR',
        err.message
      )
    }

    // -------------------------------------------------------------------------
    // STEP 13: Socket.io: customer order triggers "order:new" event received
    // by reception JWT within 3 seconds; socket connects with valid JWT,
    // rejected with invalid JWT
    // -------------------------------------------------------------------------
    try {
      // 1. Test rejected invalid JWT
      const badSocket = io(BASE_URL, {
        auth: { token: 'invalid-jwt-token' },
        transports: ['websocket'],
        reconnection: false,
        timeout: 2000,
      })

      const badRejected = await new Promise((resolve) => {
        badSocket.on('connect_error', () => {
          badSocket.close()
          resolve(true)
        })
        badSocket.on('connect', () => {
          badSocket.close()
          resolve(false)
        })
        setTimeout(() => {
          badSocket.close()
          resolve(false)
        }, 2500)
      })

      // 2. Connect with valid reception JWT
      const receptionSocket = io(BASE_URL, {
        auth: { token: tokens.reception },
        transports: ['websocket'],
        reconnection: false,
        timeout: 2000,
      })

      const goodConnected = await new Promise((resolve) => {
        receptionSocket.on('connect', () => resolve(true))
        receptionSocket.on('connect_error', () => resolve(false))
        setTimeout(() => resolve(false), 2500)
      })

      // 3. Listen for order:new within 3 seconds
      let orderEventReceived = false
      const orderEventPromise = new Promise((resolve) => {
        receptionSocket.once('order:new', (payload) => {
          if (payload && payload.orderNumber) {
            orderEventReceived = true
          }
          resolve(true)
        })
        setTimeout(() => resolve(false), 3000)
      })

      // Trigger customer order on table 4
      const t4Token = tables['4'] || ''
      const keySocket = `smoke-socket-${Date.now()}`
      const resSocketOrder = await safeFetch(`${BASE_URL}/api/public/${RESTAURANT_SLUG}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tableNumber: '4',
          qrToken: t4Token,
          idempotencyKey: keySocket,
          items: [{ menuItemId: testItem1.id, quantity: 1 }],
        }),
      })
      const dataSocketOrder = await resSocketOrder.json()
      if (dataSocketOrder.sessionToken) {
        await trackSessionToken(dataSocketOrder.sessionToken)
      }
      if (dataSocketOrder.order?.orderNumber) {
        await trackOrder({ orderNumber: dataSocketOrder.order.orderNumber, idempotencyKey: keySocket })
      }

      await orderEventPromise
      receptionSocket.close()

      const passed = badRejected && goodConnected && orderEventReceived
      recordResult(
        13,
        'Socket.io real-time order:new event & JWT authentication',
        passed,
        orderEventReceived ? 200 : 'TIMEOUT'
      )
    } catch (err) {
      recordResult(
        13,
        'Socket.io real-time order:new event & JWT authentication',
        false,
        'ERR',
        err.message
      )
    }

    // -------------------------------------------------------------------------
    // STEP 14: Rate limiting: runs without hitting 429
    // -------------------------------------------------------------------------
    const rateLimitPassed = !anyRateLimitHit
    recordResult(14, 'Rate limit threshold verification (no unexpected 429s)', rateLimitPassed, 200)

    // -------------------------------------------------------------------------
    // STEP 15: Security headers: Helmet headers present on response;
    // Origin https://evil.example gets no Access-Control-Allow-Origin header
    // -------------------------------------------------------------------------
    try {
      const resSec = await safeFetch(`${BASE_URL}/api/health`, {
        headers: { Origin: 'https://evil.example' },
      })

      const hasCsp = resSec.headers.has('content-security-policy')
      const hasNosniff = resSec.headers.get('x-content-type-options') === 'nosniff'
      const acao = resSec.headers.get('access-control-allow-origin')

      const evilOriginBlocked = !acao || acao === 'null'
      const passed = (hasCsp || hasNosniff) && evilOriginBlocked

      recordResult(
        15,
        'Security headers & CORS evil origin protection',
        passed,
        resSec.status
      )
    } catch (err) {
      recordResult(
        15,
        'Security headers & CORS evil origin protection',
        false,
        'ERR',
        err.message
      )
    }
  } finally {
    // -------------------------------------------------------------------------
    // FINALLY BLOCK: Force-close ONLY tracked test sessions and restore dish availability
    // -------------------------------------------------------------------------
    console.log('\n🧹 Cleaning up test sessions and restoring availability...')
    try {
      const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/tabletap'
      if (mongoose.connection.readyState === 0) {
        await mongoose.connect(mongoUri)
      }

      const cleanupDb = mongoose.connection.db || db
      if (cleanupDb) {
        // 1. Delete all temporary smoke test orders strictly by exact tracked ObjectIds
        if (ordersToDelete.size > 0) {
          const orderDeleteResult = await cleanupDb.collection('orders').deleteMany({
            _id: { $in: Array.from(ordersToDelete) },
          })
          console.log(`   └─ Purged test orders: ${orderDeleteResult.deletedCount}`)
        } else {
          console.log(`   └─ Purged test orders: 0`)
        }

        // 2. Clean up any temporary categories created by IDOR test strictly by exact tracked ObjectIds
        if (categoriesToDelete.size > 0) {
          const categoryDeleteResult = await cleanupDb.collection('categories').deleteMany({
            _id: { $in: Array.from(categoriesToDelete) },
          })
          console.log(`   └─ Purged test categories: ${categoryDeleteResult.deletedCount}`)
        }

        // 3. Force-close ONLY tracked test sessions created during this smoke-test run
        const sessionUpdateResult = await cleanupDb.collection('tablesessions').updateMany(
          { _id: { $in: Array.from(sessionsToClose) } },
          { $set: { status: 'closed', paymentStatus: 'paid', lastActivityAt: new Date() } }
        )
        console.log(`   └─ Closed active test sessions: ${sessionUpdateResult.modifiedCount}`)

        // 4. Restore menu item availability for tracked items only to their recorded values
        if (originalItemAvailability.size > 0) {
          for (const [itemId, origVal] of originalItemAvailability.entries()) {
            await cleanupDb.collection('menuitems').updateOne(
              { _id: new mongoose.Types.ObjectId(itemId) },
              { $set: { isAvailable: origVal } }
            )
          }
          console.log(`   └─ Restored menu items availability for ${originalItemAvailability.size} tracked item(s)`)
        }
      }
      await mongoose.disconnect()
    } catch (cleanupErr) {
      console.warn('   ⚠️ Note on cleanup:', cleanupErr.message)
      if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect().catch(() => {})
      }
    }
  }

  // ---------------------------------------------------------------------------
  // REPORTING: Print final results table
  // ---------------------------------------------------------------------------
  console.log('\n============================================================')
  console.log('📋 SMOKE TEST EXECUTION RESULTS')
  console.log('============================================================')
  console.log(
    'Step'.padEnd(6) +
    'Test Name'.padEnd(52) +
    'Status'.padEnd(10) +
    'HTTP'
  )
  console.log('-'.repeat(74))

  let passedCount = 0
  let failedCount = 0

  for (const r of results) {
    if (r.passed) passedCount++
    else failedCount++

    const stepStr = `#${r.step}`.padEnd(6)
    const nameStr = (r.name.length > 50 ? r.name.slice(0, 47) + '...' : r.name).padEnd(52)
    const statusStr = (r.passed ? '✅ PASS' : '❌ FAIL').padEnd(10)
    const httpStr = r.status

    console.log(`${stepStr}${nameStr}${statusStr}${httpStr}`)
  }

  console.log('-'.repeat(74))
  console.log(`\nFinal Summary: ${passedCount} passed, ${failedCount} failed\n`)

  if (failedCount > 0) {
    process.exit(1)
  } else {
    process.exit(0)
  }
}

runSmokeTests()
