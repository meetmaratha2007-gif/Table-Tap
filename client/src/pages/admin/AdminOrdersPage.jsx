import React, { useState, useEffect, useMemo, useCallback } from 'react'
import {
  Clock,
  User,
  Volume2,
  VolumeX,
  Search,
  RefreshCw,
  Loader2,
  X,
  CheckCircle2,
} from 'lucide-react'
import api, { getTodayStartIso } from '../../services/api'
import { useSocket } from '../../context/SocketContext'
import { isSoundEnabled, setSoundEnabled, playOrderChime } from '../../utils/audioAlert'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import { useToast } from '../../components/ui/Toast'
import OrderItemCardRow, {
  buildMenuLookup,
  calcOrderTotal,
} from '../../components/admin/OrderItemCardRow'

const formatWaitingLabel = (createdAt) => {
  if (!createdAt) return 'Just now'
  const diffMin = Math.max(0, Math.floor((Date.now() - new Date(createdAt).getTime()) / 60000))
  if (diffMin === 0) return 'Just now'
  return `${diffMin}m ago`
}

const formatTableNum = (num) => {
  const s = String(num || '').trim()
  if (!s) return '--'
  return /^\d+$/.test(s) && s.length === 1 ? `0${s}` : s
}

export default function AdminOrdersPage() {
  const { subscribe, reconnectTrigger } = useSocket()
  const { error: toastError, success: toastSuccess } = useToast()

  const servedUrl = useMemo(() => `/api/orders?status=served&since=${getTodayStartIso()}`, [])
  const [orders, setOrders] = useState(
    () => api.getCached('/api/orders?active=true')?.data?.orders || []
  )
  const [servedOrders, setServedOrders] = useState(
    () => api.getCached(servedUrl)?.data?.orders || []
  )
  const [menuItems, setMenuItems] = useState(
    () => api.getCached('/api/menu-items')?.data?.data || []
  )
  const menuLookup = useMemo(() => buildMenuLookup(menuItems), [menuItems])
  const [loading, setLoading] = useState(
    () => !api.getCached('/api/orders?active=true')
  )
  const [error, setError] = useState(null)

  const [searchQuery, setSearchQuery] = useState('')
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled())
  const [recentOrderIds, setRecentOrderIds] = useState(new Set())
  const [showServedToday, setShowServedToday] = useState(false)
  const [mobileCol, setMobileCol] = useState('placed')

  // View Order modal & Cancel modal state
  const [viewingOrder, setViewingOrder] = useState(null)
  const [cancellingOrder, setCancellingOrder] = useState(null)
  const [cancelReason, setCancelReason] = useState('')
  const [actionLoading, setActionLoading] = useState(false)

  // Refresh relative timestamps every 15s
  const [, setTick] = useState(0)
  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 15000)
    return () => clearInterval(interval)
  }, [])

  const fetchOrders = useCallback(async ({ silent = false } = {}) => {
    const hasCached = Boolean(api.getCached('/api/orders?active=true'))
    try {
      if (!silent && !hasCached) setLoading(true)
      setError(null)

      const currentServedUrl = `/api/orders?status=served&since=${getTodayStartIso()}`
      const [resActive, resServed, resMenu] = await Promise.all([
        api.get('/api/orders?active=true'),
        api.get(currentServedUrl),
        api.getCached('/api/menu-items')
          ? Promise.resolve(api.getCached('/api/menu-items'))
          : api.get('/api/menu-items').catch(() => null),
      ])
      setOrders(resActive.data?.orders || [])
      setServedOrders(resServed.data?.orders || [])
      if (resMenu?.data?.data) {
        setMenuItems(resMenu.data.data)
      }
      setLoading(false)
    } catch (err) {
      console.error('Failed to load orders:', err)
      if (!hasCached && !silent) {
        setError('Unable to load orders. Please check your connection.')
      }
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchOrders({ silent: Boolean(api.getCached('/api/orders?active=true')) })
  }, [fetchOrders, reconnectTrigger])

  // Real-time socket updates
  useEffect(() => {
    const unsubNew = subscribe('order:new', (payload) => {
      playOrderChime()
      toastSuccess(`New Order #${payload.orderNumber} placed for Table ${payload.tableNumber}!`)

      if (payload._id || payload.orderId) {
        const id = payload._id || payload.orderId
        setRecentOrderIds((prev) => new Set(prev).add(id))
        setTimeout(() => {
          setRecentOrderIds((prev) => {
            const next = new Set(prev)
            next.delete(id)
            return next
          })
        }, 3000)
      }

      fetchOrders({ silent: true })
    })

    const unsubUpdate = subscribe('order:updated', (payload) => {
      setOrders((prev) =>
        prev
          .map((ord) => (ord._id === payload.orderId ? { ...ord, status: payload.status } : ord))
          .filter((ord) => ord.status !== 'served' && ord.status !== 'cancelled')
      )

      if (payload.status === 'served') {
        fetchOrders({ silent: true })
      }
    })

    return () => {
      unsubNew()
      unsubUpdate()
    }
  }, [subscribe, fetchOrders, toastSuccess])

  const newOrdersCount = useMemo(
    () => orders.filter((o) => o.status === 'placed').length,
    [orders]
  )

  useEffect(() => {
    document.title =
      newOrdersCount > 0 ? `(${newOrdersCount}) New Orders • TableTap` : 'Orders Counter • TableTap'
    return () => {
      document.title = 'TableTap'
    }
  }, [newOrdersCount])

  const handleToggleSound = () => {
    const next = !soundOn
    setSoundOn(next)
    setSoundEnabled(next)
    if (next) playOrderChime()
  }

  const handleStatusTransition = async (orderId, targetStatus, reason = '') => {
    const prevOrders = [...orders]
    setOrders((current) =>
      current
        .map((o) => (o._id === orderId ? { ...o, status: targetStatus } : o))
        .filter((o) => targetStatus !== 'served' && targetStatus !== 'cancelled')
    )

    try {
      await api.patch(`/api/orders/${orderId}/status`, {
        status: targetStatus,
        reason: reason || undefined,
      })
      toastSuccess(
        targetStatus === 'with_staff'
          ? 'Order accepted and sent to staff!'
          : targetStatus === 'ready'
          ? 'Order marked ready to serve!'
          : targetStatus === 'served'
          ? 'Order marked served / complete!'
          : 'Order cancelled'
      )
    } catch (err) {
      setOrders(prevOrders)
      toastError(err.message || 'Failed to update order status')
    }
  }

  const handleConfirmCancel = async () => {
    if (!cancellingOrder) return
    setActionLoading(true)
    await handleStatusTransition(cancellingOrder._id, 'cancelled', cancelReason)
    setActionLoading(false)
    setCancellingOrder(null)
    setCancelReason('')
    setViewingOrder(null)
  }

  // Search filter across order number, table number, dish names, or note
  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return orders
    return orders.filter((ord) => {
      const numMatch = String(ord.orderNumber || '').toLowerCase().includes(q)
      const tableMatch = String(ord.tableNumber || '').toLowerCase().includes(q)
      const itemMatch = (ord.items || []).some((it) =>
        String(it.name || '').toLowerCase().includes(q)
      )
      const noteMatch = String(ord.note || '').toLowerCase().includes(q)
      return numMatch || tableMatch || itemMatch || noteMatch
    })
  }, [orders, searchQuery])

  const placedList = useMemo(
    () => filteredOrders.filter((o) => o.status === 'placed'),
    [filteredOrders]
  )
  const withStaffList = useMemo(
    () => filteredOrders.filter((o) => o.status === 'with_staff'),
    [filteredOrders]
  )
  const readyList = useMemo(
    () => filteredOrders.filter((o) => o.status === 'ready'),
    [filteredOrders]
  )

  const columns = useMemo(
    () => [
      {
        key: 'placed',
        title: 'NEW ORDERS',
        dotClass: 'bg-amber-500',
        badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
        emptyText: 'No new orders waiting',
        list: placedList,
      },
      {
        key: 'with_staff',
        title: 'WITH STAFF',
        dotClass: 'bg-sky-500',
        badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
        emptyText: 'No orders currently with staff',
        list: withStaffList,
      },
      {
        key: 'ready',
        title: 'READY TO SERVE',
        dotClass: 'bg-emerald-500',
        badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        emptyText: 'No orders waiting for pickup',
        list: readyList,
      },
    ],
    [placedList, withStaffList, readyList]
  )

  return (
    <div className="space-y-5 pb-12">
      {/* ── Top Bar: Summary + Sound, Search & Refresh ── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Left: Order Counts */}
        <div className="flex items-center gap-4 flex-wrap">
          <span className="text-xs sm:text-sm text-slate-500 font-medium tabular-nums">
            Active Orders:{' '}
            <strong className="text-slate-900 font-bold">{orders.length}</strong>
          </span>

          <button
            type="button"
            onClick={() => setShowServedToday((v) => !v)}
            className="text-xs sm:text-sm text-slate-500 hover:text-slate-900 font-medium tabular-nums cursor-pointer transition-colors"
            title="View served orders today"
          >
            Served Today:{' '}
            <strong className="text-slate-900 font-bold underline decoration-slate-300 underline-offset-4">
              {servedOrders.length}
            </strong>
          </button>
        </div>

        {/* Right: Sound, Search & Refresh */}
        <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
          <button
            type="button"
            onClick={handleToggleSound}
            className={`w-10 h-10 sm:w-9 sm:h-9 rounded-xl border flex items-center justify-center transition cursor-pointer shrink-0 ${
              soundOn
                ? 'bg-orange-50 border-orange-200 text-orange-600'
                : 'bg-white border-slate-200 text-slate-400 hover:text-slate-700'
            }`}
            title={soundOn ? 'Sound alerts ON' : 'Sound alerts OFF'}
            aria-label={soundOn ? 'Mute order chime' : 'Unmute order chime'}
          >
            {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <div className="relative flex-1 sm:w-52">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search"
              className="w-full h-9 pl-8 pr-7 rounded-xl bg-white border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => fetchOrders()}
            icon={RefreshCw}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => fetchOrders()} className="underline font-bold cursor-pointer">
            Retry
          </button>
        </div>
      )}

      {/* Collapsible Served Today Drawer */}
      {showServedToday && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Served Today ({servedOrders.length})
            </h3>
            <button
              type="button"
              onClick={() => setShowServedToday(false)}
              className="text-xs text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              Hide
            </button>
          </div>
          {servedOrders.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">No orders served yet today</p>
          ) : (
            <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
              {servedOrders.map((ord) => (
                <div key={ord._id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="font-semibold text-slate-900">
                      Order #{ord.orderNumber} • Table {formatTableNum(ord.tableNumber)}
                    </span>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                    </p>
                  </div>
                  <span className="text-[11px] text-slate-400 font-medium shrink-0 tabular-nums">
                    {new Date(ord.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Mobile Column Switcher Tabs (1-tap switching, no hidden swipe columns!) ── */}
      <div className="md:hidden grid grid-cols-3 gap-1.5 p-1 bg-slate-100 border border-slate-200/80 rounded-2xl">
        {columns.map((col) => {
          const isActive = mobileCol === col.key
          const shortTitle =
            col.key === 'placed' ? 'New' : col.key === 'with_staff' ? 'Staff' : 'Ready'
          return (
            <button
              key={col.key}
              type="button"
              onClick={() => setMobileCol(col.key)}
              className={`min-h-[42px] px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                isActive
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-200/70'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span className={`w-2 h-2 rounded-full shrink-0 ${col.dotClass}`} />
              <span>{shortTitle}</span>
              <span
                className={`min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-black border flex items-center justify-center tabular-nums ${col.badgeClass}`}
              >
                {col.list.length}
              </span>
            </button>
          )
        })}
      </div>

      {/* ── 3-Column Clean Kanban Board ── */}
      {loading && orders.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-96 bg-slate-200/70 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
          {columns.map((col) => (
            <section
              key={col.key}
              className={`${
                mobileCol === col.key ? 'flex' : 'hidden md:flex'
              } bg-slate-100/80 rounded-2xl border border-slate-200/80 p-3.5 sm:p-4 flex-col min-h-[360px] md:min-h-[460px] shadow-2xs`}
            >
              {/* Column Header */}
              <div className="flex items-center justify-between px-1 pb-3.5 border-b border-slate-100 mb-3.5">
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${col.dotClass}`} />
                  <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700">
                    {col.title}
                  </h3>
                </div>
                <span
                  className={`min-w-[24px] h-6 px-2 rounded-full text-[11px] font-bold border flex items-center justify-center tabular-nums ${col.badgeClass}`}
                >
                  {col.list.length}
                </span>
              </div>

              {/* Cards Stack */}
              <div className="space-y-3.5 flex-1 overflow-y-auto max-h-[70vh] pr-0.5">
                {col.list.length === 0 ? (
                  <div className="h-full min-h-[320px] flex items-center justify-center text-slate-400 text-xs font-medium">
                    {col.emptyText}
                  </div>
                ) : (
                  col.list.map((ord) => {
                    const isRecent = recentOrderIds.has(ord._id)
                    const totalQty = (ord.items || []).reduce(
                      (sum, it) => sum + (it.quantity || 1),
                      0
                    )

                    return (
                      <article
                        key={ord._id}
                        className={`bg-white rounded-2xl p-4 border shadow-xs transition-all ${
                          isRecent
                            ? 'border-orange-400 ring-2 ring-orange-400/25'
                            : 'border-slate-200/90 hover:border-slate-300'
                        }`}
                      >
                        {/* Top Title + Metadata Row */}
                        <div className="pb-3 border-b border-slate-100 space-y-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <div className="flex items-baseline gap-2 min-w-0">
                              <h4 className="font-bold text-sm text-slate-900 tracking-tight truncate">
                                Order #{ord.orderNumber} • Table {formatTableNum(ord.tableNumber)}
                              </h4>
                              {ord.isReorder && (
                                <span className="text-[10px] font-bold text-orange-600 uppercase shrink-0">
                                  Reorder
                                </span>
                              )}
                            </div>

                            <span className="text-xs font-bold text-slate-900 tabular-nums shrink-0">
                              ₹{calcOrderTotal(ord)}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 text-[11px] text-slate-500 font-medium">
                            {col.key === 'ready' ? (
                              <>
                                <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                  Ready
                                </span>
                                <span className="text-slate-300">•</span>
                                <span className="inline-flex items-center gap-1 text-slate-500">
                                  <User className="w-3 h-3 text-slate-400" />
                                  Staff: Kitchen
                                </span>
                              </>
                            ) : (
                              <>
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="w-3 h-3 text-slate-400" />
                                  {formatWaitingLabel(ord.createdAt)}
                                </span>
                                <span className="text-slate-300">•</span>
                                <span className="tabular-nums">
                                  {totalQty} {totalQty === 1 ? 'item' : 'items'}
                                </span>
                                {col.key === 'with_staff' && (
                                  <>
                                    <span className="text-slate-300">•</span>
                                    <span className="inline-flex items-center gap-1">
                                      <User className="w-3 h-3 text-slate-400" />
                                      Kitchen
                                    </span>
                                  </>
                                )}
                              </>
                            )}
                          </div>
                        </div>

                        {/* Clean Item Rows with Thumbnails & Simple Details */}
                        <div className="py-2.5 space-y-2">
                          <div className="divide-y divide-slate-100">
                            {ord.items.map((it, idx) => (
                              <OrderItemCardRow
                                key={idx}
                                item={it}
                                menuLookup={menuLookup}
                              />
                            ))}
                          </div>

                          {ord.note && (
                            <p className="pt-2 border-t border-slate-100 text-[11px] text-slate-700 leading-snug">
                              <span className="font-semibold text-amber-700 underline decoration-amber-500/75 underline-offset-[3px]">
                                Kitchen Note:
                              </span>{' '}
                              <span className="underline decoration-slate-400 underline-offset-[3px]">
                                {ord.note}
                              </span>
                            </p>
                          )}
                        </div>

                        {/* Column-Specific Action Footer */}
                        {col.key === 'placed' && (
                          <div className="pt-2 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleStatusTransition(ord._id, 'with_staff')}
                              className="flex-1 h-9 rounded-xl bg-orange-50 hover:bg-orange-100 border border-orange-200 text-orange-700 font-bold text-xs transition cursor-pointer"
                            >
                              Accept
                            </button>
                            <button
                              type="button"
                              onClick={() => setViewingOrder(ord)}
                              className="flex-1 h-9 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold text-xs transition cursor-pointer"
                            >
                              View
                            </button>
                          </div>
                        )}

                        {col.key === 'with_staff' && (
                          <div className="pt-2 flex items-center gap-2">
                            <div className="flex-1 h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-600">
                                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                                <span>Preparing</span>
                              </span>
                              <div className="w-16 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                                <div className="h-full w-2/3 bg-sky-500 rounded-full animate-pulse" />
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleStatusTransition(ord._id, 'ready')}
                              className="h-9 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs transition cursor-pointer shrink-0"
                              title="Mark ready to serve"
                            >
                              Ready
                            </button>
                          </div>
                        )}

                        {col.key === 'ready' && (
                          <div className="pt-2">
                            <button
                              type="button"
                              onClick={() => handleStatusTransition(ord._id, 'served')}
                              className="w-full h-9 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs transition cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Served / Complete</span>
                            </button>
                          </div>
                        )}
                      </article>
                    )
                  })
                )}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* ── View Order Details Modal ── */}
      <Modal
        isOpen={Boolean(viewingOrder)}
        onClose={() => setViewingOrder(null)}
        title={
          viewingOrder
            ? `Order #${viewingOrder.orderNumber} • Table ${formatTableNum(viewingOrder.tableNumber)}`
            : 'Order Details'
        }
        description={
          viewingOrder ? `Placed ${formatWaitingLabel(viewingOrder.createdAt)}` : undefined
        }
        size="sm"
      >
        {viewingOrder && (
          <div className="space-y-4">
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              {viewingOrder.items.map((it, idx) => (
                <OrderItemCardRow
                  key={idx}
                  item={it}
                  menuLookup={menuLookup}
                  showPrice
                />
              ))}
            </div>

            <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-100/80 border border-slate-200/80 text-xs">
              <span className="font-semibold text-slate-600">Order Total</span>
              <span className="font-extrabold text-slate-900 tabular-nums">
                ₹{calcOrderTotal(viewingOrder)}
              </span>
            </div>

            {viewingOrder.note && (
              <p className="text-xs text-slate-700 pt-2 border-t border-slate-100">
                <span className="font-bold text-amber-700 underline decoration-amber-500/75 underline-offset-[3px]">
                  Kitchen Note:
                </span>{' '}
                <span className="underline decoration-slate-400 underline-offset-[3px]">
                  {viewingOrder.note}
                </span>
              </p>
            )}

            <div className="flex items-center justify-between gap-2 pt-2">
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  setCancellingOrder(viewingOrder)
                  setViewingOrder(null)
                }}
              >
                Cancel Order
              </Button>
              <div className="flex items-center gap-2">
                <Button variant="secondary" size="sm" onClick={() => setViewingOrder(null)}>
                  Close
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    handleStatusTransition(viewingOrder._id, 'with_staff')
                    setViewingOrder(null)
                  }}
                >
                  Accept
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* ── Cancel Order Dialog Modal ── */}
      <Modal
        isOpen={Boolean(cancellingOrder)}
        onClose={() => {
          setCancellingOrder(null)
          setCancelReason('')
        }}
        title={`Cancel Order #${cancellingOrder?.orderNumber}?`}
        description={`Table ${cancellingOrder?.tableNumber}. This order will be excluded from the session bill.`}
        size="sm"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase tracking-wider">
              Reason (optional)
            </label>
            <input
              type="text"
              maxLength={200}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="e.g. Guest changed mind, kitchen item out of stock"
              className="w-full min-h-[44px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:bg-white focus:border-rose-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <Button
              variant="secondary"
              size="md"
              onClick={() => {
                setCancellingOrder(null)
                setCancelReason('')
              }}
              disabled={actionLoading}
            >
              Keep Order
            </Button>
            <Button
              variant="danger"
              size="md"
              loading={actionLoading}
              onClick={handleConfirmCancel}
            >
              Confirm Cancel
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
