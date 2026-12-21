import React, { useState, useEffect } from 'react'
import {
  ShoppingBag,
  IndianRupee,
  TrendingUp,
  Grid3X3,
  Clock,
  AlertTriangle,
  RefreshCw,
  ArrowUpRight,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import api from '../../services/api'
import { StatCard } from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import Skeleton from '../../components/ui/Skeleton'
import EmptyState from '../../components/ui/EmptyState'
import ErrorState from '../../components/ui/ErrorState'
import SegmentedControl from '../../components/ui/SegmentedControl'

export default function AdminHomePage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [range, setRange] = useState('today')
  const [data, setData] = useState(() => api.getCached('/api/reports/summary?range=today')?.data || null)
  const [loading, setLoading] = useState(() => !api.getCached('/api/reports/summary?range=today'))
  const [error, setError] = useState(null)

  const fetchSummary = async (selectedRange = range, { silent = false } = {}) => {
    const url = `/api/reports/summary?range=${selectedRange}`
    const cached = api.getCached(url)?.data
    if (cached) {
      setData(cached)
      setLoading(false)
    } else if (!silent) {
      setLoading(true)
    }
    try {
      setError(null)
      const res = await api.get(url)
      setData(res.data)
      setLoading(false)
    } catch (err) {
      console.error('Failed to load reports summary:', err)
      if (!cached) {
        setError('Unable to load reports summary. Please check connection.')
      }
      setLoading(false)
    }
  }

  useEffect(() => {
    const url = `/api/reports/summary?range=${range}`
    fetchSummary(range, { silent: Boolean(api.getCached(url)) })
  }, [range])

  const handleRangeChange = (val) => {
    setRange(val)
  }

  // Calculate highest daily collection for SVG chart scale
  const maxDailyCollection = Math.max(
    ...(data?.dailySeries?.map((d) => d.collection) || [0]),
    100
  )

  const isTodayZero =
    !loading &&
    data &&
    data.ordersCount === 0 &&
    data.collection === 0 &&
    data.openTablesNow === 0

  return (
    <div className="space-y-6 pb-12">
      {/* Top Greeting & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Hello, {user?.name?.split(' ')[0] || 'Team'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Here is your live restaurant performance snapshot
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <SegmentedControl
            options={[
              { label: 'Today', value: 'today' },
              { label: 'Past 7 Days', value: '7d' },
            ]}
            value={range}
            onChange={handleRangeChange}
            size="sm"
          />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => fetchSummary(range)}
            icon={RefreshCw}
            aria-label="Refresh data"
          >
            Refresh
          </Button>
        </div>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => fetchSummary(range)} />
      ) : isTodayZero && range === 'today' ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-card">
          <EmptyState
            icon={ShoppingBag}
            title="No orders yet today"
            description="Share your table QR codes with your first guest to start receiving live orders!"
            actionLabel="View Table QR Codes"
            onAction={() => navigate('/admin/setup/qr-print')}
          />
        </div>
      ) : (
        <>
          {/* 4 Stat Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <StatCard
              label={range === 'today' ? "Today's Orders" : '7-Day Orders'}
              value={loading ? '...' : (data?.ordersCount ?? 0)}
              subtext="Non-cancelled guest tickets"
              icon={ShoppingBag}
              variant="brand"
              loading={loading}
            />
            <StatCard
              label={range === 'today' ? "Today's Collection" : '7-Day Collection'}
              value={
                loading
                  ? '...'
                  : `₹${(data?.collection ?? 0).toLocaleString('en-IN')}`
              }
              subtext="Sum of settled bills"
              icon={IndianRupee}
              variant="success"
              loading={loading}
            />
            <StatCard
              label="Avg Order Value"
              value={
                loading
                  ? '...'
                  : `₹${(data?.averageOrderValue ?? 0).toLocaleString('en-IN')}`
              }
              subtext="Revenue per order"
              icon={TrendingUp}
              variant="info"
              loading={loading}
            />
            <StatCard
              label="Open Tables Now"
              value={loading ? '...' : (data?.openTablesNow ?? 0)}
              subtext="Currently dining guests"
              icon={Grid3X3}
              variant="warning"
              loading={loading}
            />
          </div>

          {/* 2-Column: 7-Day Chart & Top 5 Dishes */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* 7-Day Collection Chart (SVG & Pure CSS) */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-card">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-base font-bold text-slate-900 tracking-tight">
                    7-Day Revenue Trend
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Daily collections settled via TableTap
                  </p>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                  Asia/Kolkata
                </span>
              </div>

              {loading ? (
                <div className="h-48 flex items-end gap-3 justify-between animate-pulse pt-6">
                  {[...Array(7)].map((_, i) => (
                    <div key={i} className="flex-1 bg-slate-100 rounded-t-lg h-32" />
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Plain SVG/CSS Bar Chart */}
                  <div className="h-44 sm:h-48 flex items-end gap-2 sm:gap-6 justify-between pt-6 px-1 sm:px-2 border-b border-slate-100">
                    {data?.dailySeries?.map((day) => {
                      const heightPercent =
                        maxDailyCollection > 0
                          ? Math.max(8, Math.round((day.collection / maxDailyCollection) * 100))
                          : 8
                      const dateObj = new Date(`${day.date}T00:00:00Z`)
                      const dayLabel = dateObj.toLocaleDateString('en-IN', {
                        weekday: 'short',
                        timeZone: 'UTC',
                      })

                      return (
                        <div
                          key={day.date}
                          className="flex-1 flex flex-col items-center gap-2 h-full justify-end group relative"
                        >
                          {/* Tooltip on hover */}
                          <div className="absolute -top-10 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 text-white text-[11px] rounded-md px-2 py-1 pointer-events-none whitespace-nowrap z-10 shadow">
                            ₹{day.collection.toLocaleString('en-IN')} ({day.orders} ord)
                          </div>

                          {/* Bar */}
                          <div
                            style={{ height: `${heightPercent}%` }}
                            className={`w-full max-w-[42px] rounded-t-lg transition-all duration-300 ${
                              day.collection > 0
                                ? 'bg-orange-500 hover:bg-orange-600'
                                : 'bg-slate-100'
                            }`}
                          />
                          <span className="text-[11px] font-semibold text-slate-500 truncate">
                            {dayLabel}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Top 5 Dishes */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-card">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900 tracking-tight">Top 5 Dishes</h3>
                  <p className="text-xs text-slate-500 mt-0.5">By order count</p>
                </div>
                <Link
                  to="/admin/menu"
                  className="text-xs font-semibold text-orange-600 hover:text-orange-700 flex items-center gap-1"
                >
                  Menu <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {loading ? (
                <div className="space-y-3 pt-2">
                  {[...Array(5)].map((_, i) => (
                    <Skeleton key={i} variant="text" className="h-6" />
                  ))}
                </div>
              ) : !data?.topDishes || data.topDishes.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">No dishes sold in this period.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {data.topDishes.map((dish, idx) => (
                    <li key={dish.name} className="py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-600 font-bold text-[11px] flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <span className="text-xs sm:text-sm font-semibold text-slate-800 truncate">
                          {dish.name}
                        </span>
                      </div>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200 shrink-0 tabular-nums">
                        {dish.quantity} sold
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Needs Attention Section */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-card">
            <h3 className="text-base font-bold text-slate-900 tracking-tight mb-4 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              <span>Needs Attention</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Waiting Orders > 10m */}
              <div className="p-3.5 sm:p-4 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-slate-900 leading-snug">Orders Waiting &gt; 10m</h4>
                    <p className="text-xs text-slate-500 mt-0.5 leading-snug">Kitchen delays requiring follow-up</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-lg font-black text-slate-900 tabular-nums">
                    {loading ? '...' : (data?.waitingOverTenMinutes ?? 0)}
                  </span>
                  <Link
                    to="/admin/orders"
                    className="min-h-[36px] inline-flex items-center text-xs font-semibold px-3 rounded-lg bg-white border border-slate-200 text-slate-700 hover:text-orange-600 transition"
                  >
                    View
                  </Link>
                </div>
              </div>

              {/* Unavailable dishes */}
              <div className="p-3.5 sm:p-4 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600 border border-amber-200 shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-slate-900 leading-snug">Unavailable Dishes (86&apos;d)</h4>
                    <p className="text-xs text-slate-500 mt-0.5 leading-snug">
                      {loading
                        ? '...'
                        : data?.unavailableDishes?.length
                        ? `${data.unavailableDishes.length} items turned off`
                        : 'All dishes currently available'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-lg font-black text-slate-900 tabular-nums">
                    {loading ? '...' : (data?.unavailableDishes?.length ?? 0)}
                  </span>
                  <Link
                    to="/admin/availability"
                    className="min-h-[36px] inline-flex items-center text-xs font-semibold px-3 rounded-lg bg-white border border-slate-200 text-slate-700 hover:text-orange-600 transition"
                  >
                    Manage
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
