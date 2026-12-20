import React, { useState } from 'react'
import { Flame, ShieldAlert, Tag, MessageSquareText } from 'lucide-react'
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

  const hasCustomizations = Boolean(
    item?.selectedSize?.name ||
      item?.spiceLevel ||
      (item?.extras && item.extras.length > 0) ||
      (item?.selectedDeals && item.selectedDeals.length > 0)
  )

  const allergyText = formatAllergyLabel(item?.allergyNote)
  const lineTotal = showPrice ? calcOrderItemLineTotal(item) : 0

  return (
    <div className={`flex items-start gap-3 py-2.5 first:pt-0 last:pb-0 ${className}`}>
      {/* Dish Photo / Logo Tile */}
      <div className="relative w-11 h-11 rounded-xl overflow-hidden border border-slate-200/80 bg-slate-100 shrink-0 shadow-2xs">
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
          <FoodPlaceholder isVeg={isVeg ?? true} dishName={item?.name} />
        )}
      </div>

      {/* Dish Title, Qty, Customization Pills, Allergy & Note */}
      <div className="flex-1 min-w-0 space-y-1.5">
        {/* Top Row: Veg Mark + Name + Qty Pill */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            {isVeg !== null && <FoodMark isVeg={isVeg} size="sm" />}
            <h5 className="font-bold text-[13px] text-slate-900 leading-snug truncate">
              {item?.name}
            </h5>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {showPrice && (
              <span className="text-[11px] font-bold text-slate-600 tabular-nums">
                ₹{lineTotal}
              </span>
            )}
            <span className="px-2 py-0.5 rounded-lg bg-orange-50 border border-orange-200/90 text-orange-700 font-extrabold text-[11px] tabular-nums">
              ×{item?.quantity || 1}
            </span>
          </div>
        </div>

        {/* Structured Customization Chips */}
        {hasCustomizations && (
          <div className="flex flex-wrap items-center gap-1">
            {item?.selectedSize?.name && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200/80 text-[10px] font-semibold text-slate-700">
                Size: {item.selectedSize.name}
              </span>
            )}

            {item?.spiceLevel && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-orange-50 border border-orange-200/80 text-[10px] font-semibold text-orange-700 capitalize">
                <Flame className="w-2.5 h-2.5 text-orange-500 shrink-0" />
                <span>{item.spiceLevel}</span>
              </span>
            )}

            {(item?.extras || []).map((ex, i) => (
              <span
                key={`${ex.name}-${i}`}
                className="inline-flex items-center px-2 py-0.5 rounded-md bg-sky-50 border border-sky-200/80 text-[10px] font-semibold text-sky-700"
              >
                + {ex.name}
              </span>
            ))}

            {(item?.selectedDeals || []).map((dl, i) => (
              <span
                key={`${dl.title}-${i}`}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200/80 text-[10px] font-semibold text-emerald-700"
              >
                <Tag className="w-2.5 h-2.5 shrink-0" />
                <span>{dl.title}</span>
              </span>
            ))}
          </div>
        )}

        {/* Allergy Alert Pill */}
        {allergyText && (
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-rose-50 border border-rose-200/90 text-[11px] font-bold text-rose-700">
            <ShieldAlert className="w-3 h-3 shrink-0" />
            <span>Allergy: {allergyText}</span>
          </div>
        )}

        {/* Item Preparation Note */}
        {item?.notes && (
          <div className="flex items-start gap-1.5 px-2 py-1 rounded-lg bg-amber-50/75 border border-amber-200/80 text-[11px] font-medium text-amber-800">
            <MessageSquareText className="w-3 h-3 shrink-0 mt-0.5 text-amber-600" />
            <span className="leading-snug">{item.notes}</span>
          </div>
        )}
      </div>
    </div>
  )
}
