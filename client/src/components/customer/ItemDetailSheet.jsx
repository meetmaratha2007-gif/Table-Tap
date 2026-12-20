import React, { useState, useEffect, useMemo } from 'react'
import { Flame, ShieldAlert, Tag } from 'lucide-react'
import BottomSheet from '../ui/BottomSheet'
import { FoodMark } from '../ui/StatusPill'
import FoodPlaceholder from './FoodPlaceholder'
import { resolveImageUrl } from '../../utils/imageUrl'

export default function ItemDetailSheet({
  isOpen = false,
  item = null,
  onClose,
  onAddToCart,
  lang = 'en',
  loc,
}) {
  const [selectedSize, setSelectedSize] = useState('')
  const [spice, setSpice] = useState('')
  const [extras, setExtras] = useState([])
  const [selectedDeals, setSelectedDeals] = useState([])
  const [avoidAllergens, setAvoidAllergens] = useState([])
  const [customAllergens, setCustomAllergens] = useState([])
  const [customAllergyText, setCustomAllergyText] = useState('')
  const [notes, setNotes] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [imgError, setImgError] = useState(false)

  // Reset local state whenever sheet opens with an item
  useEffect(() => {
    if (item && isOpen) {
      setSelectedSize(item.sizes?.length ? item.sizes[0].name : '')
      setSpice(item.hasSpiceLevel && item.spiceLevels?.length ? item.spiceLevels[0] : '')
      setExtras([])
      setSelectedDeals([])
      setAvoidAllergens([])
      setCustomAllergens([])
      setCustomAllergyText('')
      setNotes('')
      setQuantity(1)
      setImgError(false)
    }
  }, [item, isOpen])

  // Live Unit Price calculation including selected Size, Add-ons & Deals
  const unitPrice = useMemo(() => {
    if (!item) return 0
    let total = item.price || 0
    if (item.sizes?.length && selectedSize) {
      const sz = item.sizes.find((s) => s.name === selectedSize)
      if (sz) total += Number(sz.price) || 0
    }
    if (item.extras?.length && extras.length > 0) {
      for (const exName of extras) {
        const found = item.extras.find((e) => e.name === exName)
        if (found) total += Number(found.price) || 0
      }
    }
    if (item.deals?.length && selectedDeals.length > 0) {
      for (const dlTitle of selectedDeals) {
        const found = item.deals.find((d) => d.title === dlTitle)
        if (found) total += Number(found.price) || 0
      }
    }
    return total
  }, [item, selectedSize, extras, selectedDeals])

  const totalPrice = unitPrice * quantity

  const allergyChipChoices = useMemo(() => {
    const base =
      item?.allergens && item.allergens.length > 0
        ? item.allergens
        : ['Nuts', 'Dairy', 'Gluten', 'Soy']
    return Array.from(new Set([...base, ...customAllergens]))
  }, [item?.allergens, customAllergens])

  if (!item) return null

  const rawImg = item.image?.url || item.image?.thumbUrl || item.imageUrl
  const imgSrc = !imgError && rawImg ? resolveImageUrl(rawImg) : null

  const showAllergySection = Boolean(
    (item.allergens && item.allergens.length > 0) || item.allowAllergyNote
  )

  const handleAddCustomAllergen = () => {
    const clean = customAllergyText.trim().slice(0, 40)
    if (!clean) return
    setCustomAllergens((prev) => (prev.includes(clean) ? prev : [...prev, clean]))
    setAvoidAllergens((prev) => (prev.includes(clean) ? prev : [...prev, clean]))
    setCustomAllergyText('')
  }

  const handleExtraToggle = (extraName) => {
    setExtras((prev) =>
      prev.includes(extraName) ? prev.filter((n) => n !== extraName) : [...prev, extraName]
    )
  }

  const handleDealToggle = (dealTitle) => {
    setSelectedDeals((prev) =>
      prev.includes(dealTitle) ? prev.filter((t) => t !== dealTitle) : [...prev, dealTitle]
    )
  }

  const handleAllergenToggle = (tag) => {
    setAvoidAllergens((prev) =>
      prev.includes(tag) ? prev.filter((a) => a !== tag) : [...prev, tag]
    )
  }

  const handleSubmit = () => {
    const allergyParts = []
    if (avoidAllergens.length > 0) {
      allergyParts.push(`Avoid: ${avoidAllergens.join(', ')}`)
    }
    if (customAllergyText.trim()) {
      allergyParts.push(customAllergyText.trim())
    }
    const allergyNote = allergyParts.join(' • ').slice(0, 160)

    onAddToCart?.({
      item,
      selectedSize,
      spice,
      extras: [...extras],
      selectedDeals: [...selectedDeals],
      allergyNote,
      notes: notes.trim(),
      quantity,
      unitPrice,
    })
    onClose?.()
  }

  const footer = (
    <button
      type="button"
      onClick={handleSubmit}
      className="w-full min-h-[48px] bg-orange-500 hover:bg-orange-600 active:scale-98 text-white font-bold rounded-2xl text-sm transition-all shadow-md flex items-center justify-between px-6 cursor-pointer"
    >
      <span>{lang === 'hi' ? 'ऑर्डर में जोड़ें' : 'Add item to order'}</span>
      <span className="tabular-nums font-black text-base">₹{totalPrice}</span>
    </button>
  )

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      maxHeight="max-h-[90vh]"
      footer={footer}
    >
      <div className="space-y-5 pb-2">
        {/* ── Top Hero Image / Placeholder Tile ── */}
        <div className="w-full h-44 sm:h-52 rounded-2xl overflow-hidden relative border border-slate-200/80 bg-slate-100 shadow-2xs">
          {imgSrc ? (
            <img
              src={imgSrc}
              alt={item.name}
              loading="lazy"
              decoding="async"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <FoodPlaceholder isVeg={item.isVeg} dishName={item.name} />
          )}
        </div>

        {/* ── Dish Title, Veg Mark & Price ── */}
        <div className="border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2 mb-1">
            <FoodMark isVeg={item.isVeg} size="sm" />
            <span className="font-extrabold text-base text-slate-900 tabular-nums">
              ₹{item.price}
            </span>
          </div>

          <h3 className="font-bold text-lg text-slate-900 leading-snug">
            {loc ? loc(item.name, item.nameHi) : item.name}
          </h3>

          {lang === 'hi' && item.name && item.name !== item.nameHi && (
            <p className="text-xs text-slate-400 font-normal mt-0.5">{item.name}</p>
          )}

          {item.description && (
            <p className="text-xs text-slate-500 mt-2 leading-relaxed">{item.description}</p>
          )}
        </div>

        {/* ── Portion Size Selector (Shown only if Admin added sizes) ── */}
        {item.sizes && item.sizes.length > 0 && (
          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
              {lang === 'hi' ? 'साइज चुनें' : 'Choose Size'}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {item.sizes.map((sz) => {
                const isSelected = selectedSize === sz.name
                const sizeTotal = (Number(item.price) || 0) + (Number(sz.price) || 0)
                return (
                  <button
                    key={sz.name}
                    type="button"
                    onClick={() => setSelectedSize(sz.name)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'bg-orange-50 border-orange-500 text-orange-800 ring-2 ring-orange-500/20'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="truncate">{sz.name}</span>
                    <span className="tabular-nums font-extrabold">₹{sizeTotal}</span>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* ── Spice Level Radio Chips (Shown only if Admin enabled) ── */}
        {item.hasSpiceLevel && item.spiceLevels?.length > 0 && (
          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
              {lang === 'hi' ? 'तीखापन चुनें' : 'Choose Spice Level'}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {item.spiceLevels.map((lvl) => {
                const isSelected = spice === lvl
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSpice(lvl)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer capitalize flex items-center justify-center gap-1.5 ${
                      isSelected
                        ? 'bg-orange-50 border-orange-500 text-orange-700 ring-2 ring-orange-500/20'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Flame className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                    <span>{lvl}</span>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* ── Allergies Warning & Guest Allergy Selection (Shown only if Admin added) ── */}
        {showAllergySection && (
          <div className="p-3.5 rounded-2xl border border-rose-200/80 bg-rose-50/50 space-y-2.5">
            <div className="flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900">
                  {lang === 'hi' ? 'एलर्जी जानकारी' : 'Allergy & Dietary Selection'}
                </p>
                {item.allergens?.length > 0 && (
                  <p className="text-[11px] text-rose-700 mt-0.5">
                    {lang === 'hi' ? 'इसमें शामिल:' : 'Contains:'}{' '}
                    <strong>{item.allergens.join(', ')}</strong>
                  </p>
                )}
              </div>
            </div>

            <div>
              <span className="text-[11px] font-medium text-slate-600 block mb-1.5">
                {lang === 'hi'
                  ? 'अगर आपको किसी चीज़ से एलर्जी है तो चुनें:'
                  : 'Allergic to anything? Tap to avoid:'}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {allergyChipChoices.map((tag) => {
                  const selected = avoidAllergens.includes(tag)
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleAllergenToggle(tag)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                        selected
                          ? 'bg-rose-600 border-rose-600 text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {selected ? `✓ No ${tag}` : `No ${tag}`}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                maxLength={60}
                value={customAllergyText}
                onChange={(e) => setCustomAllergyText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleAddCustomAllergen()
                  }
                }}
                placeholder={
                  lang === 'hi'
                    ? 'अन्य एलर्जी जोड़ें (उदा. मूंगफली, मशरूम)...'
                    : 'Add custom allergy (e.g. Peanuts, Mushroom)...'
                }
                className="flex-1 h-9 px-3 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:border-rose-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddCustomAllergen}
                className="h-9 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shrink-0 cursor-pointer"
              >
                + {lang === 'hi' ? 'जोड़ें' : 'Add'}
              </button>
            </div>
          </div>
        )}

        {/* ── Add-ons & Extras Checkboxes (Shown only if Admin added) ── */}
        {item.extras && item.extras.length > 0 && (
          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
              {lang === 'hi' ? 'ऐड-ऑन्स (वैकल्पिक)' : 'Add-ons & Extras'}
            </label>
            <div className="space-y-2">
              {item.extras.map((ex) => {
                const isChecked = extras.includes(ex.name)
                return (
                  <button
                    key={ex.name}
                    type="button"
                    onClick={() => handleExtraToggle(ex.name)}
                    className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border flex items-center justify-between text-xs transition-all cursor-pointer ${
                      isChecked
                        ? 'bg-orange-50/80 border-orange-400 text-orange-900 ring-1 ring-orange-400'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`w-4 h-4 rounded border flex items-center justify-center text-[10px] ${
                          isChecked
                            ? 'bg-orange-500 border-orange-500 text-white font-bold'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {isChecked ? '✓' : ''}
                      </span>
                      <span className="font-semibold">{ex.name}</span>
                    </div>
                    <span className="font-bold tabular-nums text-slate-900">+₹{ex.price}</span>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* ── Deals & Combos (Shown only if Admin added) ── */}
        {item.deals && item.deals.length > 0 && (
          <div>
            <label className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-emerald-600" />
              <span>{lang === 'hi' ? 'स्पेशल डील्स और कॉम्बो' : 'Special Deals & Combos'}</span>
            </label>
            <div className="space-y-2">
              {item.deals.map((dl) => {
                const isChecked = selectedDeals.includes(dl.title)
                const pairedImg = dl.pairedItemImage ? resolveImageUrl(dl.pairedItemImage) : null
                return (
                  <button
                    key={dl.title}
                    type="button"
                    onClick={() => handleDealToggle(dl.title)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3 text-left text-xs transition-all cursor-pointer ${
                      isChecked
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-950 ring-1 ring-emerald-500'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-4 h-4 rounded border flex items-center justify-center text-[10px] shrink-0 ${
                          isChecked
                            ? 'bg-emerald-600 border-emerald-600 text-white font-bold'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {isChecked ? '✓' : ''}
                      </span>
                      {pairedImg && (
                        <img
                          src={pairedImg}
                          alt={dl.pairedItemName || dl.title}
                          className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <span className="font-bold block truncate">{dl.title}</span>
                        {dl.pairedItemName && (
                          <span className="text-[10px] font-semibold text-emerald-700 block truncate">
                            Includes: {dl.pairedItemName}
                          </span>
                        )}
                        {dl.description && (
                          <span className="text-[11px] text-slate-500 block">
                            {dl.description}
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="font-extrabold tabular-nums text-emerald-700 shrink-0">
                      +₹{dl.price}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* ── Cooking Instructions Notes Field ── */}
        <div>
          <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
            {lang === 'hi' ? 'खास निर्देश (वैकल्पिक)' : 'Cooking Note'}
          </label>
          <input
            type="text"
            maxLength={200}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={
              lang === 'hi'
                ? 'उदा. कम तेल, बिना प्याज/लहसुन'
                : 'e.g. no onion, no garlic, extra crispy'
            }
            className="w-full min-h-[44px] px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-orange-500 focus:outline-none transition-colors"
          />
        </div>

        {/* ── Quantity Stepper ── */}
        <div className="flex items-center justify-between pt-1">
          <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            {lang === 'hi' ? 'मात्रा' : 'Quantity'}
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setQuantity(Math.max(1, quantity - 1))}
              disabled={quantity <= 1}
              className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 font-black flex items-center justify-center text-lg cursor-pointer"
              aria-label="Decrease quantity"
            >
              −
            </button>
            <span className="font-black text-sm w-7 text-center tabular-nums">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity(Math.min(20, quantity + 1))}
              className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-black flex items-center justify-center text-lg cursor-pointer"
              aria-label="Increase quantity"
            >
              +
            </button>
          </div>
        </div>
      </div>
    </BottomSheet>
  )
}
