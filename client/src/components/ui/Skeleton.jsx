import React from 'react'

export function Skeleton({
  variant = 'text',
  width,
  height,
  className = '',
}) {
  const variants = {
    text: 'h-4 w-full rounded',
    title: 'h-6 w-3/4 rounded-md',
    avatar: 'w-10 h-10 rounded-full shrink-0',
    thumbnail: 'w-24 h-18 rounded-lg shrink-0',
    card: 'h-32 w-full rounded-xl',
    button: 'h-10 w-28 rounded-lg',
  }

  const customStyle = {}
  if (width) customStyle.width = width
  if (height) customStyle.height = height

  return (
    <div
      aria-hidden="true"
      style={customStyle}
      className={`relative overflow-hidden bg-slate-200/80 before:absolute before:inset-0 before:-translate-x-full before:animate-[shimmer_1.5s_infinite] before:bg-gradient-to-r before:from-transparent before:via-white/50 before:to-transparent ${
        variants[variant] || variants.text
      } ${className}`}
    />
  )
}

export function DishCardSkeleton() {
  return (
    <div className="bg-white rounded-xl border border-slate-200/80 p-4 flex gap-4 items-start animate-pulse">
      <Skeleton variant="thumbnail" className="w-24 h-20" />
      <div className="flex-1 space-y-2">
        <div className="flex items-center gap-2">
          <Skeleton variant="text" className="w-4 h-4 rounded-sm" />
          <Skeleton variant="title" className="w-1/2" />
        </div>
        <Skeleton variant="text" className="w-full" />
        <Skeleton variant="text" className="w-1/4" />
      </div>
    </div>
  )
}

export default Skeleton
