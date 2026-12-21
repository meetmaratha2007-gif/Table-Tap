import React, { useState, useEffect, useCallback } from 'react'
import {
  FileSpreadsheet,
  IndianRupee,
  Receipt,
  Percent,
  Smartphone,
  CreditCard,
  Banknote,
  Landmark,
  Download,
  RefreshCw,
  ExternalLink,
  CloudUpload,
  Check,
  Copy,
  Settings2,
} from 'lucide-react'
import api from '../../services/api'
import { useSocket } from '../../context/SocketContext'
import { useToast } from '../../components/ui/Toast'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import SegmentedControl from '../../components/ui/SegmentedControl'
import ErrorState from '../../components/ui/ErrorState'
import EmptyState from '../../components/ui/EmptyState'

const DEFAULT_SHEET_ID = '1BYTgY2gaCS69w_NJvQgUV2MwepA2lE8xLubx0w8m5zA'

function extractSheetIdFromInput(input) {
  const raw = String(input || '').trim()
  if (!raw) return ''
  const match = raw.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]{15,})/i)
  if (match?.[1]) return match[1]
  if (/^[a-zA-Z0-9-_]{15,120}$/.test(raw)) return raw
  return ''
}

function toSheetUrl(idOrUrl) {
  const id = extractSheetIdFromInput(idOrUrl) || DEFAULT_SHEET_ID
  return `https://docs.google.com/spreadsheets/d/${id}/edit`
}

function isValidAppsScriptUrl(url) {
  const raw = String(url || '').trim()
  if (!raw) return false
  return /^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_-]+\/exec(\?.*)?$/i.test(raw)
}

function formatINR(value) {
  const num = Number(value) || 0
  return num.toLocaleString('en-IN', {
    minimumFractionDigits: Number.isInteger(num) ? 0 : 2,
    maximumFractionDigits: 2,
  })
}

const METHOD_META = {
  upi: {
    icon: Smartphone,
    barColor: 'bg-orange-500',
    badgeBg: 'bg-orange-50 text-orange-700 border-orange-200',
    iconBg: 'bg-orange-50 text-orange-600',
  },
  card: {
    icon: CreditCard,
    barColor: 'bg-sky-500',
    badgeBg: 'bg-sky-50 text-sky-700 border-sky-200',
    iconBg: 'bg-sky-50 text-sky-600',
  },
  cash: {
    icon: Banknote,
    barColor: 'bg-emerald-500',
    badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    iconBg: 'bg-emerald-50 text-emerald-600',
  },
  bank_transfer: {
    icon: Landmark,
    barColor: 'bg-amber-500',
    badgeBg: 'bg-amber-50 text-amber-700 border-amber-200',
    iconBg: 'bg-amber-50 text-amber-600',
  },
}

