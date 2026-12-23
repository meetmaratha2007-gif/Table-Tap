import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import AdminQrPrintPage from './AdminQrPrintPage'
import {
  Printer,
  RefreshCw,
  Plus,
  Layers,
  ExternalLink,
  Pencil,
  Trash2,
  Search,
  QrCode,
  Power,
  MoreHorizontal,
  MoreVertical,
} from 'lucide-react'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/ui/Toast'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Modal from '../../components/ui/Modal'

export default function AdminTablesSetupPage() {
  const { user } = useAuth()
  const { success: toastSuccess, error: toastError } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const isOwnerOrManager = ['owner', 'manager'].includes(user?.role)

  const [activeView, setActiveView] = useState(() =>
    searchParams.get('view') === 'qr' ? 'qr' : 'tables'
  )

  const switchView = (next) => {
    setActiveView(next)
    setSearchParams(next === 'qr' ? { view: 'qr' } : {}, { replace: true })
  }

  const [tables, setTables] = useState(
    () => api.getCached('/api/tables')?.data?.data || []
  )
  const [loading, setLoading] = useState(() => !api.getCached('/api/tables'))
  const [error, setError] = useState(null)

  // Filters & clean overflow menus
  const [searchQuery, setSearchQuery] = useState('')
  const [sectionFilter, setSectionFilter] = useState('all')
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false)
  const [openRowMenuId, setOpenRowMenuId] = useState(null)
  const headerMenuRef = useRef(null)

  useEffect(() => {
    const closeMenus = (e) => {
      if (headerMenuRef.current && !headerMenuRef.current.contains(e.target)) {
        setHeaderMenuOpen(false)
      }
      if (!e.target.closest?.('[data-row-menu]')) {
        setOpenRowMenuId(null)
      }
    }
    document.addEventListener('mousedown', closeMenus)
    return () => document.removeEventListener('mousedown', closeMenus)
  }, [])

  // Modals state
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [addFormData, setAddFormData] = useState({
    number: '',
    label: '',
    section: 'Main Dining Hall',
  })
  const [addSubmitting, setAddSubmitting] = useState(false)
  const [addError, setAddError] = useState(null)

  const [bulkModalOpen, setBulkModalOpen] = useState(false)
  const [bulkFormData, setBulkFormData] = useState({
    count: '5',
    startNumber: '1',
    section: 'Main Dining Hall',
  })
  const [bulkSubmitting, setBulkSubmitting] = useState(false)
  const [bulkError, setBulkError] = useState(null)

  const [editModalOpen, setEditModalOpen] = useState(false)
  const [editingTable, setEditingTable] = useState(null)
  const [editFormData, setEditFormData] = useState({ label: '', section: '' })
  const [editSubmitting, setEditSubmitting] = useState(false)
  const [editError, setEditError] = useState(null)

  const [confirmDialog, setConfirmDialog] = useState(null)

  const fetchTables = useCallback(async ({ silent = false } = {}) => {
    const hasCached = Boolean(api.getCached('/api/tables'))
    try {
      if (!silent && !hasCached) setLoading(true)
      setError(null)
      const res = await api.get('/api/tables')
      setTables(res.data?.data || [])
      setLoading(false)
    } catch (err) {
      console.error('Failed to load tables:', err)
      if (!hasCached && !silent) {
        setError(err.message || 'Unable to load tables')
      }
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchTables({ silent: Boolean(api.getCached('/api/tables')) })
  }, [fetchTables])

  // Derived sections & counts
  const sections = useMemo(() => {
    const set = new Set()
    for (const t of tables) {
      if (t.section) set.add(t.section)
    }
    return Array.from(set)
  }, [tables])

  const activeCount = useMemo(
    () => tables.filter((t) => t.isActive !== false).length,
    [tables]
  )

  const filteredTables = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return tables.filter((t) => {
      const matchSection =
        sectionFilter === 'all' || (t.section || 'Main Dining Hall') === sectionFilter
      const matchQuery =
        !q ||
        String(t.number).toLowerCase().includes(q) ||
        (t.label || '').toLowerCase().includes(q) ||
        (t.section || '').toLowerCase().includes(q)
      return matchSection && matchQuery
    })
  }, [tables, searchQuery, sectionFilter])

  // Single Add
  const handleAddTable = async (e) => {
    e.preventDefault()
    if (!addFormData.number.trim()) {
      setAddError('Table number is required')
      return
    }
    try {
      setAddSubmitting(true)
      setAddError(null)
      await api.post('/api/tables', {
        number: addFormData.number.trim(),
        label: addFormData.label.trim() || `Table ${addFormData.number.trim()}`,
        section: addFormData.section.trim(),
      })
      toastSuccess(`Table #${addFormData.number.trim()} created`)
      setAddModalOpen(false)
      setAddFormData({ number: '', label: '', section: 'Main Dining Hall' })
      fetchTables({ silent: true })
    } catch (err) {
      setAddError(err.message || 'Failed to create table')
    } finally {
      setAddSubmitting(false)
    }
  }

  // Bulk Add
  const handleBulkAdd = async (e) => {
    e.preventDefault()
    const countNum = parseInt(bulkFormData.count, 10)
    if (isNaN(countNum) || countNum < 1 || countNum > 100) {
      setBulkError('Count must be between 1 and 100')
      return
    }
    try {
      setBulkSubmitting(true)
      setBulkError(null)
      const res = await api.post('/api/tables/bulk', {
        count: countNum,
        startNumber: parseInt(bulkFormData.startNumber, 10) || 1,
        section: bulkFormData.section.trim(),
      })
      toastSuccess(res.data?.message || 'Bulk tables created')
      setBulkModalOpen(false)
      fetchTables({ silent: true })
    } catch (err) {
      setBulkError(err.message || 'Failed to bulk create tables')
    } finally {
      setBulkSubmitting(false)
    }
  }

  // Edit Table
  const openEdit = (table) => {
    setEditingTable(table)
    setEditFormData({ label: table.label || '', section: table.section || '' })
    setEditError(null)
    setEditModalOpen(true)
  }

  const handleEditTable = async (e) => {
    e.preventDefault()
    try {
      setEditSubmitting(true)
      setEditError(null)
      await api.patch(`/api/tables/${editingTable.id || editingTable._id}`, {
        label: editFormData.label.trim(),
        section: editFormData.section.trim(),
      })
      toastSuccess(`Table #${editingTable.number} updated`)
      setEditModalOpen(false)
      fetchTables({ silent: true })
    } catch (err) {
      setEditError(err.message || 'Failed to update table')
    } finally {
      setEditSubmitting(false)
    }
  }

  // Toggle Active
  const handleToggleActive = async (table) => {
    try {
      const nextActive = !table.isActive
      await api.patch(`/api/tables/${table.id || table._id}`, { isActive: nextActive })
      setTables((prev) =>
        prev.map((t) =>
          (t.id || t._id) === (table.id || table._id) ? { ...t, isActive: nextActive } : t
        )
      )
      toastSuccess(`Table #${table.number} ${nextActive ? 'activated' : 'deactivated'}`)
    } catch (err) {
      toastError(err.message || 'Failed to update table status')
    }
  }

  // Delete Table
  const handleDeleteTable = (table) => {
    setConfirmDialog({
      title: `Delete Table #${table.number}?`,
      message: `Are you sure you want to permanently remove Table #${table.number}? If guests have an active session on this table, deactivate it instead.`,
      confirmText: 'Delete Table',
      onConfirm: async () => {
        try {
          await api.delete(`/api/tables/${table.id || table._id}`)
          toastSuccess(`Table #${table.number} deleted`)
          setTables((prev) => prev.filter((t) => (t.id || t._id) !== (table.id || table._id)))
          setConfirmDialog(null)
        } catch (err) {
          const msg = err.message || ''
          if (msg.includes('open') || msg.includes('session') || msg.includes('customer session')) {
            toastError('Cannot delete table with open session. Deactivate it instead.')
          } else {
            toastError(msg || 'Failed to delete table')
          }
          setConfirmDialog(null)
        }
      },
    })
  }

  // Regenerate Single QR
  const handleRotateQR = (table) => {
    setConfirmDialog({
      title: `Regenerate QR for Table #${table.number}?`,
      message:
        'Printed QR codes for this table will stop working immediately. Guests scanning old printed cards will be blocked.',
      confirmText: 'Regenerate QR',
      onConfirm: async () => {
        try {
          const res = await api.post(`/api/tables/${table.id || table._id}/qr/rotate`)
          toastSuccess(`QR rotated for Table #${table.number}`)
          setTables((prev) =>
            prev.map((t) =>
              (t.id || t._id) === (table.id || table._id)
                ? {
                    ...t,
                    qrTokenRotatedAt: new Date().toISOString(),
                    qrUrl: res.data?.table?.qrUrl || t.qrUrl,
                  }
                : t
            )
          )
          setConfirmDialog(null)
        } catch (err) {
          toastError(err.message || 'Failed to rotate QR')
          setConfirmDialog(null)
        }
      },
    })
  }

  // Regenerate ALL QRs
  const handleRotateAll = () => {
    setConfirmDialog({
      title: 'Regenerate All QR Codes?',
      message:
        'All existing printed QR codes across your entire restaurant will stop working immediately. You will need to print and place new QR cards for every table.',
      confirmText: 'Regenerate All',
      onConfirm: async () => {
        try {
          await api.post('/api/tables/qr/rotate-all')
          toastSuccess('All QR codes regenerated')
          fetchTables({ silent: true })
          setConfirmDialog(null)
        } catch (err) {
          toastError(err.message || 'Failed to rotate all QR codes')
          setConfirmDialog(null)
        }
      },
    })
  }

  return (
    <div className="space-y-8 pb-12">
      {/* Top Header: Single Headline, Single Edge, One Primary CTA */}
      <div className="flex items-center justify-between gap-2.5 sm:gap-4">
        <h2 className="text-lg sm:text-2xl font-bold text-slate-900 tracking-tight truncate">
          Tables & QR Setup
        </h2>

        {isOwnerOrManager && (
          <div className="flex items-center gap-2 shrink-0" ref={headerMenuRef}>
            <Button
              variant={activeView === 'qr' ? 'primary' : 'secondary'}
              size="sm"
              icon={Printer}
              onClick={() => switchView(activeView === 'qr' ? 'tables' : 'qr')}
            >
              {activeView === 'qr' ? 'Back to Tables' : 'Print QR'}
            </Button>

            <Button
              variant={activeView === 'tables' ? 'primary' : 'secondary'}
              size="sm"
              icon={Plus}
              onClick={() => {
                setAddError(null)
                setAddModalOpen(true)
              }}
            >
              Add Table
            </Button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setHeaderMenuOpen((v) => !v)}
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                aria-label="More table actions"
                aria-expanded={headerMenuOpen}
              >
                <MoreVertical className="w-4 h-4" />
              </button>

              {headerMenuOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white border border-slate-200 rounded-xl shadow-modal py-1.5 z-40">
                  <button
                    type="button"
                    onClick={() => {
                      setHeaderMenuOpen(false)
                      switchView('qr')
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer text-left"
                  >
                    <Printer className="w-3.5 h-3.5 text-slate-400" />
                    <span>Print QR Cards</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setHeaderMenuOpen(false)
                      setBulkError(null)
                      setBulkModalOpen(true)
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer text-left"
                  >
                    <Layers className="w-3.5 h-3.5 text-slate-400" />
                    <span>Bulk Add Tables</span>
                  </button>
                  <div className="my-1 border-t border-slate-100" />
                  <button
                    type="button"
                    onClick={() => {
                      setHeaderMenuOpen(false)
                      handleRotateAll()
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer text-left"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Regenerate All QRs</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Main Table Card */}
      {activeView === 'qr' ? (
        <AdminQrPrintPage onBack={() => switchView('tables')} />
      ) : loading ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-16 flex items-center justify-center shadow-card">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-3 border-orange-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs font-semibold text-slate-500">Loading tables...</p>
          </div>
        </div>
      ) : error ? (
        <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center shadow-card">
          <p className="text-sm font-bold text-rose-700">{error}</p>
          <Button variant="primary" size="sm" onClick={() => fetchTables()} className="mt-4">
            Retry
          </Button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-card">
          {/* Card Toolbar: Clean Summary + Search + Section Filter */}
          <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-xs text-slate-500 font-medium">
              <span>
                <strong className="text-slate-900 font-bold tabular-nums">{tables.length}</strong>{' '}
                {tables.length === 1 ? 'table' : 'tables'}
              </span>
              <span className="text-slate-300">·</span>
              <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span className="tabular-nums">{activeCount} active</span>
              </span>
              {tables.length - activeCount > 0 && (
                <>
                  <span className="text-slate-300">·</span>
                  <span className="tabular-nums">{tables.length - activeCount} inactive</span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              {sections.length > 1 && (
                <select
                  value={sectionFilter}
                  onChange={(e) => setSectionFilter(e.target.value)}
                  className="h-9 px-3 rounded-lg border border-slate-200 bg-transparent text-xs font-medium text-slate-700 focus:outline-none focus:border-orange-500"
                  aria-label="Filter by section"
                >
                  <option value="all">All Sections</option>
                  {sections.map((sec) => (
                    <option key={sec} value={sec}>
                      {sec}
                    </option>
                  ))}
                </select>
              )}

              <div className="relative flex-1 sm:flex-initial">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search table or section..."
                  className="h-9 pl-8 pr-3 w-full sm:w-56 rounded-lg border border-slate-200 bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-500"
                />
              </div>
            </div>
          </div>

          {/* Mobile Card List (Zero Horizontal Scroll or Clipped Menus) */}
          <div className="md:hidden divide-y divide-slate-100">
            {filteredTables.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500">
                No tables match your filter.
              </div>
            ) : (
              filteredTables.map((tbl) => {
                const isActive = tbl.isActive !== false
                return (
                  <div key={tbl.id || tbl._id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-black text-base text-slate-900 tabular-nums">
                            #{tbl.number}
                          </span>
                          <span className="font-semibold text-sm text-slate-800 truncate">
                            {tbl.label || `Table ${tbl.number}`}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {tbl.section || 'Main Dining Hall'} •{' '}
                          {tbl.qrTokenRotatedAt
                            ? `Rotated ${new Date(tbl.qrTokenRotatedAt).toLocaleDateString([], {
                                month: 'short',
                                day: 'numeric',
                              })}`
                            : 'Initial QR'}
                        </p>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-semibold shrink-0 ${
                          isActive ? 'text-emerald-700' : 'text-slate-400'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isActive ? 'bg-emerald-500' : 'bg-slate-400'
                          }`}
                        />
                        {isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {tbl.qrUrl && (
                        <a
                          href={tbl.qrUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Open</span>
                        </a>
                      )}
                      {isOwnerOrManager && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEdit(tbl)}
                            className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-semibold text-xs cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRotateQR(tbl)}
                            className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-semibold text-xs cursor-pointer"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                            <span>Rotate QR</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(tbl)}
                            className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-semibold text-xs cursor-pointer"
                          >
                            <Power className="w-3.5 h-3.5" />
                            <span>{isActive ? 'Disable' : 'Enable'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTable(tbl)}
                            className="inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 font-semibold text-xs cursor-pointer ml-auto"
                            aria-label={`Delete Table ${tbl.number}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )
              })
            )}
          </div>

          {/* Desktop Data Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/70 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-6 w-20">Table</th>
                  <th className="py-3 px-4">Label</th>
                  <th className="py-3 px-4">Section</th>
                  <th className="py-3 px-4 w-28">Status</th>
                  <th className="py-3 px-4 w-40">QR Rotated</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredTables.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-xs text-slate-500">
                      No tables match your filter.
                    </td>
                  </tr>
                ) : (
                  filteredTables.map((tbl, idx) => {
                    const isActive = tbl.isActive !== false
                    const openUpward = filteredTables.length > 3 && idx >= filteredTables.length - 2
                    return (
                      <tr
                        key={tbl.id || tbl._id}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="py-3.5 px-6 align-middle font-bold text-slate-900 text-xs sm:text-sm tabular-nums">
                          #{tbl.number}
                        </td>

                        <td className="py-3.5 px-4 align-middle font-medium text-slate-800 text-xs sm:text-sm">
                          {tbl.label || `Table ${tbl.number}`}
                        </td>

                        <td className="py-3.5 px-4 align-middle text-slate-600 text-xs sm:text-sm">
                          {tbl.section || 'Main Dining Hall'}
                        </td>

                        <td className="py-3.5 px-4 align-middle">
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                              isActive ? 'text-emerald-700' : 'text-slate-400'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                isActive ? 'bg-emerald-500' : 'bg-slate-400'
                              }`}
                            />
                            <span>{isActive ? 'Active' : 'Inactive'}</span>
                          </span>
                        </td>

                        <td className="py-3.5 px-4 align-middle text-slate-500 text-xs tabular-nums">
                          {tbl.qrTokenRotatedAt
                            ? new Date(tbl.qrTokenRotatedAt).toLocaleDateString([], {
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : 'Initial'}
                        </td>

                        <td className="py-4 px-6 align-middle">
                          <div className="flex items-center justify-end gap-1 whitespace-nowrap">
                            {tbl.qrUrl && (
                              <a
                                href={tbl.qrUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg hover:bg-slate-100 text-slate-600 hover:text-slate-900 font-medium text-xs transition-colors"
                                title="Open customer menu"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span>Open</span>
                              </a>
                            )}

                            {isOwnerOrManager && (
                              <div className="relative" data-row-menu>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const rowId = tbl.id || tbl._id
                                    setOpenRowMenuId((prev) => (prev === rowId ? null : rowId))
                                  }}
                                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-900 transition-colors cursor-pointer"
                                  aria-label={`Actions for Table ${tbl.number}`}
                                >
                                  <MoreHorizontal className="w-4 h-4" />
                                </button>

                                {openRowMenuId === (tbl.id || tbl._id) && (
                                  <div
                                    className={`absolute right-0 w-44 bg-white border border-slate-200 rounded-xl shadow-modal py-1.5 z-40 text-left ${
                                      openUpward ? 'bottom-full mb-1' : 'mt-1'
                                    }`}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenRowMenuId(null)
                                        openEdit(tbl)
                                      }}
                                      className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                                    >
                                      <Pencil className="w-3.5 h-3.5 text-slate-400" />
                                      <span>Edit Table</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenRowMenuId(null)
                                        handleRotateQR(tbl)
                                      }}
                                      className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                                    >
                                      <QrCode className="w-3.5 h-3.5 text-slate-400" />
                                      <span>Rotate QR</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenRowMenuId(null)
                                        handleToggleActive(tbl)
                                      }}
                                      className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                                    >
                                      <Power className="w-3.5 h-3.5 text-slate-400" />
                                      <span>{isActive ? 'Disable Table' : 'Enable Table'}</span>
                                    </button>
                                    <div className="my-1 border-t border-slate-100" />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenRowMenuId(null)
                                        handleDeleteTable(tbl)
                                      }}
                                      className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      <span>Delete Table</span>
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Table Modal */}
      <Modal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add Single Table"
        size="sm"
      >
        {addError && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium">
            {addError}
          </div>
        )}
        <form onSubmit={handleAddTable} className="space-y-4">
          <Input
            label="Table Number"
            required
            value={addFormData.number}
            onChange={(e) => setAddFormData({ ...addFormData, number: e.target.value })}
            placeholder="e.g. 11, T1"
          />
          <Input
            label="Label (Optional)"
            value={addFormData.label}
            onChange={(e) => setAddFormData({ ...addFormData, label: e.target.value })}
            placeholder="e.g. Window Corner Table"
          />
          <Input
            label="Section"
            value={addFormData.section}
            onChange={(e) => setAddFormData({ ...addFormData, section: e.target.value })}
            placeholder="e.g. Main Dining Hall, Terrace"
          />
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="secondary" size="sm" onClick={() => setAddModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" loading={addSubmitting}>
              Create Table
            </Button>
          </div>
        </form>
      </Modal>

      {/* Bulk Add Modal */}
      <Modal
        isOpen={bulkModalOpen}
        onClose={() => setBulkModalOpen(false)}
        title="Bulk Create Tables"
        size="sm"
      >
        {bulkError && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium">
            {bulkError}
          </div>
        )}
        <form onSubmit={handleBulkAdd} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Count (1-100)"
              type="number"
              min="1"
              max="100"
              required
              value={bulkFormData.count}
              onChange={(e) => setBulkFormData({ ...bulkFormData, count: e.target.value })}
            />
            <Input
              label="Start Number"
              type="number"
              min="1"
              required
              value={bulkFormData.startNumber}
              onChange={(e) => setBulkFormData({ ...bulkFormData, startNumber: e.target.value })}
            />
          </div>
          <Input
            label="Section"
            value={bulkFormData.section}
            onChange={(e) => setBulkFormData({ ...bulkFormData, section: e.target.value })}
            placeholder="e.g. Main Dining Hall"
          />
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="secondary" size="sm" onClick={() => setBulkModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" loading={bulkSubmitting}>
              Generate Tables
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Table Modal */}
      <Modal
        isOpen={editModalOpen && Boolean(editingTable)}
        onClose={() => setEditModalOpen(false)}
        title={editingTable ? `Edit Table #${editingTable.number}` : 'Edit Table'}
        size="sm"
      >
        {editError && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium">
            {editError}
          </div>
        )}
        <form onSubmit={handleEditTable} className="space-y-4">
          <Input
            label="Label"
            value={editFormData.label}
            onChange={(e) => setEditFormData({ ...editFormData, label: e.target.value })}
          />
          <Input
            label="Section"
            value={editFormData.section}
            onChange={(e) => setEditFormData({ ...editFormData, section: e.target.value })}
          />
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="secondary" size="sm" onClick={() => setEditModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" loading={editSubmitting}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* Confirm Dialog Modal */}
      <Modal
        isOpen={Boolean(confirmDialog)}
        onClose={() => setConfirmDialog(null)}
        title={confirmDialog?.title || 'Confirm Action'}
        size="sm"
      >
        <p className="text-xs sm:text-sm text-slate-600 mb-5 leading-relaxed">
          {confirmDialog?.message}
        </p>
        <div className="flex items-center justify-end gap-2">
          <Button variant="secondary" size="sm" onClick={() => setConfirmDialog(null)}>
            Cancel
          </Button>
          <Button variant="danger" size="sm" onClick={confirmDialog?.onConfirm}>
            {confirmDialog?.confirmText || 'Confirm'}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
