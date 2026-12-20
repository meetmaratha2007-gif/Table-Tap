import React, { useState, useEffect, useMemo, useCallback } from 'react'
import {
  BellRing,
  CheckCircle2,
  ChefHat,
  Receipt,
  RefreshCw,
  UtensilsCrossed,
  Check,
  Sparkles,
} from 'lucide-react'
import api from '../../services/api'
import { useSocket } from '../../context/SocketContext'
import { playOrderChime, stopWaiterAlertLoop } from '../../utils/audioAlert'
import { useToast } from '../../components/ui/Toast'
import Button from '../../components/ui/Button'
import EmptyState from '../../components/ui/EmptyState'
import ErrorState from '../../components/ui/ErrorState'

function formatTableNum(num) {
  const n = String(num || '').trim()
  if (!n) return '--'
  return /^\d+$/.test(n) && n.length === 1 ? `0${n}` : n
}

function formatINR(value) {
  const num = Number(value) || 0
  return num.toLocaleString('en-IN', {
    minimumFractionDigits: Number.isInteger(num) ? 0 : 2,
    maximumFractionDigits: 2,
  })
}

export default function AdminServicePage() {
  const { subscribe, reconnectTrigger } = useSocket()
  const { success: toastSuccess, error: toastError } = useToast()

  const [orders, setOrders] = useState(
    () => api.getCached('/api/orders?active=true')?.data?.orders || []
  )
  // Keep recently served orders visible so the waiter sees "Tap to Mark" -> "Served ✓"
  const [recentlyServedIds, setRecentlyServedIds] = useState(() => new Set())
  const [serviceRequests, setServiceRequests] = useState(
    () => api.getCached('/api/service-requests')?.data?.requests || []
  )
  const [hiddenDoneIds, setHiddenDoneIds] = useState(() => new Set())

  const [loading, setLoading] = useState(
    () => !api.getCached('/api/orders?active=true') && !api.getCached('/api/service-requests')
  )
  const [error, setError] = useState(null)
  const [actionLoadingId, setActionLoadingId] = useState(null)
  const [filterTab, setFilterTab] = useState('all') // all | orders | bells | bills

  const fetchAll = useCallback(async ({ silent = false } = {}) => {
    const hasCached = Boolean(
      api.getCached('/api/orders?active=true') || api.getCached('/api/service-requests')
    )
    try {
      if (!silent && !hasCached) setLoading(true)
      setError(null)
      const [ordersRes, reqsRes] = await Promise.all([
        api.get('/api/orders?active=true'),
        api.get('/api/service-requests'),
      ])
      const fetchedOrders = ordersRes.data?.orders || []
      setOrders((prev) => {
        // Preserve any order just marked served in this session so "Served ✓" remains visible
        const preservedServed = prev.filter(
          (o) => o.status === 'served' && !fetchedOrders.some((fo) => fo._id === o._id)
        )
        return [...fetchedOrders, ...preservedServed]
      })
      setServiceRequests(reqsRes.data?.requests || [])
      setLoading(false)
    } catch (err) {
      console.error('Failed to load waiter station data:', err)
      if (!hasCached && !silent) {
        setError('Unable to load waiter feed. Please retry.')
      }
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchAll({
      silent: Boolean(
        api.getCached('/api/orders?active=true') || api.getCached('/api/service-requests')
      ),
    })
  }, [fetchAll, reconnectTrigger])

  // Real-time socket subscriptions
  useEffect(() => {
    const unsubNew = subscribe('order:new', () => {
      fetchAll({ silent: true })
    })

    const unsubOrderUpdate = subscribe('order:updated', (payload) => {
      if (!payload) return
      if (payload.status === 'ready') {
        playOrderChime()
        toastSuccess(`Order #${payload.orderNumber} is Ready to serve!`)
      }
      setOrders((prev) => {
        const exists = prev.some((o) => o._id === payload.orderId)
        if (!exists && (payload.status === 'with_staff' || payload.status === 'ready')) {
          fetchAll({ silent: true })
          return prev
        }
        return prev
          .map((o) => (o._id === payload.orderId ? { ...o, status: payload.status } : o))
          .filter((o) => o.status !== 'cancelled')
      })
    })

    const unsubWaiter = subscribe('waiter:called', (payload) => {
      if (!payload) return
      const newReq = {
        id: payload.requestId || `waiter_${Date.now()}`,
        tableNumber: payload.tableNumber,
        tableLabel: payload.tableLabel || `Table ${payload.tableNumber}`,
        type: 'waiter_call',
        message: payload.message || 'Customer requested a waiter',
        status: 'pending',
        createdAt: payload.requestedAt || new Date().toISOString(),
      }
      setServiceRequests((prev) => {
        if (prev.some((r) => r.id === newReq.id)) return prev
        return [newReq, ...prev]
      })
    })

    const unsubBillReq = subscribe('bill:payment_requested', (payload) => {
      if (!payload) return
      const newReq = {
        id: payload.requestId || `bill_${Date.now()}`,
        tableNumber: payload.tableNumber,
        tableLabel: payload.tableLabel || `Table ${payload.tableNumber}`,
        type: 'bill_request',
        message: `Total ₹${formatINR(payload.amount)} • ${String(payload.method || 'upi')
          .replace('_', ' ')
          .toUpperCase()}`,
        amount: payload.amount || 0,
        tipAmount: payload.tipAmount || 0,
        paymentMethod: payload.method || '',
        splitWays: payload.splitWays || 1,
        payerName: payload.payerName || '',
        status: 'pending',
        createdAt: payload.requestedAt || new Date().toISOString(),
      }
      setServiceRequests((prev) => {
        if (prev.some((r) => r.id === newReq.id)) return prev
        return [newReq, ...prev]
      })
    })

    const unsubReqUpdated = subscribe('service_request:updated', (payload) => {
      if (!payload?.requestId) return
      setServiceRequests((prev) =>
        prev.map((r) => (r.id === payload.requestId ? { ...r, status: payload.status } : r))
      )
    })

    return () => {
      unsubNew()
      unsubOrderUpdate()
      unsubWaiter()
      unsubBillReq()
      unsubReqUpdated()
    }
  }, [subscribe, fetchAll, toastSuccess])

  // Tap to Mark order (Ready -> Served, or Cooking -> Ready)
  const handleOrderTapToMark = async (order, targetStatus) => {
    const prevOrders = [...orders]
    setActionLoadingId(order._id)

    setOrders((current) =>
      current.map((o) => (o._id === order._id ? { ...o, status: targetStatus } : o))
    )
    if (targetStatus === 'served') {
      setRecentlyServedIds((prev) => {
        const next = new Set(prev)
        next.add(order._id)
        return next
      })
    }

    try {
      await api.patch(`/api/orders/${order._id}/status`, { status: targetStatus })
      toastSuccess(
        targetStatus === 'served'
          ? `Table ${formatTableNum(order.tableNumber)} Order #${order.orderNumber} marked Served!`
          : `Order #${order.orderNumber} marked Ready!`
      )
    } catch (err) {
      setOrders(prevOrders)
      toastError(err.message || 'Failed to update order status')
    } finally {
      setActionLoadingId(null)
    }
  }

  // Tap to Mark service bell / bill request -> Done (also stops bell ring if attending)
  const handleServiceReqDone = async (reqItem) => {
    setActionLoadingId(reqItem.id)
    setServiceRequests((prev) =>
      prev.map((r) => (r.id === reqItem.id ? { ...r, status: 'done' } : r))
    )
    stopWaiterAlertLoop()

    try {
      if (reqItem.id && !String(reqItem.id).startsWith('waiter_') && !String(reqItem.id).startsWith('bill_')) {
        await api.patch(`/api/service-requests/${reqItem.id}/done`)
        api.clearCache(['/api/service-requests'])
      }
      toastSuccess(`Table ${formatTableNum(reqItem.tableNumber)} marked Done!`)
    } catch (err) {
      toastError(err.message || 'Could not update request')
    } finally {
      setActionLoadingId(null)
    }
  }

  const waiterOrders = useMemo(() => {
    return orders.filter(
      (o) =>
        o.status === 'with_staff' ||
        o.status === 'ready' ||
        (o.status === 'served' && recentlyServedIds.has(o._id) && !hiddenDoneIds.has(o._id))
    )
  }, [orders, recentlyServedIds, hiddenDoneIds])

  const visibleRequests = useMemo(() => {
    return serviceRequests.filter((r) => !hiddenDoneIds.has(r.id))
  }, [serviceRequests, hiddenDoneIds])

  const pendingCounts = useMemo(() => {
    const orderPending = waiterOrders.filter((o) => o.status !== 'served').length
    const bellPending = visibleRequests.filter(
      (r) => r.type === 'waiter_call' && r.status === 'pending'
    ).length
    const billPending = visibleRequests.filter(
      (r) => r.type === 'bill_request' && r.status === 'pending'
    ).length
    return {
      total: orderPending + bellPending + billPending,
      orders: orderPending,
      bells: bellPending,
      bills: billPending,
    }
  }, [waiterOrders, visibleRequests])

  const hasCompletedToClear = useMemo(() => {
    return (
      waiterOrders.some((o) => o.status === 'served') ||
      visibleRequests.some((r) => r.status === 'done')
    )
  }, [waiterOrders, visibleRequests])

  const handleClearCompleted = () => {
    setHiddenDoneIds((prev) => {
      const next = new Set(prev)
      waiterOrders.forEach((o) => {
        if (o.status === 'served') next.add(o._id)
      })
      visibleRequests.forEach((r) => {
        if (r.status === 'done') next.add(r.id)
      })
      return next
    })
  }

  // Unified chronological feed sorted cleanly: pending/ready first, then done/served
  const feedCards = useMemo(() => {
    const items = []

    if (filterTab === 'all' || filterTab === 'orders') {
      for (const ord of waiterOrders) {
        items.push({
          kind: 'order',
          id: ord._id,
          isPending: ord.status !== 'served',
          sortTime: new Date(ord.updatedAt || ord.createdAt || 0).getTime(),
          data: ord,
        })
      }
    }

    if (filterTab === 'all' || filterTab === 'bells') {
      for (const req of visibleRequests.filter((r) => r.type === 'waiter_call')) {
        items.push({
          kind: 'bell',
          id: req.id,
          isPending: req.status === 'pending',
          sortTime: new Date(req.createdAt || 0).getTime(),
          data: req,
        })
      }
    }

    if (filterTab === 'all' || filterTab === 'bills') {
      for (const req of visibleRequests.filter((r) => r.type === 'bill_request')) {
        items.push({
          kind: 'bill',
          id: req.id,
          isPending: req.status === 'pending',
          sortTime: new Date(req.createdAt || 0).getTime(),
          data: req,
        })
      }
    }

    return items.sort((a, b) => {
      if (a.isPending !== b.isPending) return a.isPending ? -1 : 1
      return b.sortTime - a.sortTime
    })
  }, [filterTab, waiterOrders, visibleRequests])

  return (
    <div className="space-y-5 pb-14 max-w-4xl mx-auto">
      {/* ── Waiter Station Header ── */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-card space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl font-black text-slate-900 tracking-tight">Waiter</h2>
              {pendingCounts.total > 0 && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-orange-100 text-orange-700 tabular-nums">
                  {pendingCounts.total} Pending
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Ready orders, customer service bells & table bill requests
            </p>
          </div>

          <div className="flex items-center gap-2">
            {hasCompletedToClear && (
              <Button
                variant="secondary"
                size="sm"
                onClick={handleClearCompleted}
                icon={Sparkles}
              >
                Clear Done
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => fetchAll()}
              icon={RefreshCw}
              aria-label="Refresh waiter tasks"
            >
              Refresh
            </Button>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {[
            { id: 'all', label: 'All', count: pendingCounts.total },
            { id: 'orders', label: 'Orders', count: pendingCounts.orders },
            { id: 'bells', label: 'Service Bell', count: pendingCounts.bells },
            { id: 'bills', label: 'Bill Req', count: pendingCounts.bills },
          ].map((tab) => {
            const active = filterTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id)}
                className={`min-h-[36px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 border transition cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>{tab.label}</span>
                {tab.count > 0 && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-black tabular-nums ${
                      active ? 'bg-orange-500 text-white' : 'bg-orange-100 text-orange-700'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Error State */}
      {error && <ErrorState message={error} onRetry={fetchAll} />}

      {/* Loading Skeleton */}
      {loading && feedCards.length === 0 ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 bg-slate-200/70 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : feedCards.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 shadow-card">
          <EmptyState
            icon={UtensilsCrossed}
            title="All Caught Up!"
            description="No pending orders, service bells, or bill requests right now. New alerts will appear here live."
          />
        </div>
      ) : (
        <div className="space-y-3.5">
          {feedCards.map((card) => {
            /* ── Card 1: Order Ready / With Staff / Served ── */
            if (card.kind === 'order') {
              const ord = card.data
              const isReady = ord.status === 'ready'
              const isWithStaff = ord.status === 'with_staff'
              const isServed = ord.status === 'served'
              const isLoading = actionLoadingId === ord._id

              return (
                <article
                  key={ord._id}
                  className={`bg-white rounded-2xl border p-4 sm:p-5 shadow-card transition-all ${
                    isServed
                      ? 'border-emerald-200 bg-emerald-50/30 opacity-85'
                      : isReady
                      ? 'border-emerald-300 ring-1 ring-emerald-500/20'
                      : 'border-slate-200/80'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-2 min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-base font-black text-slate-900">
                          Table {formatTableNum(ord.tableNumber)}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="text-sm font-bold text-slate-700">
                          Order #{ord.orderNumber}
                        </span>
                        {isReady && (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Ready
                          </span>
                        )}
                        {isWithStaff && (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-sky-700 border border-sky-200 inline-flex items-center gap-1">
                            <ChefHat className="w-3 h-3" /> Preparing
                          </span>
                        )}
                        {isServed && (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 inline-flex items-center gap-1">
                            <Check className="w-3 h-3" /> Served
                          </span>
                        )}
                      </div>

                      {/* Order items summary */}
                      <div className="flex flex-wrap gap-1.5">
                        {ord.items.map((it, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/80 text-xs font-semibold text-slate-800"
                          >
                            <span className="font-black text-orange-600 tabular-nums">
                              {it.quantity}×
                            </span>
                            <span>
                              {it.name}
                              {it.selectedSize?.name ? ` (${it.selectedSize.name})` : ''}
                            </span>
                            {it.spiceLevel && (
                              <span className="text-[10px] text-amber-700">({it.spiceLevel})</span>
                            )}
                            {it.allergyNote && (
                              <span className="text-[10px] font-bold text-rose-600">
                                • Allergy: {it.allergyNote}
                              </span>
                            )}
                          </span>
                        ))}
                      </div>

                      {ord.note && (
                        <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 inline-block">
                          <span className="font-bold">Note:</span> {ord.note}
                        </p>
                      )}
                    </div>

                    {/* Tap to Mark -> Served */}
                    <div className="shrink-0">
                      {isServed ? (
                        <div className="min-h-[46px] px-5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-extrabold text-sm flex items-center justify-center gap-2">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Served</span>
                        </div>
                      ) : isReady ? (
                        <button
                          type="button"
                          disabled={isLoading}
                          onClick={() => handleOrderTapToMark(ord, 'served')}
                          className="w-full sm:w-auto min-h-[48px] px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-extrabold text-sm transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>{isLoading ? 'Marking...' : 'Tap to Mark'}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isLoading}
                          onClick={() => handleOrderTapToMark(ord, 'ready')}
                          className="w-full sm:w-auto min-h-[48px] px-6 rounded-xl bg-sky-600 hover:bg-sky-700 active:scale-95 text-white font-extrabold text-sm transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                        >
                          <ChefHat className="w-4 h-4" />
                          <span>{isLoading ? 'Updating...' : 'Tap to Mark Ready'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              )
            }

            /* ── Card 2: Service Bell (Waiter Request) ── */
            if (card.kind === 'bell') {
              const req = card.data
              const isDone = req.status === 'done'
              const isLoading = actionLoadingId === req.id

              return (
                <article
                  key={req.id}
                  className={`bg-white rounded-2xl border p-4 sm:p-5 shadow-card transition-all ${
                    isDone
                      ? 'border-emerald-200 bg-emerald-50/30 opacity-85'
                      : 'border-orange-300 ring-1 ring-orange-500/20'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                          isDone
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-orange-100 text-orange-600 animate-pulse'
                        }`}
                      >
                        <BellRing className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-base font-black text-slate-900">
                            Table {formatTableNum(req.tableNumber)}
                          </span>
                          <span className="text-slate-300">•</span>
                          <span className="text-sm font-bold text-orange-600">Service Bell</span>
                        </div>
                        <p className="text-xs font-semibold text-slate-600 mt-1">
                          {req.message || 'Customer requested a waiter'}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {isDone ? (
                        <div className="min-h-[46px] px-5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-extrabold text-sm flex items-center justify-center gap-2">
                          <Check className="w-4 h-4" />
                          <span>Done</span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isLoading}
                          onClick={() => handleServiceReqDone(req)}
                          className="w-full sm:w-auto min-h-[48px] px-6 rounded-xl bg-orange-600 hover:bg-orange-700 active:scale-95 text-white font-extrabold text-sm transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>{isLoading ? 'Marking...' : 'Tap to Mark'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              )
            }

            /* ── Card 3: Bill Request (Pay at Table) ── */
            const req = card.data
            const isDone = req.status === 'done'
            const isLoading = actionLoadingId === req.id
            const methodLabel = String(req.paymentMethod || 'upi').replace('_', ' ').toUpperCase()

            return (
              <article
                key={req.id}
                className={`bg-white rounded-2xl border p-4 sm:p-5 shadow-card transition-all ${
                  isDone
                    ? 'border-emerald-200 bg-emerald-50/30 opacity-85'
                    : 'border-sky-300 ring-1 ring-sky-500/20'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                        isDone ? 'bg-emerald-100 text-emerald-700' : 'bg-sky-100 text-sky-600'
                      }`}
                    >
                      <Receipt className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-base font-black text-slate-900">
                          Table {formatTableNum(req.tableNumber)}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="text-sm font-bold text-sky-700">Bill Req</span>
                      </div>
                      <p className="text-xs font-bold text-slate-800 mt-1 tabular-nums">
                        Total ₹{formatINR(req.amount)} • {methodLabel}
                        {req.tipAmount > 0 && (
                          <span className="text-emerald-700 ml-1.5">
                            (Tip ₹{formatINR(req.tipAmount)})
                          </span>
                        )}
                        {req.payerName && (
                          <span className="text-slate-500 ml-1.5">({req.payerName})</span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {isDone ? (
                      <div className="min-h-[46px] px-5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-extrabold text-sm flex items-center justify-center gap-2">
                        <Check className="w-4 h-4" />
                        <span>Done</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={() => handleServiceReqDone(req)}
                        className="w-full sm:w-auto min-h-[48px] px-6 rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-95 text-white font-extrabold text-sm transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{isLoading ? 'Marking...' : 'Tap to Mark'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
