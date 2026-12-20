import React from 'react'
import { UtensilsCrossed, Menu } from 'lucide-react'
import { FoodMark } from '../ui/StatusPill'
import { resolveImageUrl } from '../../utils/imageUrl'

export default function CustomerHeader({
  restaurant,
  table,
  isTableValid,
  lang,
  onOpenSidebar,
  searchQuery,
  onSearchChange,
  vegOnly,
  onToggleVegOnly,
  headerRef,
}) {
  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-30 bg-[#F8F6F2]/95 backdrop-blur-md border-b border-stone-200/80 sm:rounded-t-[28px] transition-all"
    >
      {/* Top Bar: Sidebar Button, Restaurant Identity & Veg Toggle */}
      <div className="px-4 py-3 flex items-center justify-between gap-2.5">
        {/* Left: Sidebar Trigger + Restaurant Identity */}
        <div className="flex items-center gap-2.5 min-w-0">
          {onOpenSidebar && (
            <button
              type="button"
              onClick={onOpenSidebar}
              className="w-10 h-10 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 flex items-center justify-center shrink-0 transition-colors cursor-pointer select-none"
              aria-label={lang === 'hi' ? 'मेनू खोलें' : 'Open menu sidebar'}
            >
              <Menu className="w-4 h-4" />
            </button>
          )}
          {restaurant?.logoUrl ? (
            <img
              src={resolveImageUrl(restaurant.logoUrl)}
              alt={restaurant.name}
              className="w-10 h-10 rounded-xl object-contain bg-white border border-stone-200 p-0.5 shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 via-amber-500 to-orange-600 text-white font-black flex items-center justify-center text-base shrink-0">
              {restaurant?.name?.charAt(0) || <UtensilsCrossed className="w-4 h-4" />}
            </div>
          )}
          <div className="min-w-0">
            <h1 className="font-bold text-base text-stone-900 truncate leading-tight tracking-tight">
              {restaurant?.name || 'TableTap Cafe'}
            </h1>
            {table?.number ? (
              <p className="text-xs text-stone-500 font-medium mt-0.5">
                {lang === 'hi' ? `टेबल ${table.number}` : `Table ${table.number}`}
              </p>
            ) : null}
          </div>
        </div>

        {/* Right: "Veg only" Toggle Switch */}
        <button
          type="button"
          onClick={onToggleVegOnly}
          className={`min-h-[38px] px-2.5 rounded-xl border flex items-center gap-1.5 transition-all cursor-pointer shrink-0 select-none ${
            vegOnly
              ? 'bg-emerald-50 text-emerald-950 border-emerald-500 font-bold ring-1 ring-emerald-500/30'
              : 'bg-white hover:bg-stone-50 text-stone-700 border-stone-200 font-semibold'
          }`}
          aria-pressed={vegOnly}
          aria-label={lang === 'hi' ? 'केवल शाकाहारी' : 'Veg Only Filter'}
        >
          <FoodMark isVeg={true} size="sm" />
          <span className="text-xs whitespace-nowrap">{lang === 'hi' ? 'शाकाहारी' : 'Veg'}</span>
          <span
            className={`w-6 h-3.5 rounded-full flex items-center p-0.5 transition-colors ${
              vegOnly ? 'bg-[#0F8A3B] justify-end' : 'bg-stone-300 justify-start'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-white shadow-xs" />
          </span>
        </button>
      </div>

      {/* Full-Width Search Bar */}
      <div className="px-4 pb-3 pt-0.5">
        <div className="relative w-full">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={
              lang === 'hi'
                ? 'व्यंजन खोजें...'
                : 'Search dishes...'
            }
            className="w-full min-h-[42px] pl-9 pr-8 py-2 bg-white border border-stone-200 rounded-xl text-xs sm:text-sm text-stone-900 placeholder:text-stone-400 focus:bg-white focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 focus:outline-none transition-all"
          />
          {/* Magnifying Glass SVG */}
          <svg
            className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2.2"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M21 21l-4.35-4.35M16.65 11a5.65 5.65 0 11-11.3 0 5.65 5.65 0 0111.3 0z"
            />
          </svg>
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-0.5 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[36px] flex items-center justify-center text-stone-400 hover:text-stone-600 text-xs cursor-pointer"
              aria-label="Clear search"
            >
              ✕
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
