import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Printer, AlertTriangle, Lock } from 'lucide-react'
import api from '../../services/api'

export default function AdminQrPrintPage() {
  const cachedQr = api.getCached('/api/tables/qr/all')?.data
  const cachedTables = cachedQr?.data || []

  const [loading, setLoading] = useState(!cachedQr)
  const [error, setError] = useState(null)
  const [restaurantName, setRestaurantName] = useState(
    cachedQr?.restaurant?.name || 'Demo Cafe'
  )
  const [tables, setTables] = useState(cachedTables)
  const [qrBaseUrlIsSafe, setQrBaseUrlIsSafe] = useState(
    cachedQr ? Boolean(cachedQr.qrBaseUrlIsSafe) : true
  )
  const [qrBaseUrlReason, setQrBaseUrlReason] = useState(cachedQr?.qrBaseUrlReason || null)
  const [baseUrl, setBaseUrl] = useState(cachedQr?.baseUrl || '')

  // Selection state (default: all selected)
  const [selectedIds, setSelectedIds] = useState(
    () => new Set(cachedTables.map((t) => t.id || t._id))
  )

  // QR card size: 'sm' | 'md' | 'lg'
  const [cardSize, setCardSize] = useState('md')

  // Safety confirmation acknowledgment
  const [safetyAcknowledged, setSafetyAcknowledged] = useState(false)

  useEffect(() => {
    const fetchQRs = async () => {
      const hasCached = Boolean(api.getCached('/api/tables/qr/all'))
      try {
        if (!hasCached) setLoading(true)
        setError(null)
        const res = await api.get('/api/tables/qr/all')
        const data = res.data?.data || []
        setTables(data)
        setRestaurantName(res.data?.restaurant?.name || 'Restaurant')
        setQrBaseUrlIsSafe(Boolean(res.data?.qrBaseUrlIsSafe))
        setQrBaseUrlReason(res.data?.qrBaseUrlReason || null)
        setBaseUrl(res.data?.baseUrl || '')
        setSelectedIds((prev) =>
          prev.size > 0 ? prev : new Set(data.map((t) => t.id || t._id))
        )
        setLoading(false)
      } catch (err) {
        console.error('Failed to load QR data:', err)
        if (!hasCached) {
          setError(err.message || 'Unable to load QR codes for printing')
        }
        setLoading(false)
      }
    }

    fetchQRs()
  }, [])

  const toggleSelectTable = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleSelectAll = () => {
    if (selectedIds.size === tables.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(tables.map((t) => t.id || t._id)))
    }
  }

  const handlePrint = () => {
    window.print()
  }

  const filteredTables = tables.filter((t) => selectedIds.has(t.id || t._id))

  // Size styles
  const sizeConfig = {
    sm: {
      gridClass: 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3',
      cardClass: 'p-3 w-44',
      qrClass: 'w-24 h-24',
      titleClass: 'text-sm',
    },
    md: {
      gridClass: 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4',
      cardClass: 'p-4 w-56',
      qrClass: 'w-36 h-36',
      titleClass: 'text-base',
    },
    lg: {
      gridClass: 'grid-cols-1 sm:grid-cols-2 gap-6',
      cardClass: 'p-6 w-72',
      qrClass: 'w-48 h-48',
      titleClass: 'text-lg',
    },
  }

  const currentSize = sizeConfig[cardSize] || sizeConfig.md

  return (
    <div className="space-y-5 pb-12">
      {/* ── Print Stylesheet to Isolate Only QR Cards During Browser Print ── */}
      <style>{`
        @media print {
          @page {
            size: A4;
            margin: 10mm;
          }
          body {
            background: white !important;
            color: black !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          /* Hide all application layout chrome: sidebar, headers, controls */
          header, aside, nav, .no-print, button, a {
            display: none !important;
          }
          .print-container {
            display: flex !important;
            flex-wrap: wrap !important;
            gap: 16px !important;
            justify-content: flex-start !important;
            padding: 0 !important;
            background: transparent !important;
          }
          .qr-print-card {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            border: 2px solid #e2e8f0 !important;
            box-shadow: none !important;
            margin-bottom: 16px !important;
          }
        }
      `}</style>

      {/* ── Top Bar Controls (Hidden in Print) ── */}
      <div className="no-print mb-6">
        <div className="flex items-center gap-2 mb-2 text-xs font-bold text-slate-500">
          <Link to="/admin/setup/tables" className="hover:text-orange-600">
            ← Back to Tables Setup
          </Link>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <Printer className="w-6 h-6 text-orange-600" />
              <span>Print Table QR Cards</span>
            </h1>
            <p className="text-xs text-slate-500 mt-0.5 font-medium">
              A4 print-ready sheets with high-resolution vector QR codes for your dining tables
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Size Selector */}
            <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl p-1 text-xs font-bold">
              <span className="px-2 text-slate-400">Size:</span>
              {(['sm', 'md', 'lg']).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setCardSize(s)}
                  className={`px-2.5 py-1 rounded-lg uppercase transition-colors cursor-pointer ${
                    cardSize === s
                      ? 'bg-orange-500 text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>

            {/* Print Button */}
            <button
              type="button"
              disabled={!qrBaseUrlIsSafe && !safetyAcknowledged}
              onClick={handlePrint}
              className="min-h-[44px] px-5 py-2.5 bg-orange-500 hover:bg-orange-600 disabled:opacity-40 disabled:cursor-not-allowed text-white font-extrabold rounded-xl text-xs transition-all shadow-md flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print Selected Cards ({filteredTables.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── Safety Warning Banner / Safe URL Display ── */}
      {!qrBaseUrlIsSafe ? (
        <div className="no-print mb-6 p-4 bg-rose-50 border-2 border-rose-300 rounded-2xl text-rose-950 text-xs shadow-sm space-y-2">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="flex-1 space-y-1.5">
              <h3 className="font-extrabold text-sm text-rose-900">
                These QR codes will NOT work for real customers. Set PUBLIC_APP_URL to your final website address before printing.
              </h3>
              {qrBaseUrlReason && (
                <p className="text-rose-800 font-medium">
                  <strong>Reason:</strong> {qrBaseUrlReason}
                </p>
              )}
              {baseUrl && (
                <p className="text-rose-800 font-medium">
                  <strong>Current Base URL:</strong> <code className="bg-rose-100 px-1.5 py-0.5 rounded font-mono text-[11px] text-rose-950">{baseUrl}</code>
                </p>
              )}
              <div className="pt-2 flex items-center gap-2">
                <input
                  type="checkbox"
                  id="safetyCheck"
                  checked={safetyAcknowledged}
                  onChange={(e) => setSafetyAcknowledged(e.target.checked)}
                  className="w-4 h-4 rounded text-rose-600 border-rose-300 focus:ring-rose-500 cursor-pointer"
                />
                <label htmlFor="safetyCheck" className="font-bold text-rose-900 cursor-pointer select-none">
                  I understand
                </label>
              </div>
            </div>
          </div>
        </div>
      ) : (
        baseUrl && (
          <div className="no-print mb-4 text-xs text-slate-500 font-medium flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Safe QR base URL in use:</span>
            </span>
            <code className="bg-slate-200/60 px-1.5 py-0.5 rounded font-mono text-[11px] text-slate-700">{baseUrl}</code>
          </div>
        )
      )}

      {/* ── Filter / Table Selection Toolbar (Hidden in Print) ── */}
      <div className="no-print mb-4 p-3 bg-white border border-slate-200 rounded-xl flex items-center justify-between gap-2 flex-wrap text-xs">
        <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={selectedIds.size === tables.length && tables.length > 0}
            onChange={toggleSelectAll}
            className="w-4 h-4 rounded text-orange-500 border-slate-300"
          />
          <span>Select All Tables ({tables.length})</span>
        </label>
        <span className="text-slate-500">
          {selectedIds.size} of {tables.length} selected for print
        </span>
      </div>

      {/* ── PRINT-READY CARD GRID ── */}
      {loading ? (
        <div className="flex-1 flex items-center justify-center py-20">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-3 border-orange-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs font-semibold text-slate-500">Generating QR sheets...</p>
          </div>
        </div>
      ) : error ? (
        <div className="p-6 bg-rose-50 border border-rose-200 rounded-2xl text-center">
          <p className="text-sm font-bold text-rose-800">{error}</p>
        </div>
      ) : (
        <div className="print-container flex flex-wrap gap-4 justify-center sm:justify-start">
          {tables.map((tbl) => {
            const tblId = tbl.id || tbl._id
            const isSelected = selectedIds.has(tblId)
            return (
              <div
                key={tblId}
                className={`${
                  isSelected ? 'qr-print-card' : 'no-print opacity-50'
                } relative bg-white rounded-3xl border-2 ${
                  isSelected ? 'border-slate-200' : 'border-dashed border-slate-300'
                } shadow-sm flex flex-col items-center justify-between text-center transition-all max-w-full ${currentSize.cardClass}`}
              >
                <label
                  className="no-print absolute top-3 right-3 cursor-pointer p-1"
                  title={`Include Table ${tbl.number} in print`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleSelectTable(tblId)}
                    className="w-4 h-4 rounded text-orange-500 border-slate-300 cursor-pointer"
                    aria-label={`Select Table ${tbl.number}`}
                  />
                </label>

                {/* Header / Table Identity */}
                <div className="w-full pb-2 border-b border-slate-100">
                  <span className="text-[10px] font-black uppercase tracking-widest text-orange-600 block">
                    {restaurantName}
                  </span>
                  <h2 className={`font-black text-slate-900 tracking-tight mt-0.5 ${currentSize.titleClass}`}>
                    Table {tbl.number}
                  </h2>
                  {tbl.section && (
                    <span className="text-[10px] text-slate-400 font-medium block">
                      {tbl.section}
                    </span>
                  )}
                </div>

                {/* High-Resolution Vector QR SVG */}
                <div className="my-3 p-2 bg-white rounded-2xl border border-slate-100 flex items-center justify-center">
                  {tbl.qrSvg ? (
                    <div
                      className={`${currentSize.qrClass} flex items-center justify-center`}
                      dangerouslySetInnerHTML={{ __html: tbl.qrSvg }}
                    />
                  ) : (
                    <img
                      src={tbl.qrCode}
                      alt={`QR Table ${tbl.number}`}
                      className={`${currentSize.qrClass} object-contain`}
                    />
                  )}
                </div>

                {/* Instructions */}
                <div className="w-full pt-2 border-t border-slate-100">
                  <p className="text-[11px] font-extrabold text-slate-800 leading-tight">
                    Scan to view menu & order
                  </p>
                  <span className="text-[8px] font-bold uppercase tracking-wider text-slate-400 mt-2 block">
                    Powered by TableTap
                  </span>
                </div>
              </div>
            )
          })}

          {tables.length === 0 && (
            <div className="p-12 text-center text-xs text-slate-400 w-full">
              No tables found yet. Add tables in Tables Setup first.
            </div>
          )}
        </div>
      )}
    </div>
  )
}
