import React, { useState, useEffect, useMemo, useCallback } from 'react'
import {
  Receipt,
  Plus,
  Minus,
  Trash2,
  Search,
  Banknote,
  QrCode,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Printer,
  RefreshCw,
  UtensilsCrossed,
} from 'lucide-react'
import api from '../../services/api'
import { resolveImageUrl } from '../../utils/imageUrl'
import { useSocket } from '../../context/SocketContext'
import { useToast } from '../../components/ui/Toast'
import Card, { StatCard } from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import Badge from '../../components/ui/StatusPill'
import Modal from '../../components/ui/Modal'

const money = (v) => (Number(v) || 0).toFixed(2)

const toTitleCase = (str) =>
  String(str || '')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase())

function DishThumb({ src, alt, className = '', iconClassName = 'w-6 h-6 text-slate-300' }) {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [src])

  if (!src || failed) {
    return (
      <div className={`flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 ${className}`}>
        <UtensilsCrossed className={iconClassName} />
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt || ''}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  )
}

const methodLabel = (m) => {
  if (m === 'cash') return 'CASH'
  if (m === 'upi') return 'UPI QR'
  if (m === 'card') return 'CARD'
  if (m === 'bank_transfer') return 'BANK'
  return ''
}

const formatTime = (iso) => {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return ''
  }
}

