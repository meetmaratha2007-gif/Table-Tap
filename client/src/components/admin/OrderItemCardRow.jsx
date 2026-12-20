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

  // Build one clean, plain summary line for Size · Spice · Add-ons · Deals
  const detailParts = []
  if (item?.selectedSize?.name) {
    detailParts.push(item.selectedSize.name)
  }
  if (item?.spiceLevel) {
    detailParts.push(`${capitalizeWord(item.spiceLevel)} spice`)
  }
  if (item?.extras?.length > 0) {
    detailParts.push(item.extras.map((ex) => `+ ${ex.name}`).join(', '))
  }
  if (item?.selectedDeals?.length > 0) {
    detailParts.push(item.selectedDeals.map((dl) => `Deal: ${dl.title}`).join(', '))
  }

  const allergyText = formatAllergyLabel(item?.allergyNote)
  const lineTotal = showPrice ? calcOrderItemLineTotal(item) : 0

  return (
    <div className={`flex items-start gap-3 py-2.5 first:pt-0 last:pb-0 ${className}`}>
      {/* Dish Photo / Logo Thumbnail */}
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

      {/* Simple Clean Text Hierarchy */}
      <div className="flex-1 min-w-0 space-y-0.5">
        <div className="flex items-baseline justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            {isVeg !== null && <FoodMark isVeg={isVeg} size="sm" />}
            <h5 className="font-semibold text-[13px] text-slate-900 leading-snug truncate">
              {item?.name}
            </h5>
          </div>

          <div className="flex items-baseline gap-2 shrink-0 text-xs tabular-nums">
            {showPrice && (
              <span className="font-medium text-slate-500">₹{lineTotal}</span>
            )}
            <span className="font-bold text-slate-900">×{item?.quantity || 1}</span>
          </div>
        </div>

        {(detailParts.length > 0 || allergyText || item?.notes) && (
          <ul className="space-y-1 pt-0.5">
            {detailParts.length > 0 && (
              <li className="flex items-start gap-1.5 text-[11px] text-slate-500 leading-snug">
                <span className="mt-1.5 w-1 h-1 rounded-full bg-slate-400 shrink-0" />
                <span className="underline decoration-slate-300 underline-offset-[3px]">
                  {detailParts.join(' · ')}
                </span>
              </li>
            )}

            {allergyText && (
              <li className="flex items-start gap-1.5 text-[11px] font-semibold text-rose-600 leading-snug">
                <span className="mt-1.5 w-1 h-1 rounded-full bg-rose-500 shrink-0" />
                <span className="underline decoration-rose-300 underline-offset-[3px]">
                  Allergy: {allergyText}
                </span>
              </li>
            )}

            {item?.notes && (
              <li className="flex items-start gap-1.5 text-[11px] text-amber-700 leading-snug">
                <span className="mt-1.5 w-1 h-1 rounded-full bg-amber-500 shrink-0" />
                <span className="underline decoration-amber-300 underline-offset-[3px]">
                  Note: {item.notes}
                </span>
              </li>
            )}
          </ul>
        )}
      </div>
    </div>
  )
}
