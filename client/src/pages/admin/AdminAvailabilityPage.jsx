import React, { useState, useEffect, useMemo, useCallback } from 'react'
import {
  Search,
  X,
  Check,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Flame,
  Info,
} from 'lucide-react'
import api from '../../services/api'
import { useSocket } from '../../context/SocketContext'
import { resolveImageUrl } from '../../utils/imageUrl'
import FoodPlaceholder from '../../components/customer/FoodPlaceholder'
import GlassCategoryBar from '../../components/shared/GlassCategoryBar'

export default function AdminAvailabilityPage() {
  const { subscribe, reconnectTrigger } = useSocket()

  const [items, setItems] = useState(
    () => api.getCached('/api/menu-items')?.data?.data || []
  )
  const [categories, setCategories] = useState(
    () => api.getCached('/api/categories')?.data?.data || []
  )
  const [loading, setLoading] = useState(
    () => !api.getCached('/api/menu-items') || !api.getCached('/api/categories')
  )
  const [error, setError] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [togglingId, setTogglingId] = useState(null)
  const [toast, setToast] = useState(null)

  const triggerToast = (msg, type = 'info') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3500)
  }

  // Fetch all menu items and categories
  const fetchData = useCallback(async ({ silent = false } = {}) => {
    const hasCached = Boolean(api.getCached('/api/menu-items') && api.getCached('/api/categories'))
    try {
      if (!silent && !hasCached) {
        setLoading(true)
      }
      setError(null)
      const [itemsRes, catRes] = await Promise.all([
        api.get('/api/menu-items'),
        api.get('/api/categories'),
      ])
      setItems(itemsRes.data?.data || [])
      setCategories(catRes.data?.data || [])
      setLoading(false)
    } catch (err) {
      console.error('Failed to load menu items:', err)
      if (!hasCached && !silent) {
        setError('Unable to load menu. Please retry.')
      }
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const hasCached = Boolean(api.getCached('/api/menu-items') && api.getCached('/api/categories'))
    fetchData({ silent: hasCached })
  }, [fetchData, reconnectTrigger])

  // Socket: listen for real-time "menu:availability" events
  useEffect(() => {
    const unsub = subscribe('menu:availability', (payload) => {
      setItems((prev) =>
        prev.map((item) =>
          item._id === payload.itemId
            ? { ...item, isAvailable: payload.isAvailable }
            : item
        )
      )
    })
    return () => unsub()
  }, [subscribe])

  // Toggle dish availability
  const handleToggle = async (item) => {
    const nextState = !item.isAvailable
    const prevItems = [...items]
    setTogglingId(item._id)

    // Optimistic update
    setItems((curr) =>
      curr.map((it) => (it._id === item._id ? { ...it, isAvailable: nextState } : it))
    )

    try {
      await api.patch(`/api/menu-items/${item._id}/availability`, {
        isAvailable: nextState,
      })
      triggerToast(
        `${item.name} is now ${nextState ? 'IN STOCK' : 'OUT OF STOCK (86’d)'}`,
        nextState ? 'success' : 'info'
      )
    } catch (err) {
      setItems(prevItems)
      triggerToast(err.message || 'Failed to update availability', 'error')
    } finally {
      setTogglingId(null)
    }
  }

  // Filtered items
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchCat =
        selectedCategory === 'all' ||
        item.categoryId === selectedCategory ||
        item.categoryId?._id === selectedCategory
      const matchQuery =
        !searchQuery ||
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.nameHi && item.nameHi.includes(searchQuery))
      return matchCat && matchQuery
    })
  }, [items, selectedCategory, searchQuery])

  // Stats
  const totalCount = items.length
  const inStockCount = useMemo(() => items.filter((i) => i.isAvailable !== false).length, [items])
  const outOfStockCount = totalCount - inStockCount

  // Map categoryId to name
  const categoryMap = useMemo(() => {
    const map = new Map()
    categories.forEach((cat) => map.set(cat._id, cat.name))
    return map
  }, [categories])

  return (
    <div className="flex-1 flex flex-col p-4 md:p-6 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto w-full space-y-5">
        {/* ── Single-Line Header: Title + Inline Stock Stats + Search + Refresh ── */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Dish Availability
            </h1>
            <div className="flex items-center gap-3 text-xs font-medium text-slate-500">
              <span>
                Total: <strong className="text-slate-800 font-semibold tabular-nums">{totalCount}</strong>
              </span>
              <span className="text-slate-300">•</span>
              <span className="inline-flex items-center gap-1.5 text-emerald-700">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                In Stock: <strong className="font-semibold tabular-nums">{inStockCount}</strong>
              </span>
              <span className="text-slate-300">•</span>
              <span
                className={`inline-flex items-center gap-1.5 ${
                  outOfStockCount > 0 ? 'text-rose-600 font-semibold' : 'text-slate-500'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    outOfStockCount > 0 ? 'bg-rose-500' : 'bg-slate-300'
                  }`}
                />
                Sold Out: <strong className="font-semibold tabular-nums">{outOfStockCount}</strong>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 w-full lg:w-auto">
            <div className="relative flex-1 sm:w-72 lg:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search dishes..."
                className="w-full h-9 pl-9 pr-8 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none transition-colors shadow-2xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded-md transition-colors cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => fetchData()}
              disabled={loading}
              className="h-9 px-3.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 shadow-2xs shrink-0 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* ── Toast Notification ── */}
        {toast && (
          <div
            className={`p-3.5 rounded-2xl text-xs font-bold border shadow-md flex items-center justify-between transition-all animate-in fade-in duration-200 ${
              toast.type === 'error'
                ? 'bg-rose-50 border-rose-300 text-rose-900'
                : toast.type === 'success'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : 'bg-slate-900 text-white border-slate-800'
            }`}
          >
            <div className="flex items-center gap-2">
              {toast.type === 'error' ? (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              ) : toast.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <Info className="w-4 h-4 text-sky-400 shrink-0" />
              )}
              <span>{toast.msg}</span>
            </div>
            <button
              onClick={() => setToast(null)}
              className="p-1 rounded-lg hover:bg-black/10 transition-colors ml-3 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* ── Error state ── */}
        {error && (
          <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-2xl flex items-center justify-between">
            <span className="font-semibold">{error}</span>
            <button onClick={() => fetchData()} className="underline font-bold hover:text-rose-900">
              Retry
            </button>
          </div>
        )}

        {/* ── Frosted Liquid Glass Category Bar ── */}
        <GlassCategoryBar
          selectedId={selectedCategory}
          onSelect={setSelectedCategory}
          allLabel="All Dishes"
          totalCount={items.length}
          categories={categories.map((cat) => ({
            id: cat._id,
            name: cat.name,
            count: items.filter(
              (i) => i.categoryId === cat._id || i.categoryId?._id === cat._id
            ).length,
          }))}
        />

        {/* ── Dish Responsive Grid ── */}
        {loading && items.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-28 bg-white border border-slate-200 rounded-2xl p-4 animate-pulse flex gap-3">
                <div className="w-16 h-16 bg-slate-200 rounded-xl shrink-0" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-4 bg-slate-200 rounded w-3/4" />
                  <div className="h-3 bg-slate-200 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/90 shadow-xs space-y-2">
            <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto text-slate-500">
              <Search className="w-5 h-5" />
            </div>
            <p className="text-sm font-bold text-slate-700">No dishes match your filter</p>
            <p className="text-xs text-slate-400">Try searching with another keyword or pick another category.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredItems.map((item) => {
              const isAvail = item.isAvailable !== false
              const isBusy = togglingId === item._id
              const rawImg = item.image?.thumbUrl || item.image?.cardUrl || item.imageUrl
              const imgSrc = rawImg ? resolveImageUrl(rawImg) : null
              const catName = categoryMap.get(item.categoryId?._id || item.categoryId) || ''

              return (
                <div
                  key={item._id}
                  className={`rounded-2xl border transition-all p-3.5 flex flex-col justify-between gap-3 ${
                    isAvail
                      ? 'bg-white border-slate-200/90 shadow-xs hover:border-slate-300 hover:shadow-sm'
                      : 'bg-white border-rose-200/90 shadow-xs opacity-90'
                  }`}
                >
                  {/* Top: Thumbnail + Info */}
                  <div className="flex items-start gap-3 min-w-0">
                    {/* Thumbnail with FoodPlaceholder fallback */}
                    <div
                      className={`w-14 h-14 rounded-xl overflow-hidden shrink-0 border border-slate-200/80 bg-slate-100 relative transition ${
                        isAvail ? '' : 'grayscale opacity-70'
                      }`}
                    >
                      {imgSrc ? (
                        <img
                          src={imgSrc}
                          alt={item.name}
                          className="w-full h-full object-cover"
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none'
                          }}
                        />
                      ) : (
                        <FoodPlaceholder isVeg={item.isVeg} className="w-full h-full" />
                      )}
                    </div>

                    {/* Dish Metadata */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                        {/* Veg / Non-Veg Indicator */}
                        <span
                          className={`w-3.5 h-3.5 rounded-xs border-2 flex items-center justify-center shrink-0 ${
                            item.isVeg
                              ? 'border-emerald-600 text-emerald-600'
                              : 'border-rose-600 text-rose-600'
                          }`}
                          title={item.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              item.isVeg ? 'bg-emerald-600' : 'bg-rose-600'
                            }`}
                          />
                        </span>

                        {catName && (
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider truncate max-w-[120px]">
                            {catName}
                          </span>
                        )}

                        {item.hasSpiceLevel && (
                          <span className="inline-flex items-center text-[10px] text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded font-bold border border-amber-200">
                            <Flame className="w-2.5 h-2.5 text-amber-600 mr-0.5" />
                            Spice
                          </span>
                        )}
                      </div>

                      {/* Name & Hindi Name */}
                      <h3
                        className={`font-black text-sm tracking-tight leading-snug line-clamp-1 ${
                          isAvail ? 'text-slate-900' : 'text-slate-600 line-through'
                        }`}
                        title={item.name}
                      >
                        {item.name}
                      </h3>

                      {item.nameHi && (
                        <p className="text-[11px] text-slate-400 font-medium truncate mt-0.5">
                          {item.nameHi}
                        </p>
                      )}

                      {/* Correct Price: in Rupees directly */}
                      <p className="text-xs font-black text-slate-800 mt-1">
                        ₹{item.price}
                      </p>
                    </div>
                  </div>

                  {/* Bottom: Status Pill + Modern Toggle Switch */}
                  <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                    {/* Status Pill */}
                    {isAvail ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        <span>In Stock</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-black bg-rose-50 text-rose-700 border border-rose-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                        <span>86'd / Sold Out</span>
                      </span>
                    )}

                    {/* Toggle Switch */}
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-slate-400 hidden sm:inline select-none">
                        {isAvail ? 'Turn Off' : 'Turn On'}
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={isAvail}
                        aria-label={`Toggle availability for ${item.name}`}
                        disabled={isBusy}
                        onClick={() => handleToggle(item)}
                        className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-1 disabled:opacity-50 min-h-[36px] min-w-[48px] items-center px-0.5 ${
                          isAvail ? 'bg-emerald-600' : 'bg-slate-300'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none inline-flex items-center justify-center h-6 w-6 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                            isAvail ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        >
                          {isBusy ? (
                            <span className="w-3 h-3 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
                          ) : isAvail ? (
                            <Check className="w-3 h-3 text-emerald-600 stroke-[3]" />
                          ) : (
                            <X className="w-3 h-3 text-slate-400 stroke-[2.5]" />
                          )}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
