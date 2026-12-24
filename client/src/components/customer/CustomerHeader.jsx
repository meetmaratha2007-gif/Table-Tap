import React from 'react'
import { Menu } from 'lucide-react'
import { resolveImageUrl } from '../../utils/imageUrl'

const getInitials = (name = '') => {
  const words = String(name).trim().split(/\s+/).filter(Boolean)
  if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase()
  return (words[0] || 'TT').slice(0, 2).toUpperCase()
}

export default function CustomerHeader({
  restaurant,
  table,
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
      className="sticky top-0 z-30 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#EAE4DC] sm:rounded-t-[28px] transition-all"
    >
      {/* Top Bar: White Bordered Menu Button, Dark Monogram Logo, Cafe Name & Pill Veg Toggle */}
      <div className="px-4 py-2.5 flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          {onOpenSidebar && (
            <button
              type="button"
              onClick={onOpenSidebar}
              className="w-9 h-9 rounded-full bg-white hover:bg-[#F2EDE6] border border-[#E6E0D8] text-[#1A1512] flex items-center justify-center shrink-0 transition-colors cursor-pointer select-none shadow-[0_1px_2px_rgba(26,21,18,0.03)]"
              aria-label={lang === 'hi' ? 'मेनू खोलें' : 'Open menu sidebar'}
            >
              <Menu className="w-4 h-4" />
            </button>
          )}
          {restaurant?.logoUrl ? (
            <img
              src={resolveImageUrl(restaurant.logoUrl)}
              alt={restaurant.name}
              className="w-9 h-9 rounded-full object-cover bg-[#1A1512] border border-[#E6E0D8] shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-[#1A1512] text-white font-bold flex items-center justify-center text-[12px] tracking-wide shrink-0">
              {getInitials(restaurant?.name)}
            </div>
          )}
          <div className="min-w-0">
            <h1 className="font-bold text-[14.5px] text-[#1A1512] truncate leading-tight tracking-tight">
              {restaurant?.name || 'TableTap Cafe'}
            </h1>
            {table?.number ? (
              <p className="text-[11px] text-[#6E675F] font-medium mt-0.5 leading-none">
                {lang === 'hi' ? `टेबल ${table.number}` : `Table ${table.number}`}
              </p>
            ) : null}
          </div>
        </div>

        {/* Right: Crisp Pill Veg Toggle */}
        <button
          type="button"
          onClick={onToggleVegOnly}
          className={`h-8 px-2.5 rounded-full border flex items-center gap-1.5 transition-all cursor-pointer shrink-0 select-none shadow-[0_1px_2px_rgba(26,21,18,0.03)] ${
            vegOnly
              ? 'bg-[#ECFDF5] text-[#065F46] border-[#16A34A] font-bold'
              : 'bg-white hover:bg-[#F8F5F0] text-[#1A1512] border-[#E6E0D8] font-semibold'
          }`}
          role="switch"
          aria-checked={vegOnly}
          aria-label={lang === 'hi' ? 'केवल शाकाहारी' : 'Veg Only Filter'}
        >
          <span className="w-3.5 h-3.5 rounded-[3px] border-[1.5px] border-[#16A34A] flex items-center justify-center shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" />
          </span>
          <span className="text-[12px] whitespace-nowrap">{lang === 'hi' ? 'वेज' : 'Veg'}</span>
          <span
            className={`w-7 h-4 rounded-full flex items-center p-0.5 transition-colors ${
              vegOnly ? 'bg-[#16A34A] justify-end' : 'bg-[#D9D3CA] justify-start'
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
            className="w-full h-9 pl-9 pr-8 bg-white border border-[#E6E0D8] rounded-full text-[13px] text-[#1A1512] placeholder:text-[#8C847B] focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/15 focus:outline-none transition-all shadow-[0_1px_2px_rgba(26,21,18,0.02)]"
          />
          <svg
            className="w-4 h-4 text-[#8C847B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2"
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
              className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 flex items-center justify-center text-[#8C847B] hover:text-[#1A1512] text-xs cursor-pointer"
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
