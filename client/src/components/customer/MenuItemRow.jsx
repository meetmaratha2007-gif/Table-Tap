import React, { useState } from 'react'
import { Flame } from 'lucide-react'
import { FoodMark } from '../ui/StatusPill'
import FoodPlaceholder from './FoodPlaceholder'
import { resolveImageUrl } from '../../utils/imageUrl'

export default function MenuItemRow({
  item,
  lang = 'en',
  loc,
  canOrder = true,
  isTableValid = true,
  cartQty = 0,
  onOpenSheet,
  onDirectAdd,
  onDirectUpdateQty,
}) {
  const [imgLoaded, setImgLoaded] = useState(false)
  const [imgError, setImgError] = useState(false)
  const [justBumped, setJustBumped] = useState(false)

  const isAvailable = item.isAvailable !== false
  const hasOptions = Boolean(
    item.hasSpiceLevel ||
      (item.sizes && item.sizes.length > 0) ||
      (item.extras && item.extras.length > 0) ||
      (item.deals && item.deals.length > 0) ||
      (item.allergens && item.allergens.length > 0) ||
      item.allowAllergyNote
  )

  const rawImg = item.image?.thumbUrl || item.imageUrl
  const imgSrc = !imgError && rawImg ? resolveImageUrl(rawImg) : null

  const handleQtyChange = (newQty) => {
    setJustBumped(true)
    setTimeout(() => setJustBumped(false), 220)
    onDirectUpdateQty?.(item, newQty)
  }

  return (
    <article
      className={`bg-white rounded-2xl px-3 py-2.5 border transition-all duration-150 flex items-center justify-between gap-3 ${
        isAvailable
          ? 'border-stone-200/80 hover:border-orange-200 shadow-2xs'
          : 'border-stone-200/50 bg-stone-50/70 opacity-70'
      }`}
    >
      {/* Left: Square Rounded Photo + Dish Title / Veg / Price */}
      <div
        onClick={() => onOpenSheet?.(item)}
        className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer"
      >
        <div
          className={`w-16 h-16 rounded-xl overflow-hidden relative border border-stone-200/80 bg-stone-100 shrink-0 ${
            !isAvailable ? 'grayscale opacity-75' : ''
          }`}
        >
          {imgSrc ? (
            <>
              {!imgLoaded && <div className="absolute inset-0 bg-slate-200 animate-pulse" />}
              <img
                src={imgSrc}
                alt={item.name}
                loading="lazy"
                decoding="async"
                width="64"
                height="64"
                onLoad={() => setImgLoaded(true)}
                onError={() => {
                  setImgError(true)
                  setImgLoaded(true)
                }}
                className={`w-full h-full object-cover transition-opacity duration-300 ${
                  imgLoaded ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </>
          ) : (
            <FoodPlaceholder isVeg={item.isVeg} dishName={item.name} />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="font-bold text-sm text-slate-900 truncate leading-snug">
            {loc ? loc(item.name, item.nameHi) : item.name}
          </h3>

          <div className="flex items-center gap-1.5 flex-wrap">
            <FoodMark isVeg={item.isVeg} size="sm" />
            <span className="font-bold text-xs text-slate-800 tabular-nums">
              ₹{item.price}
            </span>
            {item.hasSpiceLevel && (
              <Flame className="w-3 h-3 text-orange-500 shrink-0" />
            )}
            {item.deals?.length > 0 && (
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md">
                {lang === 'hi' ? 'डील' : 'Deal'}
              </span>
            )}
            {hasOptions && (
              <span className="text-[10px] font-medium text-slate-400">
                {lang === 'hi' ? 'कस्टम' : 'Customisable'}
              </span>
            )}
            {!isAvailable && (
              <span className="text-[10px] font-bold text-rose-600 ml-1">
                {lang === 'hi' ? 'अनुपलब्ध' : 'Unavailable'}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Right: Soft Peach "+ Add" Button or Stepper */}
      {isAvailable && isTableValid && canOrder && (
        <div className="shrink-0">
          {cartQty > 0 && !hasOptions ? (
            <div
              className={`h-9 px-1.5 rounded-xl bg-orange-50 border border-orange-200 text-orange-600 flex items-center gap-2 transition-transform ${
                justBumped ? 'animate-bump scale-105' : ''
              }`}
            >
              <button
                type="button"
                onClick={() => handleQtyChange(cartQty - 1)}
                className="w-6 h-7 flex items-center justify-center font-black text-sm hover:bg-orange-100 rounded-lg cursor-pointer"
                aria-label={`Decrease ${item.name}`}
              >
                −
              </button>
              <span className="font-extrabold text-xs tabular-nums min-w-[14px] text-center">
                {cartQty}
              </span>
              <button
                type="button"
                onClick={() => handleQtyChange(cartQty + 1)}
                className="w-6 h-7 flex items-center justify-center font-black text-sm hover:bg-orange-100 rounded-lg cursor-pointer"
                aria-label={`Increase ${item.name}`}
              >
                +
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (hasOptions) {
                  onOpenSheet?.(item)
                } else {
                  onDirectAdd?.(item)
                }
              }}
              className={`h-9 px-3.5 rounded-xl bg-orange-50 hover:bg-orange-100 active:scale-95 text-orange-600 border border-orange-200/90 font-bold text-xs flex items-center gap-1 cursor-pointer select-none transition ${
                cartQty > 0 ? 'ring-1 ring-orange-400' : ''
              }`}
              aria-label={`Add ${item.name}`}
            >
              <span>+</span>
              <span>{lang === 'hi' ? 'जोड़ें' : 'Add'}</span>
              {cartQty > 0 && (
                <span className="ml-0.5 text-[10px] bg-orange-500 text-white rounded-full px-1.5 font-extrabold">
                  {cartQty}
                </span>
              )}
            </button>
          )}
        </div>
      )}
    </article>
  )
}
