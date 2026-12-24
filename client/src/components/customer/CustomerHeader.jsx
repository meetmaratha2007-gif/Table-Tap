import React from 'react'
import { UtensilsCrossed, Menu } from 'lucide-react'
import { FoodMark } from '../ui/StatusPill'
import { resolveImageUrl } from '../../utils/imageUrl'

const getInitials = (name = '') => {
  const words = String(name).trim().split(/\s+/).filter(Boolean)
  if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase()
  return (words[0] || 'TT').slice(0, 2).toUpperCase()
}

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
      className="sticky top-0 z-30 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#EAE5DD] sm:rounded-t-[28px] transition-all"
    >
      {/* Top Bar: Round Menu Button, Dark Monogram Logo, Cafe Name & Pill Veg Toggle */}
      <div className="px-4 py-3 flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          {onOpenSidebar && (
            <button
              type="button"
              onClick={onOpenSidebar}
              className="w-9 h-9 rounded-full bg-[#EFECE6] hover:bg-[#E5E0D8] text-[#1E1A16] flex items-center justify-center shrink-0 transition-colors cursor-pointer select-none"
              aria-label={lang === 'hi' ? 'मेनू खोलें' : 'Open menu sidebar'}
            >
              <Menu className="w-4 h-4" />
            </button>
          )}
          {restaurant?.logoUrl ? (
            <img
              src={resolveImageUrl(restaurant.logoUrl)}
              alt={restaurant.name}
              className="w-10 h-10 rounded-full object-cover bg-[#161412] border border-[#EAE5DD] shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-[#161412] text-white font-extrabold flex items-center justify-center text-xs tracking-wide shrink-0">
              {getInitials(restaurant?.name)}
            </div>
          )}
          <div className="min-w-0">
            <h1 className="font-bold text-[15px] text-[#161412] truncate leading-tight tracking-tight">
              {restaurant?.name || 'TableTap Cafe'}
            </h1>
            {table?.number ? (
              <p className="text-[11px] text-[#78716C] font-medium mt-0.5">
                {lang === 'hi' ? `टेबल ${table.number}` : `Table ${table.number}`}
              </p>
            ) : null}
          </div>
        </div>

        {/* Right: Pill Veg Toggle */}
        <button
          type="button"
          onClick={onToggleVegOnly}
          className={`h-9 px-2.5 rounded-full border flex items-center gap-1.5 transition-all cursor-pointer shrink-0 select-none ${
            vegOnly
              ? 'bg-emerald-50 text-emerald-950 border-emerald-500 font-bold'
              : 'bg-white hover:bg-[#F5F2EC] text-[#44403C] border-[#E5E0D8] font-semibold'
          }`}
          aria-pressed={vegOnly}
          aria-label={lang === 'hi' ? 'केवल शाकाहारी' : 'Veg Only Filter'}
        >
          <FoodMark isVeg={true} size="sm" />
          <span className="text-xs whitespace-nowrap">{lang === 'hi' ? 'वेज' : 'Veg'}</span>
          <span
            className={`w-7 h-4 rounded-full flex items-center p-0.5 transition-colors ${
              vegOnly ? 'bg-[#0F8A3B] justify-end' : 'bg-[#D6D3D1] justify-start'
            }`}
          >
            <span className="w-3 h-3 rounded-full bg-white shadow-xs" />
          </span>
        </button>
      </div>

      {/* Full-Width Pill Search Bar */}
      <div className="px-4 pb-3 pt-0.5">
        <div className="relative w-full">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={lang === 'hi' ? 'व्यंजन खोजें...' : 'Search dishes...'}
            className="w-full h-10 pl-9 pr-8 bg-white border border-[#EAE5DD] rounded-full text-xs sm:text-sm text-[#161412] placeholder:text-[#A8A29E] focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/15 focus:outline-none transition-all"
          />
          <svg
            className="w-4 h-4 text-[#A8A29E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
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
              className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center text-[#A8A29E] hover:text-[#44403C] text-xs cursor-pointer"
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
