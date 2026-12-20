import React from 'react'
import { Link } from 'react-router-dom'

export default function PlaceholderPage({ title, description }) {
  return (
    <div className="min-h-screen bg-[#0d0d0d] text-white flex flex-col items-center justify-center gap-6 px-4">
      <div className="font-display font-bold text-4xl">
        Table<span className="text-orange-400">Tap</span>
      </div>
      <h1 className="text-2xl font-semibold text-white/80">{title}</h1>
      <p className="text-white/40 text-center max-w-sm">{description}</p>
      <Link
        to="/"
        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-6 py-3 text-sm font-semibold text-white hover:bg-orange-400 transition-colors"
      >
        ← Back to Home
      </Link>
    </div>
  )
}
