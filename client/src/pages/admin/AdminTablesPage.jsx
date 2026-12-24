import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { createPortal } from 'react-dom'
import {
  Printer,
  CreditCard,
  Banknote,
  QrCode,
  AlertTriangle,
  RefreshCw,
  Clock,
  CheckCircle2,
  Receipt,
  User,
  Landmark,
} from 'lucide-react'
import api from '../../services/api'
import { useSocket } from '../../context/SocketContext'
import { useAuth } from '../../context/AuthContext'
import { StatCard } from '../../components/ui/Card'
import Drawer from '../../components/ui/Drawer'
import Modal from '../../components/ui/Modal'
import Button from '../../components/ui/Button'
import SegmentedControl from '../../components/ui/SegmentedControl'
import { useToast } from '../../components/ui/Toast'
import Badge from '../../components/ui/StatusPill'

const METHOD_META = {
  cash: { label: 'Cash', icon: Banknote },
  upi: { label: 'UPI QR', icon: QrCode },
  card: { label: 'Card', icon: CreditCard },
  bank_transfer: { label: 'Bank Transfer', icon: Landmark },
}

const formatMoney = (value) => (Number(value) || 0).toFixed(2)

const calcItemUnitPrice = (it) => {
  const base = Number(it?.price) || 0
  const size = Number(it?.selectedSize?.price) || 0
  const extras = (it?.extras || []).reduce((s, ex) => s + (Number(ex?.price) || 0), 0)
  const deals = (it?.selectedDeals || []).reduce((s, dl) => s + (Number(dl?.price) || 0), 0)
  return base + size + extras + deals
}

const calcItemLineTotal = (it) => calcItemUnitPrice(it) * (Number(it?.quantity) || 1)

const formatElapsed = (startedAt) => {
  if (!startedAt) return ''
  const diffMs = Date.now() - new Date(startedAt).getTime()
  const mins = Math.max(0, Math.floor(diffMs / (1000 * 60)))
  if (mins < 60) return `${mins}m`
  const hours = Math.floor(mins / 60)
  const remMins = mins % 60
  return `${hours}h ${remMins}m`
}

