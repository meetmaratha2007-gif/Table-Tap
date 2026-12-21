import React, { useState, useEffect, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { X, Search, ArrowRight, Image as ImageIcon } from 'lucide-react'
import { FoodMark } from '../ui/StatusPill'
import { resolveImageUrl } from '../../utils/imageUrl'
import CafeBannerCarousel from '../shared/CafeBannerCarousel'

export default function GuestMenuPreviewDrawer({
  isOpen = false,
  onClose,
  restaurant,
  categories = [],
  items = [],
  tables = [],
}) {
  const [selectedTableNum, setSelectedTableNum] = useState('1')
  const [searchQuery, setSearchQuery] = useState('')
  const [activeCategoryId, setActiveCategoryId] = useState('all')
  const [previewCart, setPreviewCart] = useState({})

  useEffect(() => {
    if (tables.length > 0 && !tables.some((t) => String(t.number) === String(selectedTableNum))) {
      setSelectedTableNum(String(tables[0].number))
    }
  }, [tables, selectedTableNum])

  useEffect(() => {
    if (!isOpen) return
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [isOpen, onClose])

  const filteredItems = useMemo(() => {
    let list = items.filter((it) => it.isAvailable !== false)
    if (activeCategoryId !== 'all') {
      list = list.filter((it) => {
        const cid = it.categoryId?._id || it.categoryId
        return String(cid) === String(activeCategoryId)
      })
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase()
      list = list.filter((it) => String(it.name || '').toLowerCase().includes(q))
    }
    return list
  }, [items, activeCategoryId, searchQuery])

  const { totalCount, totalAmount } = useMemo(() => {
    let count = 0
    let amount = 0
    for (const it of items) {
      const qty = previewCart[it._id] || 0
      if (qty > 0) {
        count += qty
        amount += (Number(it.price) || 0) * qty
      }
    }
    return { totalCount: count, totalAmount: amount }
  }, [items, previewCart])

  if (!isOpen) return null

  const updatePreviewQty = (id, nextQty) => {
    setPreviewCart((prev) => {
      const copy = { ...prev }
      if (nextQty <= 0) delete copy[id]
      else copy[id] = nextQty
      return copy
    })
  }

  const selectedTableObj = tables.find((t) => String(t.number) === String(selectedTableNum))
  const liveTableUrl = `/r/${restaurant?.slug || 'demo-cafe'}/t/${selectedTableNum}${
    selectedTableObj?.qrToken ? `?k=${encodeURIComponent(selectedTableObj.qrToken)}` : ''
  }`

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Guest Menu Preview"
      className="fixed inset-0 z-[100] h-[100dvh] bg-slate-900/45 backdrop-blur-xs flex justify-end animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.()
      }}
    >
      <div className="w-full max-w-[400px] bg-white h-full max-h-[100dvh] min-h-0 shadow-2xl flex flex-col border-l border-slate-200 animate-slide-left">
        {/* Top Drawer Header */}
        <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between shrink-0">
          <h3 className="text-base font-bold text-slate-900">Guest Menu Preview</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            aria-label="Close preview"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Phone Preview Body */}
        <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3.5">
          {/* Cafe Hero Banner */}
          <CafeBannerCarousel restaurant={restaurant} heightClass="h-28" titleAs="h4" />

          {/* Viewing as Table Selector */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-500">Viewing as</label>
            <select
              value={selectedTableNum}
              onChange={(e) => setSelectedTableNum(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-800 focus:border-orange-500 focus:outline-none"
            >
              {tables.length > 0 ? (
                tables.map((t) => (
                  <option key={t._id || t.number} value={t.number}>
                    Table {String(t.number).padStart(2, '0')} · {t.section || 'Main Dining Hall'}
                  </option>
                ))
              ) : (
                <option value="1">Table 01 · Main Dining Hall</option>
              )}
            </select>
          </div>

          {/* Search Input */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search dishes..."
              className="w-full h-10 pl-8 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-orange-500 focus:outline-none"
            />
          </div>

          {/* Pill Category Filter */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => setActiveCategoryId('all')}
              className={`h-8 px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
                activeCategoryId === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              All
            </button>
            {categories.map((cat) => {
              const active = String(activeCategoryId) === String(cat._id)
              return (
                <button
                  key={cat._id}
                  type="button"
                  onClick={() => setActiveCategoryId(cat._id)}
                  className={`h-8 px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {cat.name}
                </button>
              )
            })}
          </div>

          {/* Dish Rows */}
          <div className="divide-y divide-slate-100">
            {filteredItems.map((dish) => {
              const imgPath = dish.image?.thumbUrl || dish.image?.url || dish.imageUrl
              const imgSrc = imgPath ? resolveImageUrl(imgPath) : null
              const qty = previewCart[dish._id] || 0

              return (
                <div key={dish._id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 border border-slate-200/70 shrink-0">
                      {imgSrc ? (
                        <img
                          src={imgSrc}
                          alt={dish.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-300">
                          <ImageIcon className="w-4 h-4" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{dish.name}</p>
                      <div className="flex items-center gap-1.5 mt-1">
                        <FoodMark isVeg={dish.isVeg} size="sm" />
                        <span className="text-xs font-semibold text-slate-700 tabular-nums">
                          ₹{dish.price}
                        </span>
                      </div>
                    </div>
                  </div>

                  {qty > 0 ? (
                    <div className="h-8 px-1.5 rounded-xl bg-orange-50 border border-orange-200 text-orange-700 flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => updatePreviewQty(dish._id, qty - 1)}
                        className="w-5 h-5 flex items-center justify-center font-bold text-xs cursor-pointer"
                      >
                        −
                      </button>
                      <span className="text-xs font-extrabold tabular-nums">{qty}</span>
                      <button
                        type="button"
                        onClick={() => updatePreviewQty(dish._id, qty + 1)}
                        className="w-5 h-5 flex items-center justify-center font-bold text-xs cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => updatePreviewQty(dish._id, 1)}
                      className="h-8 px-3 rounded-xl bg-orange-50 hover:bg-orange-100 border border-orange-200/80 text-orange-600 text-xs font-bold shrink-0 cursor-pointer transition"
                    >
                      + Add
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* Sticky Preview Footer */}
        <div className="px-4 py-3 border-t border-slate-100 bg-white flex items-center justify-between gap-3 shrink-0">
          <div>
            <p className="text-[11px] font-medium text-slate-500 tabular-nums">
              {totalCount} {totalCount === 1 ? 'item' : 'items'}
            </p>
            <p className="text-base font-black text-slate-900 tabular-nums">₹{totalAmount}</p>
          </div>

          <a
            href={liveTableUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="h-10 px-4 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition"
          >
            <span>Open Live Table</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>,
    document.body
  )
}
