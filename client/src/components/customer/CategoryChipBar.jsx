import React, { useState, useRef, useEffect, useMemo } from 'react'
import {
  Coffee,
  CupSoda,
  Soup,
  UtensilsCrossed,
  Wheat,
  Pizza,
  Sandwich,
  IceCreamCone,
  CakeSlice,
  Cookie,
  Salad,
  Drumstick,
  Fish,
  Egg,
  Utensils,
} from 'lucide-react'
import BottomSheet from '../ui/BottomSheet'

export function CategoryIcon({ name = '', className = 'w-3.5 h-3.5', style }) {
  const c = (name || '').toLowerCase()
  if (c.includes('burger') || c.includes('sandwich') || c.includes('sub') || c.includes('wrap') || c.includes('roll') || c.includes('frankie') || c.includes('momos') === false && c.includes('bun')) {
    return <Sandwich className={className} style={style} />
  }
  if (c.includes('pizza')) {
    return <Pizza className={className} style={style} />
  }
  if (c.includes('coffee') || c.includes('chai') || c.includes('tea') || c.includes('latte') || c.includes('espresso') || c.includes('cappuccino')) {
    return <Coffee className={className} style={style} />
  }
  if (c.includes('shake') || c.includes('ice') || c.includes('kulfi') || c.includes('sundae') || c.includes('gelato') || c.includes('smoothie')) {
    return <IceCreamCone className={className} style={style} />
  }
  if (c.includes('cake') || c.includes('pastry') || c.includes('brownie') || c.includes('waffle') || c.includes('donut') || c.includes('dessert') || c.includes('sweet')) {
    return <CakeSlice className={className} style={style} />
  }
  if (c.includes('cookie') || c.includes('biscuit') || c.includes('bakery')) {
    return <Cookie className={className} style={style} />
  }
  if (c.includes('drink') || c.includes('beverage') || c.includes('mocktail') || c.includes('mojito') || c.includes('soda') || c.includes('juice') || c.includes('cooler') || c.includes('cold')) {
    return <CupSoda className={className} style={style} />
  }
  if (c.includes('salad') || c.includes('healthy')) {
    return <Salad className={className} style={style} />
  }
  if (c.includes('chicken') || c.includes('kebab') || c.includes('tikka') || c.includes('tandoor') || c.includes('grill') || c.includes('wing') || c.includes('bbq')) {
    return <Drumstick className={className} style={style} />
  }
  if (c.includes('fish') || c.includes('seafood') || c.includes('prawn')) {
    return <Fish className={className} style={style} />
  }
  if (c.includes('egg') || c.includes('omelet') || c.includes('breakfast')) {
    return <Egg className={className} style={style} />
  }
  if (c.includes('soup') || c.includes('starter') || c.includes('snack') || c.includes('appetizer') || c.includes('noodle') || c.includes('maggi') || c.includes('pasta') || c.includes('fries') || c.includes('chinese')) {
    return <Soup className={className} style={style} />
  }
  if (c.includes('roti') || c.includes('bread') || c.includes('naan') || c.includes('paratha') || c.includes('toast') || c.includes('garlic')) {
    return <Wheat className={className} style={style} />
  }
  if (c.includes('rice') || c.includes('biryani') || c.includes('pulao')) {
    return <Utensils className={className} style={style} />
  }
  return <UtensilsCrossed className={className} style={style} />
}