export default function AdminTablesPage() {
  const { subscribe, reconnectTrigger } = useSocket()
  const { restaurant: authRestaurant } = useAuth()
  const { success: toastSuccess, error: toastError } = useToast()

  const [cafeInfo, setCafeInfo] = useState(
    () => api.getCached('/api/restaurant')?.data?.restaurant || authRestaurant || null
  )

  useEffect(() => {
    api.get('/api/restaurant')
      .then((res) => {
        if (res.data?.restaurant) setCafeInfo(res.data.restaurant)
      })
      .catch(() => {})
  }, [])

  const [tables, setTables] = useState(
    () => api.getCached('/api/tables/status')?.data?.tables || []
  )
  const [loading, setLoading] = useState(() => !api.getCached('/api/tables/status'))
  const [error, setError] = useState(null)

  // Drawer state
  const [selectedTable, setSelectedTable] = useState(null)
  const [sessionDetail, setSessionDetail] = useState(null)
  const [sessionOrders, setSessionOrders] = useState([])
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [detailError, setDetailError] = useState(null)

  // Payment modal state
  const [showPayModal, setShowPayModal] = useState(false)
  const [payMethod, setPayMethod] = useState('cash')
  const [overrideMethod, setOverrideMethod] = useState(false)
  const [paySubmitting, setPaySubmitting] = useState(false)
  const [pendingOrdersConflict, setPendingOrdersConflict] = useState(null)
  const [paymentSuccess, setPaymentSuccess] = useState(false)

  // Fetch tables status
  const fetchTablesStatus = useCallback(async ({ silent = false } = {}) => {
    const hasCached = Boolean(api.getCached('/api/tables/status'))
    try {
      if (!silent && !hasCached) {
        setLoading(true)
      }
      setError(null)
      const res = await api.get('/api/tables/status')
      setTables(res.data?.tables || [])
      setLoading(false)
    } catch (err) {
      console.error('Failed to load tables status:', err)
      if (!hasCached && !silent) {
        setError('Unable to load tables status. Please retry.')
      }
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchTablesStatus({ silent: Boolean(api.getCached('/api/tables/status')) })
  }, [fetchTablesStatus, reconnectTrigger])

  // Socket updates
  useEffect(() => {
    const unsubNew = subscribe('order:new', () => fetchTablesStatus())
    const unsubUpdate = subscribe('order:updated', () => fetchTablesStatus())
    const unsubClosed = subscribe('session:closed', () => {
      fetchTablesStatus()
      if (selectedTable) {
        setSelectedTable(null)
        setSessionDetail(null)
      }
    })

    const unsubBillReq = subscribe('bill:payment_requested', (payload) => {
      if (!payload || !selectedTable) return
      if (String(payload.tableNumber) === String(selectedTable.number) && payload.method) {
        setSessionDetail((prev) =>
          prev
            ? {
                ...prev,
                tipAmount: payload.tipAmount ?? prev.tipAmount,
                requestedPayment: {
                  requestId: payload.requestId,
                  method: payload.method,
                  amount: payload.amount || 0,
                  tipAmount: payload.tipAmount || 0,
                  splitWays: payload.splitWays || 1,
                  payerName: payload.payerName || '',
                  status: 'pending',
                  requestedAt: payload.requestedAt,
                },
              }
            : prev
        )
        setPayMethod(payload.method)
        setOverrideMethod(false)
      }
    })

    return () => {
      unsubNew()
      unsubUpdate()
      unsubClosed()
      unsubBillReq()
    }
  }, [subscribe, fetchTablesStatus, selectedTable])

  // Open drawer and load session detail
  const handleOpenTable = async (tbl) => {
    setSelectedTable(tbl)
    setSessionDetail(null)
    setSessionOrders([])
    setDetailError(null)
    setPendingOrdersConflict(null)
    setPaymentSuccess(false)
    setOverrideMethod(false)

    if (tbl.session?.sessionId) {
      setLoadingDetail(true)
      setDetailError(null)
      try {
        const res = await api.get(`/api/sessions/${tbl.session.sessionId}`)
        const detail = res.data?.session
        setSessionDetail(detail)
        setSessionOrders(detail?.orders || [])
        if (detail?.requestedPayment?.method) {
          setPayMethod(detail.requestedPayment.method)
        } else {
          setPayMethod('cash')
        }
      } catch (err) {
        console.error('Failed to load session detail:', err)
        setDetailError('Could not load session orders. Please close and reopen the drawer.')
      } finally {
        setLoadingDetail(false)
      }
    }
  }

  // Print Bill handler
  const handlePrintBill = () => {
    window.print()
  }

  // Process payment
  const handlePay = async (force = false) => {
    if (!selectedTable?.session?.sessionId) return

    setPaySubmitting(true)
    try {
      await api.post(`/api/sessions/${selectedTable.session.sessionId}/pay`, {
        method: payMethod,
        force,
      })

      // Show animated check-draw success
      setPaymentSuccess(true)
      const paidAmt = formatMoney(sessionDetail?.total ?? selectedTable.session.total)
      const paidLabel = METHOD_META[payMethod]?.label || payMethod.toUpperCase()
      toastSuccess(`Payment of ₹${paidAmt} recorded via ${paidLabel}!`)

      setTimeout(() => {
        setShowPayModal(false)
        setSelectedTable(null)
        setSessionDetail(null)
        setPendingOrdersConflict(null)
        setPaymentSuccess(false)
        fetchTablesStatus()
      }, 1500)
    } catch (err) {
      const resp = err.response?.data
      if (resp?.code === 'ORDERS_PENDING') {
        setPendingOrdersConflict(resp.unservedOrders || [])
      } else {
        toastError(resp?.message || err.message || 'Payment processing failed')
      }
    } finally {
      setPaySubmitting(false)
    }
  }

  // Stats calculation
  const freeCount = useMemo(() => tables.filter((t) => !t.session).length, [tables])
  const occupiedCount = useMemo(() => tables.filter((t) => Boolean(t.session)).length, [tables])
  const attentionCount = useMemo(
    () => tables.filter((t) => t.session?.hasPendingOrders).length,
    [tables]
  )

  // Group tables by section
  const groupedSections = useMemo(() => {
    const map = {}
    for (const t of tables) {
      const sec = t.section?.trim() || 'Main Floor'
      if (!map[sec]) map[sec] = []
      map[sec].push(t)
    }
    return Object.entries(map).map(([section, tbls]) => ({
      section,
      tables: tbls.sort((a, b) => Number(a.number) - Number(b.number)),
    }))
  }, [tables])

  return (
    <div className="space-y-6 pb-12">
      {/* ── Stat Cards ── */}
      <div className="no-print grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
        <StatCard
          label="Free Tables"
          value={loading ? '...' : freeCount}
          subtext="Available for seating"
          variant="success"
          loading={loading}
        />
        <StatCard
          label="Occupied Tables"
          value={loading ? '...' : occupiedCount}
          subtext="Active guest sessions"
          variant="warning"
          loading={loading}
        />
        <StatCard
          label="Needs Attention"
          value={loading ? '...' : attentionCount}
          subtext="Unserved kitchen tickets"
          variant="brand"
          loading={loading}
          className="col-span-2 sm:col-span-1"
        />
      </div>

      {/* ── Controls & Legend ── */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-card">
        {/* Legend */}
        <div className="flex items-center gap-4 text-xs font-semibold text-slate-600 flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-md bg-emerald-100 border border-emerald-300" />
            <span>Free</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-md bg-amber-100 border border-amber-300" />
            <span>Occupied</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-md bg-amber-100 border-2 border-orange-500 ring-2 ring-orange-300/40" />
            <span>Kitchen Pending</span>
          </div>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={fetchTablesStatus}
          icon={RefreshCw}
          aria-label="Refresh table statuses"
        >
          Refresh Floor
        </Button>
      </div>

      {/* ── Error state ── */}
      {error && <div className="no-print p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl">{error}</div>}

      {/* ── Floor Grid Grouped by Section ── */}
      {loading && tables.length === 0 ? (
        <div className="no-print grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="h-32 bg-slate-200/70 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="no-print space-y-6">
          {groupedSections.map(({ section, tables: secTables }) => (
            <div key={section} className="space-y-3">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider px-1">
                {section} ({secTables.length} tables)
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
                {secTables.map((tbl) => {
                  const isOccupied = Boolean(tbl.session)
                  const hasPending = tbl.session?.hasPendingOrders

                  return (
                    <button
                      key={tbl.tableId}
                      type="button"
                      onClick={() => handleOpenTable(tbl)}
                      className={`p-3.5 sm:p-4 rounded-2xl border text-left transition-all relative flex flex-col justify-between min-h-[132px] cursor-pointer select-none active:scale-[0.98] ${
                        isOccupied
                          ? hasPending
                            ? 'bg-amber-50/70 border-amber-300 shadow-card ring-2 ring-orange-500/50 animate-pulse-ring'
                            : 'bg-amber-50/50 border-amber-200/90 shadow-card'
                          : 'bg-emerald-50/30 border-emerald-200/80 hover:bg-emerald-50/60 hover:border-emerald-300'
                      }`}
                    >
                      {/* Top Table Info */}
                      <div className="flex items-start justify-between w-full">
                        <div>
                          <span className="font-black text-xl sm:text-2xl text-slate-900 tracking-tight block">
                            T-{tbl.number}
                          </span>
                          <span className="text-[10px] font-semibold text-slate-500 truncate block max-w-[80px]">
                            {tbl.label || `Table ${tbl.number}`}
                          </span>
                        </div>
                        <span
                          className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                            isOccupied
                              ? hasPending
                                ? 'bg-orange-500 animate-pulse'
                                : 'bg-amber-500'
                              : 'bg-emerald-500'
                          }`}
                        />
                      </div>

                      {/* Bottom Info: Time & Total */}
                      {isOccupied ? (
                        <div className="pt-2 border-t border-amber-200/60 flex items-center justify-between text-xs w-full">
                          <span className="text-slate-500 text-[11px] font-semibold flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatElapsed(tbl.session.startedAt)}
                          </span>
                          <span className="font-extrabold text-slate-900 tabular-nums">
                            ₹{tbl.session.total}
                          </span>
                        </div>
                      ) : (
                        <div className="pt-2 border-t border-emerald-200/60 text-[11px] font-semibold text-emerald-700 flex items-center justify-between">
                          <span>Free</span>
                          <span className="text-slate-400">Available</span>
                        </div>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Slide-in-Right Drawer: Table & Bill Checkout ── */}
      <Drawer
        isOpen={Boolean(selectedTable)}
        onClose={() => {
          setSelectedTable(null)
          setSessionDetail(null)
          setPendingOrdersConflict(null)
        }}
        title={`Table ${selectedTable?.number} Details`}
        subtitle={
          selectedTable?.session
            ? `Active session • Started ${formatElapsed(selectedTable.session.startedAt)} ago`
            : 'Table is currently free'
        }
        width="md"
        footer={
          selectedTable?.session && (
            <div className="flex items-center gap-3">
              <Button
                variant="secondary"
                size="md"
                icon={Printer}
                onClick={handlePrintBill}
                className="flex-1"
              >
                Print Bill
              </Button>
              <Button
                variant="primary"
                size="md"
                icon={Receipt}
                onClick={() => {
                  const reqMethod = sessionDetail?.requestedPayment?.method
                  if (reqMethod) {
                    setPayMethod(reqMethod)
                    setOverrideMethod(false)
                  }
                  setShowPayModal(true)
                }}
                className="flex-1"
              >
                Take Payment
              </Button>
            </div>
          )
        }
      >
        {selectedTable && (
          <div className="space-y-6">
            {!selectedTable.session ? (
              <div className="text-center py-12">
                <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h4 className="text-base font-bold text-slate-900">Table is Free</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                  Guests can scan the QR code on Table {selectedTable.number} to place their order.
                </p>
              </div>
            ) : (
              <>
                {/* Session Customer Header if available */}
                {(sessionDetail?.customerName || sessionDetail?.customerPhone) && (
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-slate-400" />
                      <span className="font-semibold text-slate-800">
                        {sessionDetail.customerName || 'Guest'}
                      </span>
                    </div>
                    {sessionDetail.customerPhone && (
                      <span className="text-slate-500 tabular-nums">{sessionDetail.customerPhone}</span>
                    )}
                  </div>
                )}

                {/* Orders Timeline */}
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                    Order Timeline ({sessionOrders.length} {sessionOrders.length === 1 ? 'order' : 'orders'})
                  </h4>

                  {loadingDetail ? (
                    <div className="space-y-2">
                      <div className="h-16 bg-slate-100 rounded-xl animate-pulse" />
                      <div className="h-16 bg-slate-100 rounded-xl animate-pulse" />
                    </div>
                  ) : detailError ? (
                    <div className="p-3 bg-rose-50 text-rose-700 text-xs rounded-xl border border-rose-200">
                      {detailError}
                    </div>
                  ) : sessionOrders.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-4">No orders placed yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {sessionOrders.map((ord) => (
                        <div
                          key={ord.id || ord._id}
                          className="p-3.5 bg-white rounded-xl border border-slate-200/90 shadow-xs space-y-2"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-slate-900">
                              Order #{ord.orderNumber}
                            </span>
                            <Badge variant={ord.status} size="sm">
                              {ord.status.replace('_', ' ')}
                            </Badge>
                          </div>
                          <div className="text-xs text-slate-700 space-y-1.5">
                            {ord.items.map((it, idx) => (
                              <div key={idx} className="space-y-0.5">
                                <div className="flex justify-between gap-2">
                                  <span>
                                    <strong className="mr-1">{it.quantity}×</strong> {it.name}
                                  </span>
                                  <span className="text-slate-700 font-semibold tabular-nums shrink-0">
                                    ₹{formatMoney(calcItemLineTotal(it))}
                                  </span>
                                </div>
                                {(it.selectedSize?.name ||
                                  (it.extras || []).length > 0 ||
                                  (it.selectedDeals || []).length > 0) && (
                                  <div className="pl-4 text-[11px] text-slate-500 space-y-0.5">
                                    {it.selectedSize?.name && (
                                      <div className="flex justify-between gap-2">
                                        <span>Size: {it.selectedSize.name}</span>
                                        {Number(it.selectedSize.price) > 0 && (
                                          <span className="tabular-nums">
                                            +₹{formatMoney(Number(it.selectedSize.price) * it.quantity)}
                                          </span>
                                        )}
                                      </div>
                                    )}
                                    {(it.extras || []).map((ex, eIdx) => (
                                      <div key={eIdx} className="flex justify-between gap-2">
                                        <span>+ {ex.name}</span>
                                        {Number(ex.price) > 0 && (
                                          <span className="tabular-nums">
                                            +₹{formatMoney(Number(ex.price) * it.quantity)}
                                          </span>
                                        )}
                                      </div>
                                    ))}
                                    {(it.selectedDeals || []).map((dl, dIdx) => (
                                      <div key={dIdx} className="flex justify-between gap-2">
                                        <span>Combo: {dl.title}</span>
                                        {Number(dl.price) > 0 && (
                                          <span className="tabular-nums">
                                            +₹{formatMoney(Number(dl.price) * it.quantity)}
                                          </span>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Bill Summary Card */}
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-2 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal</span>
                    <span className="font-medium tabular-nums">
                      ₹{formatMoney(sessionDetail?.subtotal ?? selectedTable.session.subtotal)}
                    </span>
                  </div>
                  {Number(sessionDetail?.tax ?? selectedTable.session.tax) > 0 && (
                    <div className="flex justify-between text-slate-600">
                      <span>GST / Taxes</span>
                      <span className="font-medium tabular-nums">
                        ₹{formatMoney(sessionDetail?.tax ?? selectedTable.session.tax)}
                      </span>
                    </div>
                  )}
                  {Number(sessionDetail?.serviceCharge ?? selectedTable.session.serviceCharge) > 0 && (
                    <div className="flex justify-between text-slate-600">
                      <span>Service Charge</span>
                      <span className="font-medium tabular-nums">
                        ₹{formatMoney(sessionDetail?.serviceCharge ?? selectedTable.session.serviceCharge)}
                      </span>
                    </div>
                  )}
                  {Number(sessionDetail?.discountAmount) > 0 && (
                    <div className="flex justify-between text-emerald-700 font-semibold">
                      <span>
                        Discount{sessionDetail?.couponCode ? ` (${sessionDetail.couponCode})` : ''}
                      </span>
                      <span className="tabular-nums">
                        -₹{formatMoney(sessionDetail.discountAmount)}
                      </span>
                    </div>
                  )}
                  <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-bold text-slate-900">
                    <span>Grand Total</span>
                    <span className="text-base text-orange-600 tabular-nums">
                      ₹{formatMoney(sessionDetail?.total ?? selectedTable.session.total)}
                    </span>
                  </div>
                  {Number(sessionDetail?.tipAmount) > 0 && (
                    <div className="flex justify-between text-[11px] text-emerald-700 pt-1">
                      <span>Customer Tip (requested)</span>
                      <span className="font-semibold tabular-nums">
                        ₹{formatMoney(sessionDetail.tipAmount)}
                      </span>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </Drawer>

      {/* ── Payment Modal with Animated Check-Draw ── */}
      <Modal
        isOpen={showPayModal}
        onClose={() => {
          if (!paySubmitting) {
            setShowPayModal(false)
            setPendingOrdersConflict(null)
            setPaymentSuccess(false)
          }
        }}
        title={paymentSuccess ? 'Payment Successful' : `Settle Bill • Table ${selectedTable?.number}`}
        size="md"
        showClose={!paySubmitting && !paymentSuccess}
      >
        {paymentSuccess ? (
          <div className="py-8 text-center space-y-4">
            {/* Animated SVG Check-Draw */}
            <div className="w-16 h-16 mx-auto rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center border-2 border-emerald-500">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={3}
                  d="M5 13l4 4L19 7"
                  style={{ strokeDasharray: 48, strokeDashoffset: 0 }}
                  className="animate-check-draw"
                />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-slate-900">Bill Settled Successfully!</h3>
            <p className="text-xs text-slate-500">
              Paid by Table {selectedTable?.number} via {payMethod.toUpperCase()}. Table is now free.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Total to Collect Callout */}
            <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 text-center">
              <span className="text-xs font-bold text-orange-700 uppercase tracking-wider block">
                Total Amount Due
              </span>
              <span className="text-3xl font-black text-orange-950 tabular-nums block mt-1">
                ₹{formatMoney(sessionDetail?.total ?? selectedTable?.session?.total)}
              </span>
            </div>

            {/* ORDERS_PENDING Warning Panel if unserved orders remain */}
            {pendingOrdersConflict && (
              <div className="p-4 bg-amber-50 border border-amber-300 rounded-2xl space-y-3">
                <div className="flex items-center gap-2 text-amber-900 font-bold text-xs">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Unserved Orders in Kitchen ({pendingOrdersConflict.length})</span>
                </div>
                <p className="text-xs text-amber-800">
                  This table still has active orders in the kitchen. You can either mark them served on the orders counter, or click &quot;Close Anyway&quot; below to settle the table.
                </p>
                <div className="bg-white/80 rounded-xl p-2.5 space-y-1 text-xs">
                  {pendingOrdersConflict.map((uo) => (
                    <div key={uo.orderNumber} className="flex justify-between font-medium text-slate-800">
                      <span>Order #{uo.orderNumber}</span>
                      <span className="uppercase text-[10px] font-bold text-amber-700">{uo.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Payment Method: Show requested method if customer sent a payment request; otherwise allow choosing */}
            {sessionDetail?.requestedPayment?.method && !overrideMethod ? (() => {
              const req = sessionDetail.requestedPayment
              const meta = METHOD_META[req.method] || METHOD_META.upi
              const MethodIcon = meta.icon
              return (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                      Customer Requested Method
                    </span>
                    <button
                      type="button"
                      onClick={() => setOverrideMethod(true)}
                      className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 underline cursor-pointer"
                    >
                      Change method
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-white border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                      <MethodIcon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-base font-black text-slate-900 leading-tight">
                        {meta.label}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5 truncate">
                        {req.payerName ? `By ${req.payerName}` : 'Selected by guest from table QR'}
                        {req.payerName ? ` • ${req.payerName}` : ''}
                        {req.tipAmount > 0 ? ` • Tip ₹${formatMoney(req.tipAmount)}` : ''}
                      </p>
                    </div>
                  </div>
                </div>
              )
            })() : (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                    Select Payment Method
                  </label>
                  {sessionDetail?.requestedPayment?.method && (
                    <button
                      type="button"
                      onClick={() => {
                        setPayMethod(sessionDetail.requestedPayment.method)
                        setOverrideMethod(false)
                      }}
                      className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 underline cursor-pointer"
                    >
                      Use requested ({METHOD_META[sessionDetail.requestedPayment.method]?.label})
                    </button>
                  )}
                </div>
                <SegmentedControl
                  options={[
                    { label: 'Cash', value: 'cash', icon: Banknote },
                    { label: 'UPI QR', value: 'upi', icon: QrCode },
                    { label: 'Card', value: 'card', icon: CreditCard },
                    { label: 'Bank', value: 'bank_transfer', icon: Landmark },
                  ]}
                  value={payMethod}
                  onChange={setPayMethod}
                  size="md"
                  className="w-full justify-between"
                />
              </div>
            )}

            {/* Actions */}
            <div className="space-y-2 pt-2">
              {pendingOrdersConflict ? (
                <Button
                  variant="danger"
                  size="lg"
                  loading={paySubmitting}
                  onClick={() => handlePay(true)}
                  className="w-full"
                >
                  Close Anyway (Force Settle)
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="lg"
                  loading={paySubmitting}
                  onClick={() => handlePay(false)}
                  className="w-full bg-emerald-600 hover:bg-emerald-700"
                >
                  Complete Payment (₹{formatMoney(sessionDetail?.total ?? selectedTable?.session?.total)})
                </Button>
              )}

              <Button
                variant="ghost"
                size="md"
                onClick={() => {
                  setShowPayModal(false)
                  setPendingOrdersConflict(null)
                }}
                disabled={paySubmitting}
                className="w-full"
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* ── Printable Cafe Receipt (Rendered via Portal so ONLY this prints cleanly on 1 page) ── */}
      {selectedTable &&
        createPortal(
          <div className="receipt-print-portal hidden print:block bg-white text-black font-mono text-[11px] leading-snug">
            <div className="mx-auto w-[300px] max-w-full px-3 py-4">
              {/* Cafe Header */}
              <div className="text-center pb-2.5 border-b border-dashed border-black">
                <h1 className="text-[16px] font-black uppercase tracking-wide leading-tight">
                  {cafeInfo?.name || authRestaurant?.name || 'Cafe'}
                </h1>
                {cafeInfo?.address && (
                  <p className="text-[10px] mt-0.5 leading-tight">{cafeInfo.address}</p>
                )}
                {cafeInfo?.phone && (
                  <p className="text-[10px] mt-0.5">Ph: {cafeInfo.phone}</p>
                )}
                {cafeInfo?.settings?.gstin && (
                  <p className="text-[10px] mt-0.5">GSTIN: {cafeInfo.settings.gstin}</p>
                )}
              </div>

              {/* Bill Meta */}
              <div className="py-2 border-b border-dashed border-black text-[10px] space-y-0.5">
                <div className="flex justify-between">
                  <span><strong>Table:</strong> {selectedTable?.number}</span>
                  <span>
                    {new Date().toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>
                    <strong>Time:</strong>{' '}
                    {new Date().toLocaleTimeString('en-IN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                  {sessionOrders.length > 0 && (
                    <span>
                      <strong>Orders:</strong> {sessionOrders.length}
                    </span>
                  )}
                </div>
                {(sessionDetail?.customerName || sessionDetail?.customerPhone) && (
                  <div className="flex justify-between">
                    <span className="truncate pr-2">
                      <strong>Guest:</strong> {sessionDetail.customerName || 'Guest'}
                    </span>
                    {sessionDetail.customerPhone && (
                      <span className="shrink-0">{sessionDetail.customerPhone}</span>
                    )}
                  </div>
                )}
              </div>

              {/* Items Table */}
              <table className="w-full my-2 border-b border-dashed border-black text-[10px]">
                <thead>
                  <tr className="border-b border-black text-left">
                    <th className="py-1 font-bold">ITEM</th>
                    <th className="py-1 font-bold text-center w-8">QTY</th>
                    <th className="py-1 font-bold text-right w-12">RATE</th>
                    <th className="py-1 font-bold text-right w-14">AMT</th>
                  </tr>
                </thead>
                <tbody>
                  {sessionOrders.flatMap((o) => o.items).map((it, i) => {
                    const unitRate = calcItemUnitPrice(it)
                    const lineAmt = calcItemLineTotal(it)
                    return (
                      <tr key={i} className="align-top">
                        <td className="py-1 pr-1 break-words">
                          {it.name}
                          {it.selectedSize?.name ? ` (${it.selectedSize.name})` : ''}
                        </td>
                        <td className="py-1 text-center">{it.quantity}</td>
                        <td className="py-1 text-right">{formatMoney(unitRate)}</td>
                        <td className="py-1 text-right font-semibold">{formatMoney(lineAmt)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>

              {/* Totals */}
              <div className="pb-2 border-b border-dashed border-black space-y-1 text-[10.5px]">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>₹{formatMoney(sessionDetail?.subtotal ?? selectedTable?.session?.subtotal)}</span>
                </div>
                {Number(sessionDetail?.tax ?? selectedTable?.session?.tax) > 0 && (
                  <div className="flex justify-between">
                    <span>GST / Tax</span>
                    <span>₹{formatMoney(sessionDetail?.tax ?? selectedTable?.session?.tax)}</span>
                  </div>
                )}
                {Number(sessionDetail?.serviceCharge ?? selectedTable?.session?.serviceCharge) > 0 && (
                  <div className="flex justify-between">
                    <span>Service Charge</span>
                    <span>₹{formatMoney(sessionDetail?.serviceCharge ?? selectedTable?.session?.serviceCharge)}</span>
                  </div>
                )}
                {Number(sessionDetail?.discountAmount) > 0 && (
                  <div className="flex justify-between">
                    <span>Discount</span>
                    <span>-₹{formatMoney(sessionDetail.discountAmount)}</span>
                  </div>
                )}
                {Number(sessionDetail?.tipAmount) > 0 && (
                  <div className="flex justify-between">
                    <span>Tip</span>
                    <span>₹{formatMoney(sessionDetail.tipAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between font-black text-[13px] pt-1.5 mt-1 border-t border-black">
                  <span>GRAND TOTAL</span>
                  <span>₹{formatMoney(sessionDetail?.total ?? selectedTable?.session?.total)}</span>
                </div>
              </div>

              {/* Footer */}
              <div className="text-center pt-3 text-[10px] space-y-0.5">
                <p className="font-bold">Thank you for visiting!</p>
                <p>Please visit again.</p>
                <p className="text-[9px] pt-1 opacity-70">Powered by TableTap</p>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  )
}
