import React from 'react'

export default function Spinner({ size = 'md', className = '' }) {
  const sizeMap = {
    xs: 'w-3.5 h-3.5 border-2',
    sm: 'w-4 h-4 border-2',
    md: 'w-5 h-5 border-2',
    lg: 'w-7 h-7 border-[3px]',
    xl: 'w-10 h-10 border-4',
  }
  const dims = sizeMap[size] || sizeMap.md

  return (
    <div
      role="status"
      aria-label="Loading"
      className={`inline-block ${dims} border-current border-t-transparent rounded-full animate-spin ${className}`}
    >
      <span className="sr-only">Loading...</span>
    </div>
  )
}