export default function AdminReportsPage() {
  const { subscribe } = useSocket()
  const { success: toastSuccess, error: toastError } = useToast()

  const [range, setRange] = useState('today')
  const [report, setReport] = useState(
    () => api.getCached('/api/reports/detailed?range=today')?.data || null
  )
  const [loading, setLoading] = useState(
    () => !api.getCached('/api/reports/detailed?range=today')
  )
  const [error, setError] = useState(null)
  const [exporting, setExporting] = useState(false)

  // Separate Google Sheets Live Sync state (independent from CSV export)
  const [sheetSettings, setSheetSettings] = useState(() => {
    const cached = api.getCached('/api/restaurant/me')?.data?.restaurant?.settings
    const id = cached?.googleSheetsId || DEFAULT_SHEET_ID
    return {
      googleSheetsId: id,
      googleSheetsLinkInput: cached?.googleSheetsUrl || toSheetUrl(id),
      googleSheetsWebhookUrl: cached?.googleSheetsWebhookUrl || '',
      googleSheetsAutoSync: cached?.googleSheetsAutoSync !== false,
      googleSheetsLastSyncedAt: cached?.googleSheetsLastSyncedAt || null,
      googleSheetsBridgeReady: Boolean(cached?.googleSheetsBridgeReady),
      googleSheetsServiceAccountEmail: cached?.googleSheetsServiceAccountEmail || '',
    }
  })
  const [syncingSheet, setSyncingSheet] = useState(false)
  const [savingSheetConfig, setSavingSheetConfig] = useState(false)
  const [showSheetSetup, setShowSheetSetup] = useState(false)
  const [copiedScript, setCopiedScript] = useState(false)

  const fetchReport = useCallback(
    async (selectedRange = range, { silent = false } = {}) => {
      const url = `/api/reports/detailed?range=${selectedRange}`
      const cached = api.getCached(url)?.data
      if (cached) {
        setReport(cached)
        setLoading(false)
      } else if (!silent) {
        setLoading(true)
      }

      try {
        setError(null)
        const res = await api.get(url)
        setReport(res.data)
        setLoading(false)
      } catch (err) {
        console.error('Failed to load detailed report:', err)
        if (!cached) {
          setError(err.message || 'Unable to load sales & payment report')
        }
        setLoading(false)
      }
    },
    [range]
  )

  useEffect(() => {
    const url = `/api/reports/detailed?range=${range}`
    fetchReport(range, { silent: Boolean(api.getCached(url)) })
  }, [range, fetchReport])

  useEffect(() => {
    api
      .get('/api/restaurant/me')
      .then((res) => {
        const s = res.data?.restaurant?.settings
        if (s) {
          const id = s.googleSheetsId || DEFAULT_SHEET_ID
          setSheetSettings({
            googleSheetsId: id,
            googleSheetsLinkInput: s.googleSheetsUrl || toSheetUrl(id),
            googleSheetsWebhookUrl: s.googleSheetsWebhookUrl || '',
            googleSheetsAutoSync: s.googleSheetsAutoSync !== false,
            googleSheetsLastSyncedAt: s.googleSheetsLastSyncedAt || null,
            googleSheetsBridgeReady: Boolean(s.googleSheetsBridgeReady),
            googleSheetsServiceAccountEmail: s.googleSheetsServiceAccountEmail || '',
          })
        }
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    const unsubClosed = subscribe('session:closed', () => {
      api.clearCache(['/api/reports'])
      fetchReport(range, { silent: true })
    })
    return () => unsubClosed()
  }, [subscribe, range, fetchReport])

  const handleExportCsv = async () => {
    if (exporting) return
    try {
      setExporting(true)
      const res = await api.get(`/api/reports/export-csv?range=${range}`, {
        responseType: 'blob',
      })
      const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      const dateTag = new Date().toISOString().slice(0, 10)
      link.href = url
      link.setAttribute('download', `tabletap-report-${range}-${dateTag}.csv`)
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
      toastSuccess('CSV report exported!')
    } catch (err) {
      toastError(err.message || 'Failed to export CSV report')
    } finally {
      setExporting(false)
    }
  }

  const APPS_SCRIPT_TEMPLATE = `function doPost(e) {
  var data = JSON.parse(e.postData.contents || '{}');
  var ss = data.sheetId ? SpreadsheetApp.openById(data.sheetId) : SpreadsheetApp.getActiveSpreadsheet();
  var HEADERS = {
    Orders: ['Order #', 'Date & Time', 'Table', 'Customer Name', 'Phone', 'Items', 'Subtotal (INR)', 'Discount (INR)', 'Total (INR)', 'Status'],
    Payments: ['Session ID', 'Paid At', 'Table', 'Customer Name', 'Phone', 'Payment Mode', 'Subtotal (INR)', 'Tax (INR)', 'Service Charge (INR)', 'Tip (INR)', 'Discount (INR)', 'Total Paid (INR)']
  };
  function getOrCreateTab(name) {
    var sheet = ss.getSheetByName(name);
    if (!sheet) {
      sheet = ss.insertSheet(name);
    }
    if (sheet.getLastRow() === 0 && HEADERS[name]) {
      sheet.appendRow(HEADERS[name]);
    }
    return sheet;
  }
  function upsertRow(sheetName, row) {
    if (!row || !row.length) return;
    var sheet = getOrCreateTab(sheetName);
    var key = String(row[0]);
    var vals = sheet.getDataRange().getValues();
    for (var i = 1; i < vals.length; i++) {
      if (String(vals[i][0]) === key) {
        sheet.getRange(i + 1, 1, 1, row.length).setValues([row]);
        return;
      }
    }
    sheet.appendRow(row);
  }
  if (data.action === 'upsertOrder') upsertRow('Orders', data.row);
  if (data.action === 'upsertPayment') upsertRow('Payments', data.row);
  if (data.action === 'bulkSync') {
    (data.orderRows || []).forEach(function(r) { upsertRow('Orders', r); });
    (data.paymentRows || []).forEach(function(r) { upsertRow('Payments', r); });
  }
  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
}`

  const parsedSheetId = extractSheetIdFromInput(sheetSettings.googleSheetsLinkInput)
  const webhookInput = String(sheetSettings.googleSheetsWebhookUrl || '').trim()
  const hasValidWebhook = isValidAppsScriptUrl(webhookInput)
  const webhookIsSheetLink = /docs\.google\.com\/spreadsheets/i.test(webhookInput)
  const webhookInvalid = Boolean(webhookInput) && !hasValidWebhook
  const syncReady = Boolean(sheetSettings.googleSheetsBridgeReady || hasValidWebhook)

  const saveSheetLinkToServer = async () => {
    const cleanInput = String(sheetSettings.googleSheetsLinkInput || '').trim()
    if (cleanInput && !extractSheetIdFromInput(cleanInput)) {
      toastError('Please paste a valid Google Sheet link (https://docs.google.com/spreadsheets/d/...)')
      return null
    }
    if (webhookInput && !hasValidWebhook) {
      setShowSheetSetup(true)
      toastError(
        webhookIsSheetLink
          ? 'Do not paste the Google Sheet link inside the Bridge box — paste the Apps Script Web App URL (https://script.google.com/macros/s/.../exec).'
          : 'Apps Script Web App URL must look like https://script.google.com/macros/s/.../exec'
      )
      return null
    }
    const res = await api.patch('/api/restaurant/me', {
      googleSheetsUrl: cleanInput,
      googleSheetsWebhookUrl: webhookInput,
      googleSheetsAutoSync: sheetSettings.googleSheetsAutoSync,
    })
    const updated = res.data?.restaurant?.settings
    if (updated) {
      const id = updated.googleSheetsId || DEFAULT_SHEET_ID
      setSheetSettings((prev) => ({
        ...prev,
        ...updated,
        googleSheetsId: id,
        googleSheetsLinkInput: updated.googleSheetsUrl || toSheetUrl(id),
      }))
    }
    return updated
  }

  const handleSaveSheetConfig = async () => {
    if (savingSheetConfig) return
    try {
      setSavingSheetConfig(true)
      const saved = await saveSheetLinkToServer()
      if (saved) {
        toastSuccess('Google Sheet link saved!')
      }
    } catch (err) {
      toastError(err.message || 'Failed to save Google Sheets settings')
    } finally {
      setSavingSheetConfig(false)
    }
  }

  const handleSyncGoogleSheet = async () => {
    if (syncingSheet) return
    try {
      setSyncingSheet(true)
      const saved = await saveSheetLinkToServer()
      if (saved === null) return

      if (!syncReady) {
        setShowSheetSetup(true)
        toastError(
          'Google Sheet link saved! Complete the 1-time server/webhook connection below to enable writing rows.'
        )
        return
      }

      const res = await api.post('/api/reports/sync-google-sheet', { range })
      setSheetSettings((prev) => ({
        ...prev,
        googleSheetsLastSyncedAt: res.data?.syncedAt || new Date().toISOString(),
      }))
      toastSuccess(res.data?.message || 'Synced to Google Sheet!')
    } catch (err) {
      toastError(err.message || 'Google Sheet sync failed')
    } finally {
      setSyncingSheet(false)
    }
  }

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_TEMPLATE)
      setCopiedScript(true)
      toastSuccess('Apps Script copied!')
      setTimeout(() => setCopiedScript(false), 2000)
    } catch {
      toastError('Unable to copy automatically')
    }
  }

  const taxPercent = report?.taxPercent ?? 0
  const serviceChargePercent = report?.serviceChargePercent ?? 0
  const breakdown = report?.paymentBreakdown || [
    { method: 'upi', label: 'UPI', amount: 0, count: 0, percent: 0 },
    { method: 'card', label: 'Card', amount: 0, count: 0, percent: 0 },
    { method: 'cash', label: 'Cash', amount: 0, count: 0, percent: 0 },
  ]
  const records = report?.records || []

  return (
    <div className="space-y-6 pb-16 max-w-4xl mx-auto">
      {/* Header & Range Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-orange-600 shrink-0" />
            <span>Report & CSV</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Gross sales, GST/tax, service charges, payment mix & CSV export
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <SegmentedControl
            options={[
              { label: 'Today', value: 'today' },
              { label: '7 Days', value: '7d' },
              { label: '30 Days', value: '30d' },
              { label: 'All', value: 'all' },
            ]}
            value={range}
            onChange={setRange}
            size="sm"
          />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => fetchReport(range)}
            icon={RefreshCw}
            aria-label="Refresh report"
          >
            Refresh
          </Button>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={() => fetchReport(range)} />}

      {/* ── Top 3 Metric Cards (Gross Sales, Tax / GST, Service Charges) ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Gross Sales
            </p>
            <p className="text-2xl font-black text-slate-900 mt-1.5 tabular-nums">
              {loading && !report ? '—' : `₹${formatINR(report?.grossSales)}`}
            </p>
            <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
              {report?.paidBillsCount || 0}{' '}
              {report?.paidBillsCount === 1 ? 'paid bill' : 'paid bills'} • Net ₹
              {formatINR(report?.netSubtotal)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
            <IndianRupee className="w-5 h-5" />
          </div>
        </Card>

        <Card className="p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Tax / GST ({taxPercent}%)
            </p>
            <p className="text-2xl font-black text-slate-900 mt-1.5 tabular-nums">
              {loading && !report ? '—' : `₹${formatINR(report?.taxTotal)}`}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Configured GST rate: {taxPercent}%
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
            <Receipt className="w-5 h-5" />
          </div>
        </Card>

        <Card className="p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Service Charges
            </p>
            <p className="text-2xl font-black text-slate-900 mt-1.5 tabular-nums">
              {loading && !report ? '—' : `₹${formatINR(report?.serviceChargeTotal)}`}
            </p>
            <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
              Rate: {serviceChargePercent}%
              {report?.tipTotal > 0 ? ` • Tips ₹${formatINR(report.tipTotal)}` : ''}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Percent className="w-5 h-5" />
          </div>
        </Card>
      </div>

      {/* ── Payment Records Breakdown (UPI, Card, Cash + %) ── */}
      <Card className="p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h3 className="text-base font-bold text-slate-900 tracking-tight">
              Payment Records
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Share of payments received by UPI, Card, and Cash
            </p>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={exporting}
            className="min-h-[44px] px-5 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 disabled:opacity-60 text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-sm transition cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>{exporting ? 'Exporting...' : 'Export CSV Report'}</span>
          </button>
        </div>

        {/* Stacked Mix Bar */}
        <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden flex">
          {breakdown.map((p) => {
            if (!p.percent || p.percent <= 0) return null
            const meta = METHOD_META[p.method] || METHOD_META.cash
            return (
              <div
                key={p.method}
                style={{ width: `${p.percent}%` }}
                className={`${meta.barColor} h-full transition-all duration-500`}
                title={`${p.label}: ${p.percent}% (₹${formatINR(p.amount)})`}
              />
            )
          })}
        </div>

        {/* Method Cards (UPI X% | Card X% | Cash X%) */}
        <div
          className={`grid grid-cols-1 gap-3 ${
            breakdown.length === 4 ? 'sm:grid-cols-4' : 'sm:grid-cols-3'
          }`}
        >
          {breakdown.map((p) => {
            const meta = METHOD_META[p.method] || METHOD_META.cash
            const Icon = meta.icon
            return (
              <div
                key={p.method}
                className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${meta.iconBg}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-sm font-bold text-slate-900">{p.label}</span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-black border tabular-nums ${meta.badgeBg}`}
                  >
                    {p.percent}%
                  </span>
                </div>

                <div className="flex items-baseline justify-between">
                  <span className="text-lg font-black text-slate-900 tabular-nums">
                    ₹{formatINR(p.amount)}
                  </span>
                  <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                    {p.count} {p.count === 1 ? 'bill' : 'bills'}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </Card>

      {/* ── Settled Bills Table ── */}
      <Card className="overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Recent Payment Transactions</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Included in the exported CSV report
            </p>
          </div>
          <span className="text-xs font-bold text-slate-500 tabular-nums">
            {records.length} {records.length === 1 ? 'record' : 'records'}
          </span>
        </div>

        {records.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={FileSpreadsheet}
              title="No paid bills in this range"
              description="Once tables are settled from Reception or Tables page, gross sales, taxes, payment percentages, and CSV records will appear here."
            />
          </div>
        ) : (
          <>
            {/* Mobile Transaction Card List (Zero Horizontal Scroll) */}
            <div className="md:hidden divide-y divide-slate-100">
              {records.map((rec) => {
                const meta = METHOD_META[rec.paymentMethod] || METHOD_META.cash
                return (
                  <div key={rec.id} className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-slate-900">
                            Table {rec.tableNumber}
                          </span>
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${meta.badgeBg}`}
                          >
                            {rec.paymentMethodLabel}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 truncate mt-0.5">
                          {rec.customerName} • {rec.date || '—'}
                        </p>
                      </div>
                      <span className="text-base font-black text-slate-900 tabular-nums shrink-0">
                        ₹{formatINR(rec.total)}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-slate-500 tabular-nums flex-wrap">
                      <span>Sub: ₹{formatINR(rec.subtotal)}</span>
                      <span>GST: ₹{formatINR(rec.tax)}</span>
                      <span>Svc: ₹{formatINR(rec.serviceCharge)}</span>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50/70 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-100">
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Table</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3 text-right">Subtotal</th>
                    <th className="px-4 py-3 text-right">Tax/GST</th>
                    <th className="px-4 py-3 text-right">Svc</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3">Method</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {records.map((rec) => {
                    const meta = METHOD_META[rec.paymentMethod] || METHOD_META.cash
                    return (
                      <tr key={rec.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-4 py-3 text-slate-600 tabular-nums whitespace-nowrap">
                          {rec.date || '—'}
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">
                          Table {rec.tableNumber}
                        </td>
                        <td className="px-4 py-3 text-slate-700 font-medium">
                          {rec.customerName}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                          ₹{formatINR(rec.subtotal)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                          ₹{formatINR(rec.tax)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                          ₹{formatINR(rec.serviceCharge)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums font-extrabold text-slate-900">
                          ₹{formatINR(rec.total)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${meta.badgeBg}`}
                          >
                            {rec.paymentMethodLabel}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>

      {/* ── Separate Google Sheets Live Sync (Orders & Payments) ── */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-200/80">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-bold text-slate-900">
                  Google Sheets Sync (Orders &amp; Payments)
                </h3>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                    syncReady
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      syncReady ? 'bg-emerald-500' : 'bg-amber-500'
                    }`}
                  />
                  {syncReady ? 'Auto-Sync Ready' : '1-Time Connection Needed'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Paste your shared Google Sheet link below (set Share → Anyone with the link: Editor) to save live Orders &amp; Payments.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <a
              href={toSheetUrl(parsedSheetId || sheetSettings.googleSheetsId)}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition shadow-2xs"
            >
              <span>Open Sheet</span>
              <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
            </a>

            <button
              type="button"
              onClick={() => setShowSheetSetup((v) => !v)}
              className="h-9 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>{showSheetSetup ? 'Hide Bridge' : '1-Time Bridge'}</span>
            </button>

            <button
              type="button"
              onClick={handleSyncGoogleSheet}
              disabled={syncingSheet}
              className="h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 transition shadow-xs cursor-pointer"
            >
              <CloudUpload className="w-3.5 h-3.5" />
              <span>{syncingSheet ? 'Syncing...' : 'Save & Sync Now'}</span>
            </button>
          </div>
        </div>

        {/* Always-visible 1-Link Input Box */}
        <div className="pt-3 border-t border-slate-100 space-y-2.5 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-end gap-2.5">
            <div className="flex-1 min-w-0">
              <label className="block font-semibold text-slate-700 mb-1">
                Google Sheet Link <span className="font-normal text-slate-400">(Anyone with link → Editor)</span>
              </label>
              <input
                type="url"
                value={sheetSettings.googleSheetsLinkInput}
                onChange={(e) =>
                  setSheetSettings((p) => ({
                    ...p,
                    googleSheetsLinkInput: e.target.value,
                    googleSheetsId:
                      extractSheetIdFromInput(e.target.value) || p.googleSheetsId,
                  }))
                }
                placeholder="https://docs.google.com/spreadsheets/d/your-sheet-id/edit?usp=sharing"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-xs focus:bg-white focus:border-orange-500 focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={handleSaveSheetConfig}
              disabled={savingSheetConfig}
              className="h-10 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer disabled:opacity-50 shrink-0"
            >
              {savingSheetConfig ? 'Saving...' : 'Save Link'}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={sheetSettings.googleSheetsAutoSync}
                onChange={(e) =>
                  setSheetSettings((p) => ({
                    ...p,
                    googleSheetsAutoSync: e.target.checked,
                  }))
                }
                className="w-4 h-4 rounded text-orange-600 border-slate-300 focus:ring-orange-500"
              />
              <span>Auto-save every new Order &amp; Payment to this Google Sheet</span>
            </label>

            {sheetSettings.googleSheetsLastSyncedAt && (
              <span className="text-slate-400">
                Last synced:{' '}
                {new Date(sheetSettings.googleSheetsLastSyncedAt).toLocaleString()}
              </span>
            )}
          </div>
        </div>

        {showSheetSetup && (
          <div className="pt-3 border-t border-slate-100 space-y-3 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 rounded-xl p-3 border border-slate-200/80">
              <div className="space-y-1 text-[11px] text-slate-600">
                <p className="font-semibold text-slate-800">
                  1-Time Google Writer Setup (Why needed? Google blocks anonymous writes without 1-time auth):
                </p>
                <p>
                  Open any Google Sheet → <strong>Extensions → Apps Script</strong> → Paste copied code →{' '}
                  <strong>Deploy → Web app (Execute as: Me, Who has access: Anyone)</strong> → Paste URL below (or set as{' '}
                  <code className="px-1 py-0.5 bg-white rounded border border-slate-200">GOOGLE_SHEETS_WEBHOOK_URL</code> on Render so all public-edit sheet links work automatically).
                </p>
                {sheetSettings.googleSheetsServiceAccountEmail && (
                  <p className="text-emerald-700 font-medium">
                    Service Account active: {sheetSettings.googleSheetsServiceAccountEmail}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={handleCopyScript}
                className="h-8 px-3 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-semibold text-[11px] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                {copiedScript ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-500" />
                    <span>Copy Apps Script</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end gap-2.5">
              <div className="flex-1 min-w-0">
                <label className="block font-semibold text-slate-700 mb-1">
                  Master Apps Script Web App URL <span className="font-normal text-slate-400">(1-time)</span>
                </label>
                <input
                  type="url"
                  value={sheetSettings.googleSheetsWebhookUrl}
                  onChange={(e) =>
                    setSheetSettings((p) => ({
                      ...p,
                      googleSheetsWebhookUrl: e.target.value,
                    }))
                  }
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className={`w-full h-9 px-3 rounded-xl border text-slate-900 text-xs focus:bg-white focus:outline-none ${
                    webhookInvalid
                      ? 'border-amber-400 bg-amber-50/70 focus:border-amber-500'
                      : 'border-slate-200 bg-slate-50 focus:border-orange-500'
                  }`}
                />
                {webhookInvalid && (
                  <p className="text-[11px] font-semibold text-amber-700 mt-1">
                    {webhookIsSheetLink
                      ? 'That looks like your Google Sheet link — keep it in the top box! Here, paste the deployed Apps Script URL ending in /exec.'
                      : 'Must start with https://script.google.com/macros/s/ and end with /exec.'}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={handleSaveSheetConfig}
                disabled={savingSheetConfig}
                className="h-9 px-4 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50 shrink-0"
              >
                {savingSheetConfig ? 'Saving...' : 'Save Bridge'}
              </button>
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}