export default function CategoryChipBar({
  categories = [],
  selectedCategory = 'all',
  onSelectCategory,
  headerHeight = 110,
  lang = 'en',
  loc,
  hasCart = false,
  isDark = false,
}) {
  const [isMenuSheetOpen, setIsMenuSheetOpen] = useState(false)
  const navRef = useRef(null)
  const itemRefs = useRef(new Map())

  const chipItems = useMemo(
    () => [
      {
        id: 'all',
        label: lang === 'hi' ? 'सभी व्यंजन' : 'All Items',
        name: 'all',
        count: null,
      },
      ...categories.map((cat) => ({
        id: cat.id,
        label: loc ? loc(cat.name, cat.nameHi) : cat.name,
        name: cat.name,
        count: cat.items?.length || 0,
      })),
    ],
    [categories, lang, loc]
  )

  useEffect(() => {
    const el = itemRefs.current.get(selectedCategory)
    const navEl = navRef.current
    if (!el || !navEl) return
    const targetScroll = Math.max(0, el.offsetLeft - (navEl.clientWidth - el.offsetWidth) / 2)
    navEl.scrollTo({ left: targetScroll, behavior: 'smooth' })
  }, [selectedCategory])

  const handleSheetCategoryClick = (catId) => {
    setIsMenuSheetOpen(false)
    setTimeout(() => {
      onSelectCategory?.(catId)
    }, 50)
  }

  return (
    <>
      {/* ── Sticky Horizontal Category Pills matching reference design ── */}
      <nav
        ref={navRef}
        style={{ top: `${headerHeight}px` }}
        className={`sticky z-20 px-4 py-2.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden select-none transition-colors ${
          isDark
            ? 'bg-[#0b1220]/95 backdrop-blur-md border-b border-white/10'
            : 'bg-[#FAF7F2]/95 backdrop-blur-md'
        }`}
        role="tablist"
        aria-label="Category Navigation"
      >
        <div className="flex items-center gap-2 w-max">
          {chipItems.map((item) => {
            const isActive = selectedCategory === item.id

            return (
              <button
                key={item.id}
                ref={(el) => {
                  if (el) itemRefs.current.set(item.id, el)
                  else itemRefs.current.delete(item.id)
                }}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectCategory?.(item.id)}
                className={`h-9 px-3.5 rounded-full text-[13px] whitespace-nowrap shrink-0 transition-all flex items-center gap-1.5 border cursor-pointer ${
                  isActive
                    ? isDark
                      ? 'bg-orange-500/20 border-orange-400/50 text-orange-300 font-semibold'
                      : 'bg-[#FFF7ED] border-[#FDBA74] text-[#0369A1] font-semibold shadow-[0_1px_2px_rgba(26,21,18,0.04)]'
                    : isDark
                    ? 'bg-white/8 border-white/10 text-slate-300 hover:text-white font-medium'
                    : 'bg-white border-[#E6E0D8] text-[#4B453F] hover:text-[#1A1512] font-medium shadow-[0_1px_2px_rgba(26,21,18,0.03)]'
                }`}
              >
                <CategoryIcon
                  name={item.name}
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isActive
                      ? isDark
                        ? 'text-orange-300'
                        : 'text-[#0369A1]'
                      : isDark
                      ? 'text-slate-400'
                      : 'text-[#6E675F]'
                  }`}
                />
                <span>{item.label}</span>
                {item.count !== null && (
                  <span
                    className={`text-[11px] px-1.5 py-0.5 rounded-full font-semibold tabular-nums font-mono leading-none ${
                      isActive
                        ? isDark
                          ? 'bg-orange-400/20 text-orange-200'
                          : 'bg-[#FFEDD5] text-[#0369A1]'
                        : isDark
                        ? 'bg-white/10 text-slate-300'
                        : 'bg-[#F2EDE6] text-[#6E675F]'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </nav>

      {/* ── Floating Bottom-Right "MENU" Pill ── */}
      <div
        className={`fixed inset-x-0 z-30 pointer-events-none transition-all duration-200 ${
          hasCart ? 'bottom-[88px] sm:bottom-[104px]' : 'bottom-4 sm:bottom-7'
        }`}
      >
        <div className="max-w-[430px] mx-auto px-4 flex justify-end">
          <button
            type="button"
            onClick={() => setIsMenuSheetOpen(true)}
            className="pointer-events-auto h-11 px-4 rounded-full bg-[#1C1613] hover:bg-[#120E0C] text-white text-[12px] font-bold tracking-wider uppercase flex items-center gap-2 shadow-[0_6px_18px_rgba(26,21,18,0.22)] cursor-pointer transition-transform active:scale-95 select-none"
            aria-label={lang === 'hi' ? 'मेनू श्रेणियां' : 'Menu categories'}
          >
            <svg
              className="w-4 h-4 text-[#F59E0B]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
              <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
            </svg>
            <span>{lang === 'hi' ? 'मेनू' : 'Menu'}</span>
            <span className="w-1.5 h-1.5 rounded-full bg-[#F59E0B]" />
          </button>
        </div>
      </div>

      {/* ── Category Quick Jump Bottom Sheet ── */}
      <BottomSheet
        isOpen={isMenuSheetOpen}
        onClose={() => setIsMenuSheetOpen(false)}
        title={lang === 'hi' ? 'मेनू श्रेणियां' : 'Menu Categories'}
        subtitle={
          lang === 'hi'
            ? 'किसी भी श्रेणी पर टैप करके तुरंत वहां पहुंचें'
            : 'Tap any section to jump directly'
        }
      >
        <div className="space-y-1.5 pb-4">
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat.id
            const itemCount = cat.items?.length || 0

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleSheetCategoryClick(cat.id)}
                className={`w-full p-3.5 rounded-2xl flex items-center justify-between text-left transition-colors cursor-pointer border ${
                  isSelected
                    ? 'bg-[#FFF7ED] border-[#FDBA74] text-[#0369A1] font-bold'
                    : 'bg-white hover:bg-[#FAF7F2] border-[#EAE4DC] text-[#1A1512] font-semibold'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#F2EDE6] text-[#1A1512] flex items-center justify-center shrink-0">
                    <CategoryIcon name={cat.name} className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-sm block">
                      {loc ? loc(cat.name, cat.nameHi) : cat.name}
                    </span>
                    <span className="text-[11px] text-[#6E675F] font-normal">
                      {itemCount}{' '}
                      {lang === 'hi'
                        ? 'व्यंजन'
                        : itemCount === 1
                        ? 'item'
                        : 'items'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {isSelected && <span className="w-2 h-2 rounded-full bg-[#0369A1]" />}
                  <span className="text-[#8C847B] text-xs">→</span>
                </div>
              </button>
            )
          })}
        </div>
      </BottomSheet>
    </>
  )
}