export default function AdminBillingPage() {
  const { subscribe } = useSocket()
  const { success: toastSuccess, error: toastError } = useToast()

  const [tab, setTab] = useState('create') // 'create' | 'history'
  const [statusFilter, setStatusFilter] = useState('all') // 'all' | 'unpaid' | 'paid'

  // Data
  const [menuItems, setMenuItems] = useState([])
  const [categories, setCategories] = useState([])
  const [tables, setTables] = useState([])
  const [restaurant, setRestaurant] = useState(null)
  const [bills, setBills] = useState([])
  const [unpaidSessions, setUnpaidSessions] = useState([])
  const [stats, setStats] = useState({
    paidCount: 0,
    unpaidCount: 0,
    paidTotal: 0,
    cashTotal: 0,
    onlineTotal: 0,
    unpaidTotal: 0,
  })
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [payingId, setPayingId] = useState(null)

  // Dynamic UPI QR Modal state
  const [upiModal, setUpiModal] = useState({
    open: false,
    loading: false,
    error: '',
    qrDataUrl: '',
    upiId: '',
    cafeName: '',
    amount: 0,
    label: '',
    onConfirm: null,
  })

  const openUpiQrModal = async ({ amount, label, onConfirm }) => {
    setUpiModal({
      open: true,
      loading: true,
      error: '',
      qrDataUrl: '',
      upiId: '',
      cafeName: restaurant?.name || 'Cafe',
      amount: Number(amount) || 0,
      label: label || 'Bill Payment',
      onConfirm,
    })
    try {
      const res = await api.get(
        `/api/bills/upi-qr?amount=${encodeURIComponent(Number(amount).toFixed(2))}&note=${encodeURIComponent(label || 'Cafe Bill')}`
      )
      setUpiModal((prev) => ({
        ...prev,
        loading: false,
        qrDataUrl: res.data?.qrDataUrl || '',
        upiId: res.data?.upiId || '',
        cafeName: res.data?.cafeName || prev.cafeName,
      }))
    } catch (err) {
      setUpiModal((prev) => ({
        ...prev,
        loading: false,
        error:
          err.response?.data?.message ||
          err.message ||
          'Please add your Cafe UPI ID in Settings → Billing & Payments.',
      }))
    }
  }

  // Builder state
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [billCart, setBillCart] = useState([]) // [{ menuItemId, name, price, quantity }]
  const [tableNumber, setTableNumber] = useState('Walk-in')
  const [loadedSessionId, setLoadedSessionId] = useState(null)
  const [loadingTableOrders, setLoadingTableOrders] = useState(false)
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [discountInput, setDiscountInput] = useState('')
  const [notes, setNotes] = useState('')

  // Auto-load active table orders into Current Bill when Admin selects a Table
  const handleSelectTable = async (nextTable) => {
    setTableNumber(nextTable)
    setLoadedSessionId(null)

    if (!nextTable || nextTable === 'Walk-in') {
      return
    }

    const tbl = tables.find((t) => String(t.number) === String(nextTable))
    const sessionId = tbl?.session?.sessionId
    if (!sessionId) {
      return
    }

    setLoadingTableOrders(true)
    try {
      const res = await api.get(`/api/sessions/${sessionId}`)
      const detail = res.data?.session
      const orders = (detail?.orders || []).filter((o) => o.status !== 'cancelled')

      if (orders.length > 0) {
        const merged = new Map()
        for (const ord of orders) {
          for (const it of ord.items || []) {
            const base = Number(it.price) || 0
            const size = Number(it.selectedSize?.price) || 0
            const extras = (it.extras || []).reduce((s, ex) => s + (Number(ex?.price) || 0), 0)
            const deals = (it.selectedDeals || []).reduce((s, dl) => s + (Number(dl?.price) || 0), 0)
            const unitPrice = Number((base + size + extras + deals).toFixed(2))
            const key = `${it.menuItemId || it.name}_${unitPrice}`

            const menuMatch = menuItems.find(
              (m) => String(m._id || m.id) === String(it.menuItemId) || m.name === it.name
            )
            const existing = merged.get(key)
            if (existing) {
              existing.quantity += Number(it.quantity) || 1
            } else {
              merged.set(key, {
                menuItemId: menuMatch?._id || menuMatch?.id || it.menuItemId || key,
                name: it.name,
                price: unitPrice,
                quantity: Number(it.quantity) || 1,
                imageSrc:
                  resolveImageUrl(
                    menuMatch?.image?.thumbUrl || menuMatch?.image?.url || menuMatch?.imageUrl
                  ) || '',
              })
            }
          }
        }
        setBillCart(Array.from(merged.values()))
        setLoadedSessionId(sessionId)
        if (detail?.customerName) setCustomerName(detail.customerName)
        if (detail?.customerPhone) setCustomerPhone(detail.customerPhone)
        if (Number(detail?.discountAmount) > 0) {
          setDiscountInput(String(detail.discountAmount))
        }
        toastSuccess(`Loaded ${orders.length} active order(s) from Table ${nextTable}`)
      }
    } catch (err) {
      toastError(err.response?.data?.message || 'Could not load orders for this table')
    } finally {
      setLoadingTableOrders(false)
    }
  }

  const loadBills = useCallback(async ({ fresh = false } = {}) => {
    try {
      if (fresh) {
        api.clearCache(['/api/bills', '/api/tables/status'])
      }
      const res = await api.get(`/api/bills?status=${statusFilter}`)
      setBills(res.data?.bills || [])
      setUnpaidSessions(res.data?.unpaidSessions || [])
      if (res.data?.stats) setStats(res.data.stats)
    } catch (err) {
      toastError(err.response?.data?.message || err.message || 'Unable to load bills')
    }
  }, [statusFilter, toastError])

  const loadInitial = useCallback(async () => {
    setLoading(true)
    try {
      const [mRes, cRes, tRes, rRes] = await Promise.all([
        api.get('/api/menu-items'),
        api.get('/api/categories'),
        api.get('/api/tables/status'),
        api.get('/api/restaurant/me'),
      ])
      const loadedItems = mRes.data?.data || mRes.data?.items || mRes.data?.menuItems || []
      const loadedCats = cRes.data?.data || cRes.data?.categories || []
      const loadedTables = tRes.data?.tables || tRes.data?.data || []
      setMenuItems(Array.isArray(loadedItems) ? loadedItems : [])
      setCategories(Array.isArray(loadedCats) ? loadedCats : [])
      setTables(Array.isArray(loadedTables) ? loadedTables : [])
      setRestaurant(rRes.data?.restaurant || null)
      await loadBills({ fresh: true })
    } catch (err) {
      toastError(err.response?.data?.message || err.message || 'Failed to load billing data')
    } finally {
      setLoading(false)
    }
  }, [loadBills, toastError])

  useEffect(() => {
    loadInitial()
  }, [loadInitial])

  useEffect(() => {
    loadBills()
  }, [statusFilter, loadBills])

  // Real-time refresh when orders/sessions change
  useEffect(() => {
    const u1 = subscribe('order:new', () => loadBills())
    const u2 = subscribe('session:closed', () => loadBills())
    const u3 = subscribe('bill:payment_requested', () => loadBills())
    return () => {
      u1?.()
      u2?.()
      u3?.()
    }
  }, [subscribe, loadBills])

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase()
    return menuItems.filter((it) => {
      if (selectedCategory !== 'all') {
        const catId = String(it.categoryId?._id || it.categoryId || '')
        if (catId !== selectedCategory) return false
      }
      if (q && !String(it.name || '').toLowerCase().includes(q)) return false
      return true
    })
  }, [menuItems, selectedCategory, search])

  const addItem = (item) => {
    setBillCart((prev) => {
      const idx = prev.findIndex((p) => p.menuItemId === item._id || p.menuItemId === item.id)
      if (idx !== -1) {
        const next = [...prev]
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 }
        return next
      }
      return [
        ...prev,
        {
          menuItemId: item._id || item.id,
          name: item.name,
          price: Number(item.price) || 0,
          quantity: 1,
          imageSrc:
            resolveImageUrl(item.image?.thumbUrl || item.image?.url || item.imageUrl) || '',
        },
      ]
    })
  }

  const updateQty = (menuItemId, delta) => {
    setBillCart((prev) =>
      prev
        .map((p) =>
          p.menuItemId === menuItemId ? { ...p, quantity: p.quantity + delta } : p
        )
        .filter((p) => p.quantity > 0)
    )
  }

  const taxPercent = Number(restaurant?.settings?.taxPercent) || 0
  const servicePercent = Number(restaurant?.settings?.serviceChargePercent) || 0

  const totals = useMemo(() => {
    const sub = billCart.reduce((s, it) => s + it.price * it.quantity, 0)
    const disc = Math.max(0, Math.min(sub, Number(discountInput) || 0))
    const taxable = Math.max(0, sub - disc)
    const tax = Number(((taxable * taxPercent) / 100).toFixed(2))
    const service = Number(((taxable * servicePercent) / 100).toFixed(2))
    const total = Number((taxable + tax + service).toFixed(2))
    return { subtotal: sub, discount: disc, tax, service, total }
  }, [billCart, discountInput, taxPercent, servicePercent])

  const handleSaveBill = async ({ paymentStatus, paymentMethod = '' }) => {
    if (billCart.length === 0) {
      toastError('Select at least one menu item first.')
      return
    }
    setSubmitting(true)
    try {
      const res = await api.post('/api/bills', {
        items: billCart,
        tableNumber,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        discountAmount: totals.discount,
        notes: notes.trim(),
        paymentStatus,
        paymentMethod,
      })
      // If this bill was loaded from an active TableSession and is now Paid, close that table session too!
      if (loadedSessionId && paymentStatus === 'paid') {
        await api
          .post(`/api/sessions/${loadedSessionId}/pay`, { method: paymentMethod || 'cash', force: true })
          .catch(() => {})
      }
      toastSuccess(res.data?.message || 'Bill saved!')
      setBillCart([])
      setCustomerName('')
      setCustomerPhone('')
      setDiscountInput('')
      setNotes('')
      setTableNumber('Walk-in')
      setLoadedSessionId(null)
      api.clearCache(['/api/guests', '/api/bills', '/api/tables/status', '/api/reports'])
      await loadBills({ fresh: true })
      setTab('history')
    } catch (err) {
      toastError(err.response?.data?.message || err.message || 'Could not save bill')
    } finally {
      setSubmitting(false)
    }
  }

  const handlePaySavedBill = async (billId, method) => {
    setPayingId(billId)
    try {
      const res = await api.post(`/api/bills/${billId}/pay`, { method })
      api.clearCache(['/api/bills', '/api/tables/status', '/api/reports'])
      toastSuccess(res.data?.message || `Marked paid via ${method.toUpperCase()}`)
      await loadBills({ fresh: true })
    } catch (err) {
      toastError(err.response?.data?.message || err.message || 'Failed to record payment')
    } finally {
      setPayingId(null)
    }
  }

  const handleSettleSession = async (sessionId, method) => {
    setPayingId(sessionId)
    try {
      await api.post(`/api/sessions/${sessionId}/pay`, { method, force: true })
      api.clearCache(['/api/bills', '/api/tables/status', '/api/reports'])
      toastSuccess(`Payment recorded (${methodLabel(method)}) & table is now Free!`)
      await loadBills({ fresh: true })
    } catch (err) {
      toastError(err.response?.data?.message || err.message || 'Failed to settle table')
    } finally {
      setPayingId(null)
    }
  }

  const handleDeleteBill = async (billId) => {
    try {
      await api.delete(`/api/bills/${billId}`)
      api.clearCache(['/api/bills'])
      toastSuccess('Unpaid bill deleted')
      await loadBills({ fresh: true })
    } catch (err) {
      toastError(err.response?.data?.message || err.message || 'Could not delete bill')
    }
  }

  const handlePrintBill = (b) => {
    const w = window.open('', '_blank', 'width=420,height=640')
    if (!w) return
    const rows = (b.items || [])
      .map(
        (it) =>
          `<tr><td style="padding:4px 0">${it.quantity}× ${it.name}</td><td style="text-align:right">₹${money(it.price * it.quantity)}</td></tr>`
      )
      .join('')
    w.document.write(`<html><body style="font-family:monospace;padding:16px;max-width:340px;margin:auto">
      <h2 style="text-align:center;margin:0">${restaurant?.name || 'Cafe'}</h2>
      <p style="text-align:center;font-size:12px;margin:4px 0 10px">Bill ${b.billNumber} · Table: ${b.tableNumber}</p>
      <p style="font-size:11px;margin:0 0 8px">${formatTime(b.createdAt)}${b.customerName ? ` · ${b.customerName}` : ''}</p>
      <table style="width:100%;border-top:1px dashed #333;border-bottom:1px dashed #333;font-size:12px">${rows}</table>
      <div style="font-size:12px;margin-top:8px">
        <div style="display:flex;justify-content:space-between"><span>Subtotal</span><span>₹${money(b.subtotal)}</span></div>
        ${b.discountAmount > 0 ? `<div style="display:flex;justify-content:space-between"><span>Discount</span><span>-₹${money(b.discountAmount)}</span></div>` : ''}
        ${b.tax > 0 ? `<div style="display:flex;justify-content:space-between"><span>GST/Tax</span><span>₹${money(b.tax)}</span></div>` : ''}
        ${b.serviceCharge > 0 ? `<div style="display:flex;justify-content:space-between"><span>Service</span><span>₹${money(b.serviceCharge)}</span></div>` : ''}
        <div style="display:flex;justify-content:space-between;font-weight:bold;font-size:15px;margin-top:6px;border-top:1px solid #333;padding-top:6px"><span>TOTAL</span><span>₹${money(b.total)}</span></div>
      </div>
      <p style="text-align:center;margin-top:12px;font-weight:bold;font-size:12px">${b.paymentStatus === 'paid' ? `PAID VIA ${methodLabel(b.paymentMethod)}` : 'PAYMENT PENDING / UNPAID'}</p>
      <script>window.print()</script>
    </body></html>`)
    w.document.close()
  }

  return (
    <div className="space-y-4 pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <Receipt className="w-5 h-5 text-orange-600" />
            <span>Billing &amp; Payment Counter</span>
          </h1>
          <p className="text-xs text-slate-500">
            Select items to generate bills, record manual Cash payments, and track unpaid tables
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          icon={RefreshCw}
          onClick={() => {
            api.clearCache(['/api/menu-items', '/api/categories', '/api/tables/status', '/api/bills'])
            loadInitial()
          }}
        >
          Refresh
        </Button>
      </div>

      {/* Flat 4-Metric Midnight Ice KPI Strip (1px hairline dividers, no bubbly cards) */}
      <div className="bg-white border border-[#C5DCF0] rounded-[8px] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#C5DCF0] overflow-hidden">
        <div className="px-4 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5483B3]">
            Paid Revenue
          </p>
          <p className="text-xl font-semibold text-[#021024] tabular-nums mt-0.5">
            ₹{money(stats.paidTotal)}
          </p>
        </div>
        <div className="px-4 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5483B3]">
            Cash Collected
          </p>
          <p className="text-xl font-semibold text-[#021024] tabular-nums mt-0.5">
            ₹{money(stats.cashTotal)}
          </p>
        </div>
        <div className="px-4 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5483B3]">
            Online (UPI)
          </p>
          <p className="text-xl font-semibold text-[#021024] tabular-nums mt-0.5">
            ₹{money(stats.onlineTotal)}
          </p>
        </div>
        <div className="px-4 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5483B3]">
            Unpaid ({stats.unpaidCount})
          </p>
          <p
            className={`text-xl font-semibold tabular-nums mt-0.5 ${
              stats.unpaidCount > 0 ? 'text-[#B91C1C]' : 'text-[#021024]'
            }`}
          >
            ₹{money(stats.unpaidTotal)}
          </p>
        </div>
      </div>

      {/* Flat Underline Tab Switcher (Midnight Ice style) */}
      <div className="flex gap-5 border-b border-[#C5DCF0]">
        <button
          type="button"
          onClick={() => setTab('create')}
          className={`pb-2.5 text-[13px] font-semibold transition cursor-pointer border-b-2 -mb-px ${
            tab === 'create'
              ? 'border-[#021024] text-[#021024]'
              : 'border-transparent text-[#5483B3] hover:text-[#021024]'
          }`}
        >
          Counter POS
        </button>
        <button
          type="button"
          onClick={() => setTab('history')}
          className={`pb-2.5 text-[13px] font-semibold transition cursor-pointer border-b-2 -mb-px flex items-center gap-1.5 ${
            tab === 'history'
              ? 'border-[#021024] text-[#021024]'
              : 'border-transparent text-[#5483B3] hover:text-[#021024]'
          }`}
        >
          <span>Bills &amp; Unpaid Tables</span>
          {stats.unpaidCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-[4px] bg-[#FEF2F2] text-[#B91C1C] text-[10px] font-bold tabular-nums">
              {stats.unpaidCount}
            </span>
          )}
        </button>
      </div>

      {/* ── TAB 1: CREATE BILL (ITEM PICKER) ── */}
      {tab === 'create' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
          {/* Left: Menu Item Picker */}
          <div className="lg:col-span-2 space-y-3">
            <Card className="p-3 sm:p-4 space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search menu items..."
                  className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium focus:bg-white focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div className="flex gap-1.5 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 cursor-pointer border ${
                    selectedCategory === 'all'
                      ? 'bg-orange-500 text-white border-orange-500'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  All
                </button>
                {categories.map((c) => {
                  const cid = String(c._id || c.id)
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => setSelectedCategory(cid)}
                      className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 cursor-pointer border ${
                        selectedCategory === cid
                          ? 'bg-orange-500 text-white border-orange-500'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {toTitleCase(c.name)}
                    </button>
                  )
                })}
              </div>

              {loading ? (
                <p className="text-xs text-slate-400 py-6 text-center">Loading menu...</p>
              ) : filteredItems.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">No matching menu items</p>
              ) : (
                <div className="max-h-[460px] overflow-y-auto border border-[#C5DCF0] rounded-xl overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 bg-[#F2F7FC] border-b border-[#C5DCF0] z-10">
                      <tr className="text-[10px] font-bold uppercase tracking-wider text-[#5483B3]">
                        <th className="py-2 pl-3 pr-2 w-12">Item</th>
                        <th className="py-2 px-2">Name</th>
                        <th className="py-2 px-2 text-right w-20">Price</th>
                        <th className="py-2 pl-2 pr-3 text-right w-20">Add</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6F2FC] bg-white">
                      {filteredItems.map((it) => {
                        const id = it._id || it.id
                        const inCart = billCart.find((b) => b.menuItemId === id)
                        const imgSrc = resolveImageUrl(
                          it.image?.url || it.image?.thumbUrl || it.imageUrl
                        )
                        const displayName = toTitleCase(it.name)
                        return (
                          <tr
                            key={id}
                            onClick={() => addItem(it)}
                            className={`cursor-pointer transition ${
                              inCart ? 'bg-orange-50/70' : 'hover:bg-[#F7FBFF]'
                            }`}
                          >
                            <td className="py-2 pl-3 pr-2">
                              <DishThumb
                                src={imgSrc}
                                alt={displayName}
                                className="w-9 h-9 rounded-lg border border-slate-200 shrink-0"
                                iconClassName="w-4 h-4 text-slate-300"
                              />
                            </td>
                            <td className="py-2 px-2">
                              <p className="text-xs font-bold text-[#021024] truncate max-w-[180px] sm:max-w-[260px]">
                                {displayName}
                              </p>
                            </td>
                            <td className="py-2 px-2 text-right">
                              <span className="text-xs font-bold text-slate-700 tabular-nums">
                                ₹{money(it.price)}
                              </span>
                            </td>
                            <td className="py-2 pl-2 pr-3 text-right">
                              {inCart ? (
                                <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-orange-500 text-white text-[10px] font-extrabold tabular-nums">
                                  ×{inCart.quantity}
                                </span>
                              ) : (
                                <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-lg bg-[#E6F2FC] text-[#052659] text-[10px] font-bold">
                                  + Add
                                </span>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </div>

          {/* Right: Live Bill Summary */}
          <Card className="p-4 space-y-3 lg:sticky lg:top-4">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center justify-between">
              <span>Current Bill</span>
              <span className="text-xs font-semibold text-slate-500">
                {billCart.reduce((s, i) => s + i.quantity, 0)} items
              </span>
            </h3>

            {/* Table & Guest Info */}
            <div className="grid grid-cols-2 gap-2">
              <select
                value={tableNumber}
                onChange={(e) => handleSelectTable(e.target.value)}
                disabled={loadingTableOrders}
                className="h-9 px-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800"
              >
                <option value="Walk-in">Walk-in / Counter</option>
                {tables.map((t) => (
                  <option key={t._id || t.number} value={t.number}>
                    Table {t.number} {t.session ? '• (Active)' : ''}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Customer Name"
                className="h-9 px-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-800"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Phone (optional)"
                className="h-9 px-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-800"
              />
              <input
                type="number"
                min="0"
                step="any"
                value={discountInput}
                onChange={(e) => setDiscountInput(e.target.value)}
                placeholder="Discount ₹"
                className="h-9 px-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-800"
              />
            </div>

            {/* Selected Items */}
            <div className="border-t border-b border-slate-100 py-2 max-h-[220px] overflow-y-auto space-y-2">
              {billCart.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4">
                  Tap menu items on the left to add them to this bill
                </p>
              ) : (
                billCart.map((it) => (
                  <div
                    key={it.menuItemId}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <DishThumb
                      src={it.imageSrc}
                      alt={toTitleCase(it.name)}
                      className="w-9 h-9 rounded-lg shrink-0 border border-slate-200"
                      iconClassName="w-4 h-4 text-slate-400"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-slate-800 truncate">{toTitleCase(it.name)}</p>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        ₹{money(it.price)} × {it.quantity} = ₹{money(it.price * it.quantity)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateQty(it.menuItemId, -1)}
                        className="w-6 h-6 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-100 cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-5 text-center font-bold tabular-nums">{it.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQty(it.menuItemId, 1)}
                        className="w-6 h-6 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-100 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Totals */}
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="tabular-nums font-semibold">₹{money(totals.subtotal)}</span>
              </div>
              {totals.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span className="tabular-nums font-semibold">-₹{money(totals.discount)}</span>
                </div>
              )}
              {totals.tax > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>GST ({taxPercent}%)</span>
                  <span className="tabular-nums font-semibold">₹{money(totals.tax)}</span>
                </div>
              )}
              {totals.service > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Service ({servicePercent}%)</span>
                  <span className="tabular-nums font-semibold">₹{money(totals.service)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-black text-slate-900 pt-1.5 border-t border-slate-200">
                <span>Grand Total</span>
                <span className="tabular-nums text-orange-600">₹{money(totals.total)}</span>
              </div>
            </div>

            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Bill note (optional)"
              className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-800"
            />

            {/* Action Buttons: Cash & Online (UPI QR) + Save Unpaid */}
            <div className="space-y-2 pt-1">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={submitting || billCart.length === 0}
                  onClick={() => handleSaveBill({ paymentStatus: 'paid', paymentMethod: 'cash' })}
                  className="h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Banknote className="w-4 h-4" />
                  <span>Cash</span>
                </button>
                <button
                  type="button"
                  disabled={submitting || billCart.length === 0}
                  onClick={() =>
                    openUpiQrModal({
                      amount: totals.total,
                      label: `${tableNumber} Bill`,
                      onConfirm: async () => {
                        await handleSaveBill({ paymentStatus: 'paid', paymentMethod: 'upi' })
                        setUpiModal((p) => ({ ...p, open: false }))
                      },
                    })
                  }
                  className="h-11 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <QrCode className="w-4 h-4" />
                  <span>Online (UPI QR)</span>
                </button>
              </div>
              <button
                type="button"
                disabled={submitting || billCart.length === 0}
                onClick={() => handleSaveBill({ paymentStatus: 'unpaid' })}
                className="w-full h-9 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 disabled:opacity-50 text-amber-900 text-xs font-bold cursor-pointer"
              >
                Save as Unpaid
              </button>
            </div>
          </Card>
        </div>
      )}

      {/* ── TAB 2: SAVED BILLS & UNPAID SESSIONS ── */}
      {tab === 'history' && (
        <div className="space-y-4">
          {/* Open / Unpaid Table Sessions (e.g. customer scanned & left without paying) */}
          {unpaidSessions.length > 0 && (
            <Card className="p-4 border-rose-200 bg-rose-50/40 space-y-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <h3 className="text-sm font-extrabold text-rose-900">
                  Active / Unpaid Table Sessions ({unpaidSessions.length})
                </h3>
              </div>
              <p className="text-xs text-rose-700">
                Payment has not been completed yet for these tables. Collect manually below — the table will automatically become <strong>Free</strong>.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {unpaidSessions.map((s) => (
                  <div
                    key={s.sessionId}
                    className="rounded-xl border border-rose-200 bg-white p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-extrabold text-slate-900">
                          Table {s.tableNumber}
                          {s.customerName ? ` · ${s.customerName}` : ''}
                        </p>
                        <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3" />
                          {s.ordersCount} order(s) · {formatTime(s.createdAt)}
                        </p>
                        {s.requestedMethod && (
                          <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                            Guest requested: {methodLabel(s.requestedMethod)}
                          </span>
                        )}
                      </div>
                      <div className="text-right">
                        <span className="inline-block px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-extrabold uppercase">
                          UNPAID
                        </span>
                        <p className="text-base font-black text-slate-900 tabular-nums mt-0.5">
                          ₹{money(s.total)}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={payingId === s.sessionId}
                        onClick={() => handleSettleSession(s.sessionId, 'cash')}
                        className="h-9 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Banknote className="w-3.5 h-3.5" />
                        <span>Cash</span>
                      </button>
                      <button
                        type="button"
                        disabled={payingId === s.sessionId}
                        onClick={() =>
                          openUpiQrModal({
                            amount: s.total,
                            label: `Table ${s.tableNumber} Bill`,
                            onConfirm: async () => {
                              await handleSettleSession(s.sessionId, 'upi')
                              setUpiModal((p) => ({ ...p, open: false }))
                            },
                          })
                        }
                        className="h-9 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        <span>Online (UPI QR)</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Filter Pills */}
          <div className="flex gap-2">
            {[
              { id: 'all', label: 'All Bills' },
              { id: 'unpaid', label: 'Unpaid / Pending' },
              { id: 'paid', label: 'Paid' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${
                  statusFilter === f.id
                    ? 'bg-orange-500 text-white border-orange-500'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Saved Bills List */}
          {bills.length === 0 ? (
            <Card className="p-8 text-center text-xs text-slate-500">
              No saved bills found for this filter.
            </Card>
          ) : (
            <div className="space-y-2.5">
              {bills.map((b) => {
                const isPaid = b.paymentStatus === 'paid'
                return (
                  <Card key={b.id} className="p-4 space-y-2.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-extrabold text-slate-900">
                            {b.billNumber}
                          </span>
                          <span className="text-xs font-bold text-slate-600">
                            Table: {b.tableNumber}
                          </span>
                          <Badge tone={b.source === 'table_qr' ? 'info' : 'neutral'}>
                            {b.source === 'table_qr' ? 'QR Order' : 'Manual POS'}
                          </Badge>
                          {isPaid ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                              <CheckCircle2 className="w-3 h-3" />
                              PAID · {methodLabel(b.paymentMethod)}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-extrabold">
                              <AlertTriangle className="w-3 h-3" />
                              PAYMENT NOT RECEIVED
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1">
                          {formatTime(b.createdAt)}
                          {b.customerName ? ` · ${b.customerName}` : ''}
                          {b.customerPhone ? ` (${b.customerPhone})` : ''}
                          {isPaid && b.paidByName ? ` · Collected by ${b.paidByName}` : ''}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="text-lg font-black text-slate-900 tabular-nums">
                          ₹{money(b.total)}
                        </p>
                        <button
                          type="button"
                          onClick={() => handlePrintBill(b)}
                          className="text-[11px] font-bold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1 mt-0.5 cursor-pointer"
                        >
                          <Printer className="w-3 h-3" />
                          <span>Print</span>
                        </button>
                      </div>
                    </div>

                    <div className="text-xs text-slate-700 bg-slate-50 rounded-xl px-3 py-2 border border-slate-100">
                      {(b.items || [])
                        .map((it) => `${it.quantity}× ${it.name} (₹${money(it.price * it.quantity)})`)
                        .join(' · ')}
                    </div>

                    {!isPaid && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          disabled={payingId === b.id}
                          onClick={() => handlePaySavedBill(b.id, 'cash')}
                          className="px-3 h-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Banknote className="w-3.5 h-3.5" />
                          <span>Mark Paid (Cash)</span>
                        </button>
                        <button
                          type="button"
                          disabled={payingId === b.id}
                          onClick={() =>
                            openUpiQrModal({
                              amount: b.total,
                              label: `Bill ${b.billNumber}`,
                              onConfirm: async () => {
                                await handlePaySavedBill(b.id, 'upi')
                                setUpiModal((p) => ({ ...p, open: false }))
                              },
                            })
                          }
                          className="px-3 h-8 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          <span>Online (UPI QR)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteBill(b.id)}
                          className="ml-auto px-2.5 h-8 rounded-lg text-rose-600 hover:bg-rose-50 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    )}
                  </Card>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* ── Dynamic Exact-Amount UPI QR Modal ── */}
      <Modal
        isOpen={upiModal.open}
        onClose={() => setUpiModal((p) => ({ ...p, open: false }))}
        title="Scan & Pay via UPI"
        description={`${upiModal.cafeName} · ${upiModal.label}`}
        size="sm"
      >
        <div className="text-center space-y-4">
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Exact Amount
            </span>
            <p className="text-3xl font-black text-slate-900 tabular-nums mt-0.5">
              ₹{money(upiModal.amount)}
            </p>
          </div>

          {upiModal.loading ? (
            <div className="py-10 text-xs font-semibold text-slate-500">
              Generating UPI QR...
            </div>
          ) : upiModal.error ? (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium space-y-2">
              <p>{upiModal.error}</p>
              <a
                href="/admin/settings"
                className="inline-block underline font-bold text-rose-800"
              >
                Open Settings → Billing &amp; Payments
              </a>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="inline-block p-3 bg-white rounded-2xl border border-slate-200 shadow-xs">
                <img
                  src={upiModal.qrDataUrl}
                  alt="UPI Payment QR"
                  className="w-56 h-56 mx-auto"
                />
              </div>
              <p className="text-xs font-bold text-slate-700">UPI ID: {upiModal.upiId}</p>
              <p className="text-[11px] text-slate-500">
                Scan with PhonePe, GPay, Paytm or any UPI app — amount ₹{money(upiModal.amount)} auto-fills!
              </p>
            </div>
          )}

          <div className="flex flex-col gap-2 pt-2">
            <Button
              type="button"
              variant="primary"
              loading={submitting || Boolean(payingId)}
              onClick={() => upiModal.onConfirm?.()}
            >
              Payment Received — Save Bill
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setUpiModal((p) => ({ ...p, open: false }))}
            >
              Cancel
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
