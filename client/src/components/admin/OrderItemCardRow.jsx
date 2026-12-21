import React, { useState } from 'react'
import { FoodMark } from '../ui/StatusPill'
import FoodPlaceholder from '../customer/FoodPlaceholder'
import { resolveImageUrl } from '../../utils/imageUrl'

/**
 * Build fast id + name lookup maps for matching ordered items to live MenuItem photos & veg flags.
 */
export function buildMenuLookup(menuItems = []) {
  const byId = {}
  const byName = {}
  for (const m of menuItems) {
    if (!m) continue
    if (m._id) byId[String(m._id)] = m
    if (m.name) byName[String(m.name).trim().toLowerCase()] = m
  }
  return { byId, byName }
}

/**
 * Calculate line total (base price + size + extras + deals) * quantity for an order item.
 */
export function calcOrderItemLineTotal(item) {
  const unit =
    (Number(item?.price) || 0) +
    (Number(item?.selectedSize?.price) || 0) +
    (item?.extras || []).reduce((s, ex) => s + (Number(ex.price) || 0), 0) +
    (item?.selectedDeals || []).reduce((s, dl) => s + (Number(dl.price) || 0), 0)
  return unit * (Number(item?.quantity) || 1)
}

export function calcOrderTotal(order) {
  return (order?.items || []).reduce((sum, it) => sum + calcOrderItemLineTotal(it), 0)
}

function formatAllergyLabel(raw) {
  const text = String(raw || '').trim()
  if (!text) return ''
  // Normalize duplicate prefixes like "Avoid: Nuts" -> "Avoid Nuts"
  return text.replace(/^allergy:\s*/i, '').replace(/^avoid:\s*/i, 'Avoid ')
}

function capitalizeWord(str) {
  const s = String(str || '').trim()
  if (!s) return ''
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export default function OrderItemCardRow({
  item,
  menuLookup,
  showPrice = false,
  className = '',
}) {
  const [imgError, setImgError] = useState(false)

  const itemIdKey = item?.menuItemId?._id || item?.menuItemId
  const itemNameKey = String(item?.name || '').trim().toLowerCase()
  const menuDoc =
    (itemIdKey && menuLookup?.byId?.[String(itemIdKey)]) ||
    (itemNameKey && menuLookup?.byName?.[itemNameKey]) ||
    null

  const rawImg =
    item?.image?.thumbUrl ||
    item?.image?.url ||
    item?.imageUrl ||
    menuDoc?.image?.thumbUrl ||
    menuDoc?.image?.url ||
    menuDoc?.imageUrl ||
    null
  const imgSrc = !imgError && rawImg ? resolveImageUrl(rawImg) : null

  const isVeg =
    typeof item?.isVeg === 'boolean'
      ? item.isVeg
      : typeof menuDoc?.isVeg === 'boolean'
      ? menuDoc.isVeg
      : null

  // Build clean one-detail-per-row specification lines (zero boxes, zero run-on text!)
  const detailRows = []
  if (item?.selectedSize?.name) {
    detailRows.push({
      label: 'Size',
      value: item.selectedSize.name,
      tone: 'default',
    })
  }
  if (item?.spiceLevel) {
    detailRows.push({
      label: 'Spice',
      value: capitalizeWord(item.spiceLevel),
      tone: 'default',
    })
  }
  if (item?.extras?.length > 0) {
    detailRows.push({
      label: 'Add-ons',
      value: item.extras.map((ex) => ex.name).filter(Boolean).join(', '),
      tone: 'default',
    })
  }
  if (item?.selectedDeals?.length > 0) {
    detailRows.push({
      label: 'Combo',
      value: item.selectedDeals.map((dl) => dl.title).filter(Boolean).join(', '),
      tone: 'combo',
    })
  }

  const allergyText = formatAllergyLabel(item?.allergyNote)
  if (allergyText) {
    detailRows.push({
      label: 'Allergy',
      value: allergyText,
      tone: 'danger',
    })
  }
  if (item?.notes) {
    detailRows.push({
      label: 'Note',
      value: item.notes,
      tone: 'warn',
    })
  }

  const lineTotal = showPrice ? calcOrderItemLineTotal(item) : 0

  const labelToneClass = {
    default: 'text-slate-400',
    combo: 'text-emerald-600/90',
    danger: 'text-rose-600',
    warn: 'text-amber-600',
  }
  const valueToneClass = {
    default: 'text-slate-700 font-medium',
    combo: 'text-emerald-700 font-semibold',
    danger: 'text-rose-600 font-semibold',
    warn: 'text-amber-800 font-semibold',
  }

  return (
    <div className={`py-2.5 first:pt-0 last:pb-0 space-y-2 ${className}`}>
      {/* Row 1: Thumbnail + Dish Name + Quantity */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg overflow-hidden border border-slate-200/80 bg-slate-100 shrink-0">
          {imgSrc ? (
            <img
              src={imgSrc}
              alt={item?.name || 'Dish'}
              loading="lazy"
              decoding="async"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <FoodPlaceholder compact isVeg={isVeg ?? true} dishName={item?.name} />
          )}
        </div>

        <div className="flex-1 min-w-0 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            {isVeg !== null && <FoodMark isVeg={isVeg} size="sm" />}
            <h5 className="font-bold text-[14px] text-slate-900 leading-snug truncate">
              {item?.name}
            </h5>
          </div>

          <div className="flex items-baseline gap-2 shrink-0 tabular-nums">
            {showPrice && (
              <span className="text-xs font-medium text-slate-500">₹{lineTotal}</span>
            )}
            <span className="text-sm font-black text-slate-900">×{item?.quantity || 1}</span>
          </div>
        </div>
      </div>

      {/* Row 2: Clean aligned 1-detail-per-line customer demands (no boxes, no underlines) */}
      {detailRows.length > 0 && (
        <dl className="pl-[52px] space-y-1">
          {detailRows.map((row) => (
            <div
              key={row.label}
              className="grid grid-cols-[58px_1fr] gap-2 items-baseline text-[12px] leading-snug"
            >
              <dt
                className={`text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                  labelToneClass[row.tone] || labelToneClass.default
                }`}
              >
                {row.label}
              </dt>
              <dd
                className={`min-w-0 break-words ${
                  valueToneClass[row.tone] || valueToneClass.default
                }`}
              >
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}
