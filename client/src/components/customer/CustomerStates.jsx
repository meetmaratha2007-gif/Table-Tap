import React from 'react'
import { UtensilsCrossed, WifiOff, AlertTriangle } from 'lucide-react'

/**
 * Loading skeleton matching the actual Customer Menu layout.
 */
export function CustomerMenuSkeleton() {
  return (
    <div className="min-h-screen w-full bg-[#ECE8E1] sm:py-4 sm:px-4">
      <div className="min-h-screen sm:min-h-[calc(100vh-2rem)] w-full max-w-[430px] mx-auto bg-[#F8F6F2] text-stone-900 pb-20 px-4 pt-3 space-y-4 sm:rounded-[28px] sm:border sm:border-stone-200/90 sm:shadow-xl">
      {/* Header Skeleton */}
      <div className="bg-white rounded-2xl p-3 border border-stone-200/80 shadow-2xs flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-stone-200 rounded-2xl animate-pulse" />
          <div className="space-y-1.5">
            <div className="w-28 h-4 bg-stone-200 rounded animate-pulse" />
            <div className="w-16 h-3 bg-stone-100 rounded animate-pulse" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-18 h-7 bg-stone-100 rounded-full animate-pulse" />
          <div className="w-10 h-8 bg-stone-100 rounded-xl animate-pulse" />
        </div>
      </div>

      {/* Search & Veg Filter Skeleton */}
      <div className="flex gap-2">
        <div className="flex-1 h-11 bg-slate-200/70 rounded-xl animate-pulse" />
        <div className="w-24 h-11 bg-slate-200/70 rounded-xl animate-pulse" />
      </div>

      {/* Category Pills Skeleton */}
      <div className="flex gap-2 overflow-hidden py-1">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="w-24 h-9 bg-slate-200/60 rounded-full animate-pulse shrink-0"
          />
        ))}
      </div>

      {/* Dish Cards Skeleton */}
      <div className="space-y-3 pt-2">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-2xs flex items-start justify-between gap-3"
          >
            <div className="flex-1 space-y-2.5">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-slate-200 rounded animate-pulse" />
                <div className="w-12 h-3 bg-slate-100 rounded animate-pulse" />
              </div>
              <div className="w-3/4 h-4 bg-slate-200 rounded animate-pulse" />
              <div className="w-1/2 h-3 bg-slate-100 rounded animate-pulse" />
              <div className="w-14 h-4 bg-slate-200 rounded animate-pulse mt-2" />
            </div>
            <div className="w-28 aspect-[4/3] bg-slate-200 rounded-2xl animate-pulse shrink-0" />
          </div>
        ))}
      </div>
      </div>
    </div>
  )
}

/**
 * Friendly Error Screen when Restaurant or Menu is not found.
 */
export function RestaurantNotFound({ error, lang = 'en', onRetry }) {
  return (
    <div className="min-h-screen w-full bg-[#ECE8E1] sm:py-4 sm:px-4 flex items-center justify-center">
      <div className="min-h-screen sm:min-h-[calc(100vh-2rem)] w-full max-w-[430px] mx-auto bg-[#F8F6F2] text-stone-900 flex flex-col items-center justify-center p-6 text-center sm:rounded-[28px] sm:border sm:border-stone-200/90 sm:shadow-xl">
      <div className="w-16 h-16 bg-orange-100 text-orange-600 rounded-3xl flex items-center justify-center mb-4 shadow-sm">
        <UtensilsCrossed className="w-7 h-7" />
      </div>
      <h1 className="text-xl font-bold text-slate-900 mb-2">
        {lang === 'hi' ? 'मेनू लोड नहीं हो सका' : 'Menu Not Found'}
      </h1>
      <p className="text-xs sm:text-sm text-slate-600 mb-6 leading-relaxed max-w-xs">
        {error ||
          (lang === 'hi'
            ? 'यह रेस्टोरेंट उपलब्ध नहीं है। कृपया QR कोड पुनः स्कैन करें।'
            : 'This restaurant menu is currently unavailable. Please re-scan table QR.')}
      </p>
      <button
        type="button"
        onClick={onRetry || (() => window.location.reload())}
        className="min-h-[44px] px-6 py-2.5 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-2xl text-xs transition-colors shadow-sm cursor-pointer select-none"
      >
        {lang === 'hi' ? 'पुनः प्रयास करें' : 'Try Again'}
      </button>
      </div>
    </div>
  )
}

/**
 * Friendly Offline Screen when internet drops.
 */
export function OfflineScreen({ lang = 'en', onRetry }) {
  return (
    <div className="min-h-screen w-full bg-[#ECE8E1] sm:py-4 sm:px-4 flex items-center justify-center">
      <div className="min-h-screen sm:min-h-[calc(100vh-2rem)] w-full max-w-[430px] mx-auto bg-[#F8F6F2] text-stone-900 flex flex-col items-center justify-center p-6 text-center sm:rounded-[28px] sm:border sm:border-stone-200/90 sm:shadow-xl">
      <div className="w-16 h-16 bg-slate-200 text-slate-600 rounded-3xl flex items-center justify-center mb-4 shadow-sm">
        <WifiOff className="w-7 h-7" />
      </div>
      <h2 className="text-lg font-bold text-slate-900 mb-1">
        {lang === 'hi' ? 'इंटरनेट कनेक्शन नहीं है' : 'You are offline'}
      </h2>
      <p className="text-xs text-slate-500 mb-6 leading-relaxed max-w-xs">
        {lang === 'hi'
          ? 'कृपया अपना इंटरनेट कनेक्शन जांचें और दोबारा प्रयास करें।'
          : 'Please check your network connection and tap retry.'}
      </p>
      <button
        type="button"
        onClick={onRetry || (() => window.location.reload())}
        className="min-h-[44px] px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-2xl text-xs transition-colors shadow-sm cursor-pointer select-none"
      >
        {lang === 'hi' ? 'पुनः प्रयास करें' : 'Retry'}
      </button>
      </div>
    </div>
  )
}

/**
 * In-flow banner when table is browsing only (canOrder is false).
 */
export function BrowsingOnlyBanner({ lang = 'en' }) {
  return (
    <div
      className="mx-4 mt-3 p-3.5 bg-amber-50 border border-amber-200/90 rounded-2xl flex items-start gap-2.5 text-amber-950 text-xs leading-relaxed shadow-2xs"
      role="alert"
    >
      <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
      <div>
        <p className="font-bold text-amber-900">
          {lang === 'hi' ? 'केवल मेनू देखा जा सकता है' : 'Browsing only'}
        </p>
        <p className="text-amber-800/90 mt-0.5">
          {lang === 'hi'
            ? 'ऑर्डर करने के लिए कृपया अपनी टेबल पर लगा QR कोड स्कैन करें।'
            : 'Please scan the QR code on your table to place an order.'}
        </p>
      </div>
    </div>
  )
}
