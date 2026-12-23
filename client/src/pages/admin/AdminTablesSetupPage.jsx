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
    searchParams.get('view') === 'list' ? 'list' : 'qr'
  )

  const switchView = (next) => {
    setActiveView(next)
    setSearchParams(next === 'list' ? { view: 'list' } : {}, { replace: true })
  }

  const [tables, setTables] = useState(
    () => api.getCached('/api/tables')?.data?.data || []
  )
  const [qrMap, setQrMap] = useState(() => {
    const cached = api.getCached('/api/tables/qr/all')?.data?.data || []
    const m = {}
    cached.forEach((q) => {
      m[String(q.number)] = q
    })
    return m
  })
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
      const [res, qrRes] = await Promise.all([
        api.get('/api/tables'),
        api.get('/api/tables/qr/all').catch(() => null),
      ])
      setTables(res.data?.data || [])
      if (qrRes?.data?.data) {
        const m = {}
        qrRes.data.data.forEach((q) => {
          m[String(q.number)] = q
        })
        setQrMap(m)
      }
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

  const formatTableCode = (num) => {
    const s = String(num ?? '').trim()
    return /^\d+$/.test(s) && s.length === 1 ? `T-0${s}` : `T-${s}`
  }

  const handleDownloadQr = (tbl) => {
    const qr = qrMap[String(tbl.number)]
    if (!qr) {
      toastError('QR code is still loading. Try again in a moment.')
      return
    }
    const a = document.createElement('a')
    if (qr.qrCode) {
      a.href = qr.qrCode
      a.download = `table-${tbl.number}-qr.png`
    } else if (qr.qrSvg) {
      const blob = new Blob([qr.qrSvg], { type: 'image/svg+xml;charset=utf-8' })
      a.href = URL.createObjectURL(blob)
      a.download = `table-${tbl.number}-qr.svg`
    } else {
      toastError('QR image unavailable')
      return
    }
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    toastSuccess(`Downloaded QR for Table ${tbl.number}`)
  }

  return (
    <div className="space-y-5 pb-12">
      {/* Top Header: Tables & QR + count pill | Print QR Sheet + Add Table */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <h2 className="text-lg sm:text-xl font-semibold text-[#021024] tracking-tight truncate">
            Tables &amp; QR
          </h2>
          <span className="px-2.5 py-0.5 rounded-[4px] border border-[#C5DCF0] bg-white text-[11px] font-semibold text-[#335682] tabular-nums shrink-0">
            {tables.length} {tables.length === 1 ? 'table' : 'tables'}
          </span>
        </div>

        {isOwnerOrManager && (
          <div className="flex items-center gap-2 shrink-0" ref={headerMenuRef}>
            <Button
              variant="secondary"
              size="sm"
              icon={activeView === 'list' ? QrCode : Layers}
              onClick={() => switchView(activeView === 'list' ? 'qr' : 'list')}
            >
              {activeView === 'list' ? 'Back to QR Grid' : 'See Tables'}
            </Button>

            <Button
              variant="primary"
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
                      window.print()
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

      {/* Main Content: Tables List OR 4-Column QR Card Grid */}
      {loading ? (
        <div className="bg-white rounded-[8px] border border-[#C5DCF0] p-16 flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="w-7 h-7 border-2 border-[#052659] border-t-transparent rounded-full animate-spin" />
            <p className="text-xs font-semibold text-[#5483B3]">Loading tables...</p>
          </div>
        </div>
      ) : error ? (
        <div className="bg-white rounded-[8px] border border-[#C5DCF0] p-8 text-center">
          <p className="text-sm font-bold text-[#B91C1C]">{error}</p>
          <Button variant="primary" size="sm" onClick={() => fetchTables()} className="mt-4">
            Retry
          </Button>
        </div>
      ) : activeView === 'list' ? (
        <div className="bg-white border border-[#C5DCF0] rounded-[8px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#E6F2FC] border-b border-[#C5DCF0] text-[11px] font-semibold uppercase tracking-wider text-[#335682]">
                  <th className="px-4 py-3">Table</th>
                  <th className="px-4 py-3">Label</th>
                  <th className="px-4 py-3">Section</th>
                  <th className="px-4 py-3">QR Route</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C5DCF0]/60 text-xs">
                {tables.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-[#5483B3]">
                      No tables created yet. Click &ldquo;+ Add Table&rdquo; to begin.
                    </td>
                  </tr>
                ) : (
                  tables.map((tbl) => {
                    const isActive = tbl.isActive !== false
                    return (
                      <tr key={tbl._id} className="hover:bg-[#F2F7FC] transition-colors">
                        <td className="px-4 py-3 font-mono font-semibold text-[#021024]">
                          {formatTableCode(tbl.number)}
                        </td>
                        <td className="px-4 py-3 font-semibold text-[#021024]">
                          {tbl.label || `Table ${tbl.number}`}
                        </td>
                        <td className="px-4 py-3 text-[#335682]">
                          {tbl.section || 'Main Dining'}
                        </td>
                        <td className="px-4 py-3 font-mono text-[#5483B3]">
                          /t/{String(tbl.number).padStart(2, '0')}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded-[4px] text-[10px] font-semibold ${
                              isActive
                                ? 'bg-[#ECFDF3] text-[#15803D]'
                                : 'bg-[#FEF2F2] text-[#B91C1C]'
                            }`}
                          >
                            {isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDownloadQr(tbl)}
                              className="px-2.5 h-8 rounded-[6px] border border-[#C5DCF0] bg-white hover:bg-[#E6F2FC] text-[#021024] text-[11px] font-semibold cursor-pointer"
                            >
                              Download QR
                            </button>
                            {isOwnerOrManager && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingTable(tbl)
                                    setEditFormData({
                                      label: tbl.label || `Table ${tbl.number}`,
                                      section: tbl.section || 'Main Dining Hall',
                                    })
                                    setEditError(null)
                                    setEditModalOpen(true)
                                  }}
                                  title="Edit Table"
                                  className="w-8 h-8 rounded-[6px] border border-[#C5DCF0] bg-white hover:bg-[#E6F2FC] text-[#335682] flex items-center justify-center cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteTable(tbl)}
                                  title="Delete Table"
                                  className="w-8 h-8 rounded-[6px] border border-[#C5DCF0] bg-white hover:bg-[#FEF2F2] text-[#B91C1C] flex items-center justify-center cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                                </button>
                              </>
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
      ) : (
        <div className="space-y-4">
          {tables.length === 0 ? (
            <div className="bg-white border border-[#C5DCF0] rounded-[8px] p-12 text-center">
              <QrCode className="w-8 h-8 text-[#5483B3] mx-auto mb-2.5" strokeWidth={1.75} />
              <p className="text-sm font-semibold text-[#021024]">No tables yet</p>
              <p className="text-xs text-[#5483B3] mt-1">Click "+ Add Table" to create your first dining table QR code.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {tables.map((tbl) => {
                const qr = qrMap[String(tbl.number)]
                const isActive = tbl.isActive !== false
                return (
                  <div
                    key={tbl._id}
                    className="bg-white border border-[#C5DCF0] rounded-[8px] p-4 flex flex-col gap-3 transition-colors hover:border-[#5483B3]"
                  >
                    {/* Top Row: Table Code + Status Pill */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-semibold text-[#021024] tabular-nums">
                        {formatTableCode(tbl.number)}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-[4px] text-[10px] font-semibold ${
                          isActive
                            ? 'bg-[#ECFDF3] text-[#15803D]'
                            : 'bg-[#FEF2F2] text-[#B91C1C]'
                        }`}
                      >
                        {isActive ? 'QR Active' : 'Inactive'}
                      </span>
                    </div>

                    {/* Center Inset Ice QR Box */}
                    <div className="w-full h-36 rounded-[6px] bg-[#E6F2FC] flex items-center justify-center p-3 overflow-hidden">
                      {qr?.qrSvg ? (
                        <div
                          className="w-24 h-24 bg-white p-1.5 rounded-[4px] border border-[#C5DCF0] flex items-center justify-center [&>svg]:w-full [&>svg]:h-full"
                          dangerouslySetInnerHTML={{ __html: qr.qrSvg }}
                        />
                      ) : qr?.qrCode ? (
                        <img
                          src={qr.qrCode}
                          alt={`QR Table ${tbl.number}`}
                          className="w-24 h-24 bg-white p-1.5 rounded-[4px] border border-[#C5DCF0] object-contain"
                        />
                      ) : (
                        <QrCode className="w-12 h-12 text-[#021024]" strokeWidth={1.5} />
                      )}
                    </div>

                    {/* Meta Row: Section & Route Slug */}
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-[#5483B3] truncate">
                        {tbl.section || 'Main Dining'}
                      </span>
                      <span className="font-mono text-[#021024] font-medium shrink-0">
                        /t/{String(tbl.number).padStart(2, '0')}
                      </span>
                    </div>

                    {/* Bottom Action Row: Download QR + Edit Pencil */}
                    <div className="flex items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => handleDownloadQr(tbl)}
                        className="flex-1 h-9 rounded-[6px] border border-[#C5DCF0] bg-white hover:bg-[#E6F2FC] text-[#021024] text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Download QR
                      </button>
                      {isOwnerOrManager && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTable(tbl)
                            setEditFormData({
                              label: tbl.label || `Table ${tbl.number}`,
                              section: tbl.section || 'Main Dining Hall',
                            })
                            setEditError(null)
                            setEditModalOpen(true)
                          }}
                          title="Edit Table"
                          aria-label={`Edit Table ${tbl.number}`}
                          className="w-9 h-9 rounded-[6px] border border-[#C5DCF0] bg-white hover:bg-[#E6F2FC] text-[#335682] hover:text-[#021024] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                        >
                          <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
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
