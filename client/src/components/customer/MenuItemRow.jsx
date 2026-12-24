import React, { useState } from 'react'
import { Flame } from 'lucide-react'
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
    <article className="bg-white border border-[#EAE4DC] rounded-2xl p-3 flex items-center justify-between gap-3 shadow-[0_1px_4px_rgba(26,21,18,0.03)] transition-all">
      {/* Left: Square Dish Photo + Info */}
      <div
        onClick={() => onOpenSheet?.(item)}
        className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer"
      >
        <div
          className={`w-16 h-16 rounded-xl overflow-hidden relative bg-[#F2EDE6] shrink-0 ${
            !isAvailable ? 'opacity-55 grayscale' : ''
          }`}
        >
          {imgSrc ? (
            <>
              {!imgLoaded && <div className="absolute inset-0 bg-[#EFEAE2] animate-pulse" />}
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

        <div className="flex flex-col gap-1 min-w-0 flex-1">
          <h3 className="text-[14px] font-bold text-[#1A1512] truncate leading-snug">
            {loc ? loc(item.name, item.nameHi) : item.name}
          </h3>

          <div className="flex items-center gap-1.5 flex-wrap">
            {/* Veg / Non-Veg Square Dot Mark */}
            <span
              className={`w-3.5 h-3.5 rounded-[3px] border-[1.5px] flex items-center justify-center shrink-0 ${
                item.isVeg !== false ? 'border-[#16A34A]' : 'border-[#DC2626]'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  item.isVeg !== false ? 'bg-[#16A34A]' : 'bg-[#DC2626]'
                }`}
              />
            </span>

            <span className="font-mono text-[13px] font-bold text-[#1A1512] tabular-nums">
              ₹{item.price}
            </span>

            {item.hasSpiceLevel && (
              <Flame className="w-3 h-3 text-orange-500 shrink-0" />
            )}

            {item.deals?.length > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-[#ECFDF5] text-[#059669] text-[10px] font-semibold">
                {lang === 'hi' ? 'डील' : 'Deal'}
              </span>
            )}

            {hasOptions && (
              <span
                className={`text-[11px] font-medium ${
                  isAvailable ? 'text-[#0369A1]' : 'text-[#6E675F]'
                }`}
              >
                {lang === 'hi' ? 'कस्टम' : 'Customisable'}
              </span>
            )}

            {!isAvailable && (
              <span className="text-[11px] font-semibold text-[#DC2626]">
                {lang === 'hi' ? 'अनुपलब्ध' : 'Unavailable'}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Right: Crisp Blue Pill "+ Add" / Stepper / "Sold out" */}
      {!isAvailable ? (
        <span className="text-[11px] font-medium text-[#8C847B] shrink-0">
          {lang === 'hi' ? 'खत्म' : 'Sold out'}
        </span>
      ) : isTableValid && canOrder ? (
        <div className="shrink-0">
          {cartQty > 0 && !hasOptions ? (
            <div
              className={`h-8 px-1.5 rounded-full bg-[#1C1613] text-white flex items-center gap-2 transition-transform ${
                justBumped ? 'animate-bump scale-105' : ''
              }`}
            >
              <button
                type="button"
                onClick={() => handleQtyChange(cartQty - 1)}
                className="w-5 h-6 flex items-center justify-center font-bold text-sm hover:bg-white/15 rounded-full cursor-pointer"
                aria-label={`Decrease ${item.name}`}
              >
                −
              </button>
              <span className="font-mono font-bold text-[12px] tabular-nums min-w-[14px] text-center">
                {cartQty}
              </span>
              <button
                type="button"
                onClick={() => handleQtyChange(cartQty + 1)}
                className="w-5 h-6 flex items-center justify-center font-bold text-sm hover:bg-white/15 rounded-full cursor-pointer"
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
              className={`h-8 px-3.5 rounded-full bg-[#F0F7FF] hover:bg-[#E0F2FE] active:scale-95 text-[#0369A1] border border-[#BAE6FD] text-[12px] font-semibold flex items-center gap-1 cursor-pointer select-none transition ${
                cartQty > 0 ? 'ring-1 ring-[#0369A1]' : ''
              }`}
              aria-label={`Add ${item.name}`}
            >
              <span>+</span>
              <span>{lang === 'hi' ? 'जोड़ें' : 'Add'}</span>
              {cartQty > 0 && (
                <span className="ml-0.5 text-[10px] bg-[#0369A1] text-white rounded-full px-1.5 font-bold font-mono">
                  {cartQty}
                </span>
              )}
            </button>
          )}
        </div>
      ) : null}
    </article>
  )
}
