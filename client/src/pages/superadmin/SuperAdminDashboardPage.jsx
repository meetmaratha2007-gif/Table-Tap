import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Store,
  UserPlus,
  ShieldCheck,
  LogOut,
  Plus,
  Search,
  RefreshCw,
  IndianRupee,
  ShoppingBag,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Copy,
  Check,
  KeyRound,
  Trash2,
  Power,
  X,
  Phone,
  MessageCircle,
  Calendar,
  MapPin,
  Users,
  Grid3X3,
  UtensilsCrossed,
  Activity,
  Lock,
  Building2,
  ArrowUpRight,
  SlidersHorizontal,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/ui/Toast'
import api from '../../services/api'

const formatCurrency = (val) => {
  const num = Number(val) || 0
  return `₹${num.toLocaleString('en-IN', {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`
}

const formatDate = (val) => {
  if (!val) return '—'
  const d = new Date(val)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

const formatDateTime = (val) => {
  if (!val) return 'Never'
  const d = new Date(val)
  if (Number.isNaN(d.getTime())) return 'Never'
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const STATUS_BADGES = {
  active: {
    label: 'Active',
    dot: 'bg-emerald-500',
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
  },
  pilot: {
    label: 'Pilot',
    dot: 'bg-amber-500',
    cls: 'bg-amber-50 text-amber-700 border-amber-200/80',
  },
  expired: {
    label: 'Expired',
    dot: 'bg-rose-500',
    cls: 'bg-rose-50 text-rose-700 border-rose-200/80',
  },
  suspended: {
    label: 'Suspended',
    dot: 'bg-slate-400',
    cls: 'bg-slate-100 text-slate-600 border-slate-200',
  },
}

const LEAD_STATUS_OPTIONS = [
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'demo_done', label: 'Demo Done' },
  { value: 'pilot', label: 'Converted to Pilot' },
  { value: 'closed', label: 'Closed' },
]

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'restaurants', label: 'Restaurants', icon: Store },
  { id: 'leads', label: 'Pilot Leads', icon: UserPlus },
  { id: 'system', label: 'Security', icon: ShieldCheck },
]

function StatusBadge({ status }) {
  const meta = STATUS_BADGES[status] || STATUS_BADGES.pilot
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${meta.cls}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
      <span>{meta.label}</span>
    </span>
  )
}

function MetricCard({ label, value, subtext, icon: Icon, accent = 'slate' }) {
  const accentMap = {
    slate: 'text-slate-600 bg-slate-100',
    emerald: 'text-emerald-700 bg-emerald-50',
    amber: 'text-amber-700 bg-amber-50',
    rose: 'text-rose-700 bg-rose-50',
    indigo: 'text-indigo-700 bg-indigo-50',
  }
  return (
    <div className="bg-white border border-slate-200/90 rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col justify-between gap-3">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          {label}
        </span>
        {Icon && (
          <span
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
              accentMap[accent] || accentMap.slate
            }`}
          >
            <Icon className="w-4 h-4" />
          </span>
        )}
      </div>
      <div>
        <p className="text-2xl font-bold text-slate-900 tracking-tight tabular-nums leading-none">
          {value}
        </p>
        {subtext && <p className="text-[11px] text-slate-500 mt-2">{subtext}</p>}
      </div>
    </div>
  )
}

export default function SuperAdminDashboardPage() {
  const { user, logout, login } = useAuth()
  const navigate = useNavigate()
  const { success: toastSuccess, error: toastError } = useToast()

  const [activeTab, setActiveTab] = useState('overview')
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const [overview, setOverview] = useState(null)
  const [restaurants, setRestaurants] = useState([])
  const [leads, setLeads] = useState([])
  const [health, setHealth] = useState(null)

  // Filters
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [leadFilter, setLeadFilter] = useState('all')

  // Onboarding modal
  const [createOpen, setCreateOpen] = useState(false)
  const [createSubmitting, setCreateSubmitting] = useState(false)
  const [createError, setCreateError] = useState('')
  const [createdCredentials, setCreatedCredentials] = useState(null)
  const [createForm, setCreateForm] = useState({
    name: '',
    slug: '',
    phone: '',
    city: '',
    address: '',
    email: '',
    ownerName: '',
    ownerEmail: '',
    ownerPhone: '',
    ownerPassword: '',
    planStatus: 'pilot',
    pilotDays: '30',
    taxPercent: '5',
    serviceChargePercent: '0',
    leadId: null,
  })

  // Manage Restaurant Drawer
  const [managingCafe, setManagingCafe] = useState(null)
  const [cafeDetails, setCafeDetails] = useState(null)
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [drawerTab, setDrawerTab] = useState('plan') // plan | details | owner | danger
  const [editInfo, setEditInfo] = useState({ name: '', phone: '', email: '', city: '', address: '' })
  const [planDraft, setPlanDraft] = useState({ status: 'pilot', pilotEndsAt: '' })
  const [savingManage, setSavingManage] = useState(false)
  const [resetPwdResult, setResetPwdResult] = useState(null)
  const [customOwnerPwd, setCustomOwnerPwd] = useState('')
  const [deleteConfirmSlug, setDeleteConfirmSlug] = useState('')

  // SuperAdmin Password Form
  const [saPwdForm, setSaPwdForm] = useState({ current: '', next: '', confirm: '' })
  const [saPwdLoading, setSaPwdLoading] = useState(false)
  const [copiedKey, setCopiedKey] = useState('')

  const copyText = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedKey(key)
      toastSuccess('Copied to clipboard')
      setTimeout(() => setCopiedKey(''), 2000)
    } catch {
      toastError('Unable to copy')
    }
  }

  const fetchAll = useCallback(async ({ silent = false } = {}) => {
    try {
      if (silent) setRefreshing(true)
      else setLoading(true)

      const [ovRes, restRes, leadsRes, healthRes] = await Promise.all([
        api.get('/api/superadmin/overview'),
        api.get('/api/superadmin/restaurants'),
        api.get('/api/superadmin/leads'),
        api.get('/api/health').catch(() => null),
      ])

      setOverview(ovRes.data?.overview || null)
      setRestaurants(restRes.data?.data || [])
      setLeads(leadsRes.data?.data || [])
      setHealth(healthRes?.data || null)
    } catch (err) {
      toastError(err.message || 'Failed to load platform data')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [toastError])

  useEffect(() => {
    fetchAll()
  }, [fetchAll])

  const openManageDrawer = async (cafe, initialSection = 'plan') => {
    setManagingCafe(cafe)
    setDrawerTab(initialSection)
    setResetPwdResult(null)
    setCustomOwnerPwd('')
    setDeleteConfirmSlug('')
    setEditInfo({
      name: cafe.name || '',
      phone: cafe.phone || '',
      email: cafe.email || '',
      city: cafe.city || '',
      address: cafe.address || '',
    })
    setPlanDraft({
      status: cafe.plan?.status || 'pilot',
      pilotEndsAt: cafe.plan?.pilotEndsAt
        ? new Date(cafe.plan.pilotEndsAt).toISOString().slice(0, 10)
        : '',
    })
    setCafeDetails(null)
    setDetailsLoading(true)
    try {
      const res = await api.get(`/api/superadmin/restaurants/${cafe.id}/details`)
      setCafeDetails(res.data?.details || null)
    } catch (err) {
      toastError(err.message || 'Could not load restaurant details')
    } finally {
      setDetailsLoading(false)
    }
  }

  const closeManageDrawer = () => {
    setManagingCafe(null)
    setCafeDetails(null)
    setResetPwdResult(null)
  }

  const openOnboardModal = (lead = null) => {
    setCreatedCredentials(null)
    setCreateError('')
    const autoSlug = `${lead?.restaurantName || ''} ${lead?.city || ''}`
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
    setCreateForm({
      name: lead?.restaurantName || '',
      slug: autoSlug,
      phone: lead?.phone || '',
      city: lead?.city || '',
      address: '',
      email: lead?.email || '',
      ownerName: lead?.name || '',
      ownerEmail: lead?.email || '',
      ownerPhone: lead?.phone || '',
      ownerPassword: '',
      planStatus: 'pilot',
      pilotDays: '30',
      taxPercent: '5',
      serviceChargePercent: '0',
      leadId: lead?.id || null,
    })
    setCreateOpen(true)
  }

  const handleCreateRestaurant = async (e) => {
    e.preventDefault()
    if (!createForm.name.trim() || !createForm.ownerName.trim() || !createForm.ownerEmail.trim()) {
      setCreateError('Restaurant name, owner name, and owner email are required.')
      return
    }

    try {
      setCreateSubmitting(true)
      setCreateError('')
      const res = await api.post('/api/superadmin/restaurants', {
        ...createForm,
        pilotDays: Number(createForm.pilotDays) || 30,
        taxPercent: Number(createForm.taxPercent) || 0,
        serviceChargePercent: Number(createForm.serviceChargePercent) || 0,
      })
      setCreatedCredentials({
        restaurantName: res.data?.restaurant?.name,
        slug: res.data?.restaurant?.slug,
        ownerEmail: res.data?.owner?.email,
        password: res.data?.temporaryPassword,
      })
      toastSuccess('Restaurant onboarded successfully')
      fetchAll({ silent: true })
    } catch (err) {
      setCreateError(err.message || 'Failed to create restaurant')
    } finally {
      setCreateSubmitting(false)
    }
  }

  const handlePatchRestaurant = async (id, payload, msg = 'Restaurant updated') => {
    try {
      setSavingManage(true)
      await api.patch(`/api/superadmin/restaurants/${id}`, payload)
      toastSuccess(msg)
      await fetchAll({ silent: true })
      if (managingCafe && managingCafe.id === id) {
        const res = await api.get(`/api/superadmin/restaurants/${id}/details`)
        const nextRest = res.data?.details?.restaurant
        setCafeDetails(res.data?.details || null)
        if (nextRest) {
          setManagingCafe((prev) => ({
            ...prev,
            ...nextRest,
          }))
          setPlanDraft({
            status: nextRest.plan?.status || 'pilot',
            pilotEndsAt: nextRest.plan?.pilotEndsAt
              ? new Date(nextRest.plan.pilotEndsAt).toISOString().slice(0, 10)
              : '',
          })
        }
      }
    } catch (err) {
      toastError(err.message || 'Update failed')
    } finally {
      setSavingManage(false)
    }
  }

  const handleResetOwnerPwd = async () => {
    if (!managingCafe) return
    if (customOwnerPwd && customOwnerPwd.length < 8) {
      toastError('Custom password must be at least 8 characters')
      return
    }
    try {
      setSavingManage(true)
      const res = await api.post(
        `/api/superadmin/restaurants/${managingCafe.id}/reset-owner-password`,
        customOwnerPwd ? { newPassword: customOwnerPwd } : {}
      )
      setResetPwdResult({
        email: res.data?.ownerEmail,
        password: res.data?.temporaryPassword,
      })
      setCustomOwnerPwd('')
      toastSuccess('Owner password reset successfully')
    } catch (err) {
      toastError(err.message || 'Password reset failed')
    } finally {
      setSavingManage(false)
    }
  }

  const handleDeleteRestaurant = async () => {
    if (!managingCafe) return
    if (deleteConfirmSlug.trim() !== managingCafe.slug) {
      toastError(`Type '${managingCafe.slug}' to confirm deletion`)
      return
    }
    try {
      setSavingManage(true)
      await api.delete(
        `/api/superadmin/restaurants/${managingCafe.id}?confirmSlug=${encodeURIComponent(
          deleteConfirmSlug.trim()
        )}`,
        {
          data: { confirmSlug: deleteConfirmSlug.trim() },
        }
      )
      toastSuccess(`Deleted ${managingCafe.name}`)
      closeManageDrawer()
      fetchAll({ silent: true })
    } catch (err) {
      toastError(err.message || 'Deletion failed')
    } finally {
      setSavingManage(false)
    }
  }

  const handleLeadStatus = async (leadId, status) => {
    try {
      await api.patch(`/api/superadmin/leads/${leadId}`, { status })
      setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, status } : l)))
      toastSuccess('Lead status updated')
      fetchAll({ silent: true })
    } catch (err) {
      toastError(err.message || 'Failed to update lead')
    }
  }

  const handleDeleteLead = async (leadId) => {
    try {
      await api.delete(`/api/superadmin/leads/${leadId}`)
      setLeads((prev) => prev.filter((l) => l.id !== leadId))
      toastSuccess('Lead removed')
      fetchAll({ silent: true })
    } catch (err) {
      toastError(err.message || 'Failed to remove lead')
    }
  }

  const handleSaPasswordChange = async (e) => {
    e.preventDefault()
    if (saPwdForm.next.length < 10) {
      toastError('New password must be at least 10 characters')
      return
    }
    if (saPwdForm.next !== saPwdForm.confirm) {
      toastError('Passwords do not match')
      return
    }
    try {
      setSaPwdLoading(true)
      const res = await api.patch('/api/auth/change-password', {
        currentPassword: saPwdForm.current,
        newPassword: saPwdForm.next,
      })
      if (res.data?.token && res.data?.user) {
        login(res.data.token, res.data.user)
      }
      setSaPwdForm({ current: '', next: '', confirm: '' })
      toastSuccess('Super Admin password updated')
    } catch (err) {
      toastError(err.message || 'Password update failed')
    } finally {
      setSaPwdLoading(false)
    }
  }

  const handleLogout = async () => {
    try {
      await logout()
    } finally {
      navigate('/superadmin/login', { replace: true })
    }
  }

  const filteredRestaurants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return restaurants.filter((r) => {
      const matchStatus =
        statusFilter === 'all' ||
        (statusFilter === 'expiring'
          ? r.isExpiringSoon
          : r.effectiveStatus === statusFilter)
      const matchSearch =
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.slug.toLowerCase().includes(q) ||
        (r.city || '').toLowerCase().includes(q) ||
        (r.phone || '').toLowerCase().includes(q) ||
        (r.owner?.name || '').toLowerCase().includes(q) ||
        (r.owner?.email || '').toLowerCase().includes(q)
      return matchStatus && matchSearch
    })
  }, [restaurants, searchQuery, statusFilter])

  const filteredLeads = useMemo(() => {
    if (leadFilter === 'all') return leads
    return leads.filter((l) => l.status === leadFilter)
  }, [leads, leadFilter])

  const maxDailyRevenue = useMemo(() => {
    return Math.max(...(overview?.dailySeries?.map((d) => d.revenue) || [0]), 100)
  }, [overview])

  const pageMeta = {
    overview: { title: 'Platform Overview', sub: 'Live snapshot across all KhanaPe restaurants' },
    restaurants: { title: 'Restaurants', sub: 'Onboard, manage plans, extend pilots, and monitor usage' },
    leads: { title: 'Pilot Leads', sub: 'Incoming requests from the landing page pilot form' },
    system: { title: 'Security & System', sub: 'Account security and live infrastructure status' },
  }[activeTab]

  return (
    <div className="superadmin-root min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-60 shrink-0 flex-col bg-white border-r border-slate-200/90 sticky top-0 h-screen">
        <div className="h-16 px-5 border-b border-slate-200/80 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 tracking-tight leading-none">
              KhanaPe
            </p>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mt-0.5">
              Super Admin
            </p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = activeTab === item.id
            const badge =
              item.id === 'leads' && overview?.newLeadsCount > 0
                ? overview.newLeadsCount
                : item.id === 'restaurants'
                ? overview?.totalRestaurants
                : null

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-[13px] font-medium transition cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {badge !== null && badge !== undefined && (
                  <span
                    className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md tabular-nums ${
                      active
                        ? 'bg-white/15 text-white'
                        : item.id === 'leads'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        <div className="p-3 border-t border-slate-200/80 space-y-2">
          <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200/70">
            <p className="text-xs font-semibold text-slate-900 truncate">
              {user?.name || 'Super Admin'}
            </p>
            <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:text-rose-700 hover:bg-rose-50 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-16 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="md:hidden w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight truncate leading-tight">
                {pageMeta.title}
              </h1>
              <p className="hidden sm:block text-xs text-slate-500 truncate">{pageMeta.sub}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => fetchAll({ silent: true })}
              disabled={refreshing}
              className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => openOnboardModal()}
              className="h-9 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Restaurant</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sign out"
              className="md:hidden h-9 w-9 rounded-lg border border-slate-200 bg-white text-slate-600 flex items-center justify-center cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Mobile Tab Strip */}
        <div className="md:hidden bg-white border-b border-slate-200/80 px-3 py-2 flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = activeTab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`h-9 px-3 rounded-lg text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            )
          })}
        </div>

        {/* Workspace Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1360px] w-full mx-auto space-y-6">
          {loading ? (
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
              {[...Array(6)].map((_, i) => (
                <div
                  key={i}
                  className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse"
                />
              ))}
            </div>
          ) : (
            <>
              {/* ══════════════════ TAB 1: OVERVIEW ══════════════════ */}
              {activeTab === 'overview' && overview && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-4">
                    <MetricCard
                      label="Total Cafes"
                      value={overview.totalRestaurants}
                      subtext={`${overview.suspendedCount} suspended`}
                      icon={Store}
                      accent="slate"
                    />
                    <MetricCard
                      label="Active Plans"
                      value={overview.activeCount}
                      subtext="Subscribed live cafes"
                      icon={CheckCircle2}
                      accent="emerald"
                    />
                    <MetricCard
                      label="On Pilot"
                      value={overview.pilotCount}
                      subtext={`${overview.expiredCount} expired`}
                      icon={Clock}
                      accent="amber"
                    />
                    <MetricCard
                      label="Platform GMV"
                      value={formatCurrency(overview.totalRevenue)}
                      subtext={`Today ${formatCurrency(overview.revenueToday)}`}
                      icon={IndianRupee}
                      accent="indigo"
                    />
                    <MetricCard
                      label="Total Orders"
                      value={overview.totalOrders.toLocaleString('en-IN')}
                      subtext={`Today ${overview.ordersToday} orders`}
                      icon={ShoppingBag}
                      accent="slate"
                    />
                    <MetricCard
                      label="Pilot Leads"
                      value={overview.leadsCount}
                      subtext={`${overview.newLeadsCount} new awaiting call`}
                      icon={UserPlus}
                      accent={overview.newLeadsCount > 0 ? 'amber' : 'slate'}
                    />
                  </div>

                  {/* Secondary Totals Strip */}
                  <div className="bg-white border border-slate-200/90 rounded-xl p-4 flex flex-wrap items-center gap-x-8 gap-y-3 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-2">
                      <Grid3X3 className="w-3.5 h-3.5 text-slate-400" />
                      <strong className="text-slate-900 font-semibold tabular-nums">
                        {overview.totalTables}
                      </strong>{' '}
                      Tables Deployed
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <UtensilsCrossed className="w-3.5 h-3.5 text-slate-400" />
                      <strong className="text-slate-900 font-semibold tabular-nums">
                        {overview.totalMenuItems}
                      </strong>{' '}
                      Menu Items Live
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      <strong className="text-slate-900 font-semibold tabular-nums">
                        {overview.totalStaff}
                      </strong>{' '}
                      Owner &amp; Staff Accounts
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <Activity className="w-3.5 h-3.5 text-slate-400" />
                      Last 30d:{' '}
                      <strong className="text-slate-900 font-semibold tabular-nums">
                        {formatCurrency(overview.revenue30d)}
                      </strong>{' '}
                      ({overview.orders30d} orders)
                    </span>
                  </div>

                  {/* Chart + Expiring Alerts */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 bg-white border border-slate-200/90 rounded-xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                      <div className="flex items-center justify-between gap-2 mb-6">
                        <div>
                          <h2 className="text-sm font-bold text-slate-900">
                            7-Day Platform Revenue
                          </h2>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Combined settled bills across all restaurants
                          </p>
                        </div>
                        <span className="text-[11px] font-mono-sa text-slate-500 px-2 py-1 rounded-md bg-slate-50 border border-slate-200">
                          IST
                        </span>
                      </div>

                      <div className="h-52 flex items-end justify-between gap-2 sm:gap-5 pt-6 border-b border-slate-100">
                        {(overview.dailySeries || []).map((day) => {
                          const pct =
                            maxDailyRevenue > 0
                              ? Math.max(6, Math.round((day.revenue / maxDailyRevenue) * 100))
                              : 6
                          const dLabel = new Date(`${day.date}T00:00:00Z`).toLocaleDateString(
                            'en-IN',
                            { weekday: 'short', timeZone: 'UTC' }
                          )
                          return (
                            <div
                              key={day.date}
                              className="flex-1 h-full flex flex-col items-center justify-end gap-2 group relative"
                            >
                              <div className="absolute -top-9 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 text-white text-[10px] font-medium px-2 py-1 rounded-md whitespace-nowrap pointer-events-none tabular-nums">
                                {formatCurrency(day.revenue)} · {day.orders} ord
                              </div>
                              <div
                                style={{ height: `${pct}%` }}
                                className={`w-full max-w-[38px] rounded-t-md transition-all ${
                                  day.revenue > 0
                                    ? 'bg-slate-900 hover:bg-slate-700'
                                    : 'bg-slate-100'
                                }`}
                              />
                              <span className="text-[11px] font-medium text-slate-500">
                                {dLabel}
                              </span>
                            </div>
                          )
                        })}
                      </div>
                    </div>

                    {/* Expiring / Attention Alerts */}
                    <div className="bg-white border border-slate-200/90 rounded-xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col">
                      <div className="flex items-center justify-between mb-4">
                        <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-amber-600" />
                          <span>Plan Alerts</span>
                        </h2>
                        <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                          {overview.expiringAlerts?.length || 0}
                        </span>
                      </div>

                      {!overview.expiringAlerts?.length ? (
                        <div className="flex-1 flex flex-col items-center justify-center py-8 text-center">
                          <CheckCircle2 className="w-8 h-8 text-emerald-500 mb-2" />
                          <p className="text-xs font-semibold text-slate-700">
                            All plans healthy
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            No pilots expiring within the next 7 days.
                          </p>
                        </div>
                      ) : (
                        <ul className="divide-y divide-slate-100">
                          {overview.expiringAlerts.map((alert) => (
                            <li
                              key={alert.id}
                              className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-slate-900 truncate">
                                  {alert.name}
                                </p>
                                <p className="text-[11px] text-slate-500 mt-0.5">
                                  {alert.daysLeft <= 0
                                    ? `Expired ${Math.abs(alert.daysLeft)}d ago`
                                    : `${alert.daysLeft}d left`}
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  disabled={savingManage}
                                  onClick={() =>
                                    handlePatchRestaurant(
                                      alert.id,
                                      { planStatus: 'active', isActive: true },
                                      `${alert.name} converted to Active`
                                    )
                                  }
                                  className="h-7 px-2.5 rounded-md bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-[11px] font-semibold text-white shrink-0 cursor-pointer"
                                >
                                  Activate
                                </button>
                                <button
                                  type="button"
                                  disabled={savingManage}
                                  onClick={() =>
                                    handlePatchRestaurant(
                                      alert.id,
                                      { extendPilotDays: 30 },
                                      `${alert.name} extended by 30 days`
                                    )
                                  }
                                  className="h-7 px-2.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 shrink-0 cursor-pointer"
                                >
                                  +30 Days
                                </button>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>

                  {/* Recently Onboarded Restaurants */}
                  <div className="bg-white border border-slate-200/90 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                      <h2 className="text-sm font-bold text-slate-900">Recently Onboarded</h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('restaurants')}
                        className="text-xs font-semibold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>View all</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="divide-y divide-slate-100">
                      {(overview.recentRestaurants || []).map((r) => {
                        const fullCafe = restaurants.find((item) => item.id === r.id)
                        return (
                          <div
                            key={r.id}
                            className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-900 truncate">
                                {r.name}
                              </p>
                              <p className="text-xs text-slate-500 mt-0.5 truncate">
                                <span className="font-mono-sa text-[11px]">/{r.slug}</span>
                                {r.city ? ` · ${r.city}` : ''} · Joined {formatDate(r.createdAt)}
                              </p>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <StatusBadge status={r.effectiveStatus} />
                              {fullCafe && (
                                <button
                                  type="button"
                                  onClick={() => openManageDrawer(fullCafe)}
                                  className="text-xs font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
                                >
                                  Manage
                                </button>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* ══════════════════ TAB 2: RESTAURANTS ══════════════════ */}
              {activeTab === 'restaurants' && (
                <div className="space-y-4">
                  {/* Search & Filter Toolbar */}
                  <div className="bg-white border border-slate-200/90 rounded-xl p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                      {[
                        { id: 'all', label: 'All' },
                        { id: 'active', label: 'Active' },
                        { id: 'pilot', label: 'Pilot' },
                        { id: 'expiring', label: 'Expiring Soon' },
                        { id: 'expired', label: 'Expired' },
                        { id: 'suspended', label: 'Suspended' },
                      ].map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setStatusFilter(f.id)}
                          className={`h-8 px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer shrink-0 ${
                            statusFilter === f.id
                              ? 'bg-slate-900 text-white'
                              : 'text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>

                    <div className="relative w-full lg:w-72">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search cafe, owner, city, email..."
                        className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Mobile Card List */}
                  <div className="md:hidden space-y-3">
                    {filteredRestaurants.length === 0 ? (
                      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-xs text-slate-500">
                        No restaurants match your filter.
                      </div>
                    ) : (
                      filteredRestaurants.map((r) => (
                        <article
                          key={r.id}
                          className="bg-white border border-slate-200/90 rounded-xl p-4 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="text-sm font-bold text-slate-900 truncate">
                                {r.name}
                              </h3>
                              <p className="text-[11px] font-mono-sa text-slate-500 truncate mt-0.5">
                                /{r.slug}
                              </p>
                            </div>
                            <StatusBadge status={r.effectiveStatus} />
                          </div>

                          <div className="grid grid-cols-3 gap-2 py-2.5 border-y border-slate-100 text-center">
                            <div>
                              <p className="text-xs font-bold text-slate-900 tabular-nums">
                                {formatCurrency(r.stats?.revenue)}
                              </p>
                              <p className="text-[10px] text-slate-500">GMV</p>
                            </div>
                            <div>
                              <p className="text-xs font-bold text-slate-900 tabular-nums">
                                {r.stats?.ordersCount || 0}
                              </p>
                              <p className="text-[10px] text-slate-500">Orders</p>
                            </div>
                            <div>
                              <p className="text-xs font-bold text-slate-900 tabular-nums">
                                {r.stats?.tablesCount || 0}
                              </p>
                              <p className="text-[10px] text-slate-500">Tables</p>
                            </div>
                          </div>

                          <div className="text-xs text-slate-600 space-y-0.5">
                            <p className="truncate">
                              <span className="text-slate-400">Owner:</span>{' '}
                              {r.owner?.name || '—'} ({r.owner?.email || 'No email'})
                            </p>
                            <p className="text-[11px] text-slate-500">
                              Plan end: {formatDate(r.plan?.pilotEndsAt)}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            {(r.effectiveStatus === 'pilot' || r.effectiveStatus === 'expired') && (
                              <button
                                type="button"
                                disabled={savingManage}
                                onClick={() =>
                                  handlePatchRestaurant(
                                    r.id,
                                    { planStatus: 'active', isActive: true },
                                    `${r.name} converted to Active`
                                  )
                                }
                                className="w-full h-9 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Convert to Active</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openManageDrawer(r)}
                              className="flex-1 h-9 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                            >
                              Manage Cafe
                            </button>
                            <a
                              href={`/r/${r.slug}`}
                              target="_blank"
                              rel="noreferrer"
                              className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold inline-flex items-center gap-1"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>Menu</span>
                            </a>
                          </div>
                        </article>
                      ))
                    )}
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden md:block bg-white border border-slate-200/90 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-200/80 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                            <th className="py-3 px-5">Restaurant</th>
                            <th className="py-3 px-4">Owner</th>
                            <th className="py-3 px-4">Status</th>
                            <th className="py-3 px-4 text-right">Orders</th>
                            <th className="py-3 px-4 text-right">GMV</th>
                            <th className="py-3 px-4 text-right">Tables / Menu</th>
                            <th className="py-3 px-4">Plan End</th>
                            <th className="py-3 px-5 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredRestaurants.length === 0 ? (
                            <tr>
                              <td colSpan={8} className="py-12 text-center text-slate-500">
                                No restaurants match your filter.
                              </td>
                            </tr>
                          ) : (
                            filteredRestaurants.map((r) => (
                              <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                                <td className="py-3.5 px-5 align-middle">
                                  <p className="font-semibold text-slate-900 text-[13px]">
                                    {r.name}
                                  </p>
                                  <p className="text-[11px] font-mono-sa text-slate-500 mt-0.5">
                                    /{r.slug}
                                    {r.city ? ` · ${r.city}` : ''}
                                  </p>
                                </td>
                                <td className="py-3.5 px-4 align-middle">
                                  <p className="font-medium text-slate-800">
                                    {r.owner?.name || '—'}
                                  </p>
                                  <p className="text-[11px] text-slate-500">
                                    {r.owner?.email || '—'}
                                  </p>
                                </td>
                                <td className="py-3.5 px-4 align-middle">
                                  <StatusBadge status={r.effectiveStatus} />
                                </td>
                                <td className="py-3.5 px-4 align-middle text-right font-semibold text-slate-800 tabular-nums">
                                  {r.stats?.ordersCount || 0}
                                </td>
                                <td className="py-3.5 px-4 align-middle text-right font-semibold text-slate-900 tabular-nums">
                                  {formatCurrency(r.stats?.revenue)}
                                </td>
                                <td className="py-3.5 px-4 align-middle text-right text-slate-600 tabular-nums">
                                  {r.stats?.tablesCount || 0} / {r.stats?.menuItemsCount || 0}
                                </td>
                                <td className="py-3.5 px-4 align-middle whitespace-nowrap text-slate-600">
                                  <p>{formatDate(r.plan?.pilotEndsAt)}</p>
                                  {r.daysLeft !== null && r.effectiveStatus === 'pilot' && (
                                    <p
                                      className={`text-[10px] font-semibold ${
                                        r.daysLeft <= 7 ? 'text-amber-700' : 'text-slate-400'
                                      }`}
                                    >
                                      {r.daysLeft <= 0 ? 'Expired' : `${r.daysLeft}d left`}
                                    </p>
                                  )}
                                </td>
                                <td className="py-3.5 px-5 align-middle text-right whitespace-nowrap">
                                  <div className="inline-flex items-center gap-1.5">
                                    {(r.effectiveStatus === 'pilot' || r.effectiveStatus === 'expired') && (
                                      <button
                                        type="button"
                                        disabled={savingManage}
                                        onClick={() =>
                                          handlePatchRestaurant(
                                            r.id,
                                            { planStatus: 'active', isActive: true },
                                            `${r.name} converted to Active`
                                          )
                                        }
                                        className="h-8 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1 transition cursor-pointer"
                                        title="Convert Pilot to Active (Paid)"
                                      >
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        <span>Activate</span>
                                      </button>
                                    )}
                                    <a
                                      href={`/r/${r.slug}`}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="h-8 w-8 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-500 hover:text-slate-900 inline-flex items-center justify-center transition"
                                      title="Open live customer menu"
                                    >
                                      <ExternalLink className="w-3.5 h-3.5" />
                                    </a>
                                    <button
                                      type="button"
                                      onClick={() => openManageDrawer(r)}
                                      className="h-8 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                                    >
                                      <SlidersHorizontal className="w-3 h-3" />
                                      <span>Manage</span>
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* ══════════════════ TAB 3: PILOT LEADS ══════════════════ */}
              {activeTab === 'leads' && (
                <div className="space-y-4">
                  <div className="bg-white border border-slate-200/90 rounded-xl p-3.5 flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {[{ value: 'all', label: 'All Leads' }, ...LEAD_STATUS_OPTIONS].map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setLeadFilter(opt.value)}
                        className={`h-8 px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                          leadFilter === opt.value
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {filteredLeads.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
                      <UserPlus className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="text-sm font-semibold text-slate-700">No pilot leads yet</p>
                      <p className="text-xs text-slate-500 mt-1">
                        Submissions from the landing page pilot form will appear here live.
                      </p>
                    </div>
                  ) : (
                    <div className="bg-white border border-slate-200/90 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden divide-y divide-slate-100">
                      {filteredLeads.map((lead) => (
                        <div
                          key={lead.id}
                          className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 transition"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <h3 className="text-sm font-bold text-slate-900">
                                {lead.restaurantName}
                              </h3>
                              <span className="text-xs text-slate-500">· {lead.name}</span>
                            </div>
                            <div className="flex items-center gap-3 text-xs text-slate-500 flex-wrap">
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <Phone className="w-3 h-3" />
                                {lead.phone}
                              </span>
                              {lead.city && (
                                <span className="inline-flex items-center gap-1">
                                  <MapPin className="w-3 h-3" />
                                  {lead.city}
                                </span>
                              )}
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                {formatDate(lead.createdAt)}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 flex-wrap">
                            <select
                              value={lead.status}
                              onChange={(e) => handleLeadStatus(lead.id, e.target.value)}
                              className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none"
                            >
                              {LEAD_STATUS_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>

                            <a
                              href={`https://wa.me/91${lead.phone}`}
                              target="_blank"
                              rel="noreferrer"
                              className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
                            >
                              <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                              <span>WhatsApp</span>
                            </a>

                            <button
                              type="button"
                              onClick={() => openOnboardModal(lead)}
                              className="h-9 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Onboard</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteLead(lead.id)}
                              aria-label="Delete lead"
                              className="h-9 w-9 rounded-lg border border-slate-200 hover:bg-rose-50 hover:border-rose-200 text-slate-400 hover:text-rose-600 inline-flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ══════════════════ TAB 4: SYSTEM & SECURITY ══════════════════ */}
              {activeTab === 'system' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white border border-slate-200/90 rounded-xl p-6 space-y-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                    <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
                      <Lock className="w-4 h-4 text-slate-700" />
                      <h2 className="text-sm font-bold text-slate-900">
                        Update Super Admin Password
                      </h2>
                    </div>

                    <form onSubmit={handleSaPasswordChange} className="space-y-4">
                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                          Current Password
                        </label>
                        <input
                          type="password"
                          required
                          value={saPwdForm.current}
                          onChange={(e) =>
                            setSaPwdForm((p) => ({ ...p, current: e.target.value }))
                          }
                          className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm focus:border-slate-900 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                          New Password (min 10 chars)
                        </label>
                        <input
                          type="password"
                          required
                          minLength={10}
                          value={saPwdForm.next}
                          onChange={(e) => setSaPwdForm((p) => ({ ...p, next: e.target.value }))}
                          className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm focus:border-slate-900 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                          Confirm New Password
                        </label>
                        <input
                          type="password"
                          required
                          minLength={10}
                          value={saPwdForm.confirm}
                          onChange={(e) =>
                            setSaPwdForm((p) => ({ ...p, confirm: e.target.value }))
                          }
                          className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm focus:border-slate-900 focus:outline-none"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={saPwdLoading}
                        className="h-10 px-5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                      >
                        {saPwdLoading ? 'Updating...' : 'Update Password'}
                      </button>
                    </form>
                  </div>

                  <div className="bg-white border border-slate-200/90 rounded-xl p-6 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                    <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
                      <Activity className="w-4 h-4 text-slate-700" />
                      <h2 className="text-sm font-bold text-slate-900">Platform Status</h2>
                    </div>

                    <dl className="divide-y divide-slate-100 text-xs">
                      <div className="py-3 flex items-center justify-between">
                        <dt className="text-slate-500">Signed-in Account</dt>
                        <dd className="font-semibold text-slate-900">{user?.email}</dd>
                      </div>
                      <div className="py-3 flex items-center justify-between">
                        <dt className="text-slate-500">API Server</dt>
                        <dd className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          {health?.status === 'ok' ? 'Operational' : 'Checking'}
                        </dd>
                      </div>
                      <div className="py-3 flex items-center justify-between">
                        <dt className="text-slate-500">MongoDB Database</dt>
                        <dd className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          {health?.db === 'up' ? 'Connected' : health?.db || 'Unknown'}
                        </dd>
                      </div>
                      <div className="py-3 flex items-center justify-between">
                        <dt className="text-slate-500">Server Uptime</dt>
                        <dd className="font-mono-sa text-slate-700">
                          {health?.uptime ? `${Math.floor(health.uptime / 60)}m` : '—'}
                        </dd>
                      </div>
                      <div className="py-3 flex items-center justify-between">
                        <dt className="text-slate-500">Total Tenants</dt>
                        <dd className="font-semibold text-slate-900 tabular-nums">
                          {overview?.totalRestaurants ?? restaurants.length}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* ══════════════════ ONBOARD NEW RESTAURANT MODAL ══════════════════ */}
      {createOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            className="superadmin-root text-slate-900 fixed inset-0 z-[100] h-[100dvh] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget && !createSubmitting) setCreateOpen(false)
            }}
          >
            <div className="w-full max-w-xl max-h-[92dvh] bg-white border border-slate-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2.5">
                  <Building2 className="w-4 h-4 text-slate-700" />
                  <h2 className="text-sm font-bold text-slate-900">
                    {createdCredentials ? 'Restaurant Onboarded' : 'Onboard New Restaurant'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {createdCredentials ? (
                <div className="p-6 space-y-5 text-xs">
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">
                        {createdCredentials.restaurantName} is live.
                      </p>
                      <p className="mt-0.5 text-emerald-700">
                        Share these credentials with the owner. The temporary password is shown only once.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5 bg-slate-50 border border-slate-200 rounded-xl p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">Customer Menu</span>
                      <span className="font-mono-sa text-slate-900 font-medium">
                        /r/{createdCredentials.slug}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">Owner Email</span>
                      <button
                        type="button"
                        onClick={() => copyText(createdCredentials.ownerEmail, 'new-email')}
                        className="font-mono-sa text-slate-900 font-medium inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {createdCredentials.ownerEmail}
                        {copiedKey === 'new-email' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-slate-400" />
                        )}
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">Temporary Password</span>
                      <button
                        type="button"
                        onClick={() => copyText(createdCredentials.password, 'new-pass')}
                        className="font-mono-sa text-slate-900 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {createdCredentials.password}
                        {copiedKey === 'new-pass' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-slate-400" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          `KhanaPe Login\nCafe: ${createdCredentials.restaurantName}\nEmail: ${createdCredentials.ownerEmail}\nPassword: ${createdCredentials.password}\nAdmin: ${window.location.origin}/admin/login\nMenu: ${window.location.origin}/r/${createdCredentials.slug}`,
                          'new-all'
                        )
                      }
                      className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy All</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCreateOpen(false)}
                      className="h-9 px-4 rounded-lg bg-slate-900 text-white font-semibold cursor-pointer"
                    >
                      Done
                    </button>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleCreateRestaurant}
                  className="p-5 overflow-y-auto flex-1 space-y-4 text-xs"
                >
                  {createError && (
                    <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                      {createError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Restaurant Name *
                      </label>
                      <input
                        required
                        value={createForm.name}
                        onChange={(e) => setCreateForm((p) => ({ ...p, name: e.target.value }))}
                        placeholder="e.g. Gopi Vallabh Cafe"
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm !text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none !bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Custom Slug (optional)
                      </label>
                      <input
                        value={createForm.slug}
                        onChange={(e) => setCreateForm((p) => ({ ...p, slug: e.target.value }))}
                        placeholder="auto-generated"
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm !text-slate-900 placeholder:text-slate-400 font-mono-sa focus:border-slate-900 focus:outline-none !bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Cafe Phone
                      </label>
                      <input
                        value={createForm.phone}
                        onChange={(e) => setCreateForm((p) => ({ ...p, phone: e.target.value }))}
                        placeholder="10-digit mobile"
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm !text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none !bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        City
                      </label>
                      <input
                        value={createForm.city}
                        onChange={(e) => setCreateForm((p) => ({ ...p, city: e.target.value }))}
                        placeholder="e.g. Indore"
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm !text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none !bg-white"
                      />
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Owner Full Name *
                      </label>
                      <input
                        required
                        value={createForm.ownerName}
                        onChange={(e) =>
                          setCreateForm((p) => ({ ...p, ownerName: e.target.value }))
                        }
                        placeholder="Owner name"
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm !text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none !bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Owner Login Email *
                      </label>
                      <input
                        type="email"
                        required
                        value={createForm.ownerEmail}
                        onChange={(e) =>
                          setCreateForm((p) => ({ ...p, ownerEmail: e.target.value }))
                        }
                        placeholder="owner@cafe.com"
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm !text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none !bg-white"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Initial Password (leave empty to auto-generate)
                      </label>
                      <input
                        type="text"
                        value={createForm.ownerPassword}
                        onChange={(e) =>
                          setCreateForm((p) => ({ ...p, ownerPassword: e.target.value }))
                        }
                        placeholder="Min 8 chars or leave empty"
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm !text-slate-900 placeholder:text-slate-400 font-mono-sa focus:border-slate-900 focus:outline-none !bg-white"
                      />
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Plan
                      </label>
                      <select
                        value={createForm.planStatus}
                        onChange={(e) =>
                          setCreateForm((p) => ({ ...p, planStatus: e.target.value }))
                        }
                        className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-sm !text-slate-900 focus:border-slate-900 focus:outline-none"
                      >
                        <option value="pilot">Pilot</option>
                        <option value="active">Active</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Duration (Days)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={365}
                        value={createForm.pilotDays}
                        onChange={(e) =>
                          setCreateForm((p) => ({ ...p, pilotDays: e.target.value }))
                        }
                        className="w-full h-9 px-2.5 rounded-lg border border-slate-200 text-sm !text-slate-900 focus:border-slate-900 focus:outline-none !bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        GST %
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={28}
                        value={createForm.taxPercent}
                        onChange={(e) =>
                          setCreateForm((p) => ({ ...p, taxPercent: e.target.value }))
                        }
                        className="w-full h-9 px-2.5 rounded-lg border border-slate-200 text-sm !text-slate-900 focus:border-slate-900 focus:outline-none !bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Service %
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={20}
                        value={createForm.serviceChargePercent}
                        onChange={(e) =>
                          setCreateForm((p) => ({
                            ...p,
                            serviceChargePercent: e.target.value,
                          }))
                        }
                        className="w-full h-9 px-2.5 rounded-lg border border-slate-200 text-sm !text-slate-900 focus:border-slate-900 focus:outline-none !bg-white"
                      />
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setCreateOpen(false)}
                      className="h-9 px-4 rounded-lg border border-slate-200 bg-white text-slate-700 font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={createSubmitting}
                      className="h-9 px-5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-semibold cursor-pointer"
                    >
                      {createSubmitting ? 'Creating...' : 'Create Restaurant'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>,
          document.body
        )}

      {/* ══════════════════ MANAGE RESTAURANT DRAWER ══════════════════ */}
      {managingCafe &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            className="superadmin-root text-slate-900 fixed inset-0 z-[100] h-[100dvh] bg-slate-900/45 backdrop-blur-xs flex justify-end"
            onClick={(e) => {
              if (e.target === e.currentTarget) closeManageDrawer()
            }}
          >
            <div className="w-full max-w-xl h-full max-h-[100dvh] bg-white border-l border-slate-200 shadow-2xl flex flex-col">
              {/* Header */}
              <div className="px-5 py-4 border-b border-slate-200/80 flex items-start justify-between gap-3 shrink-0">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-base font-bold text-slate-900 truncate">
                      {managingCafe.name}
                    </h2>
                    <StatusBadge status={managingCafe.effectiveStatus} />
                  </div>
                  <p className="text-xs font-mono-sa text-slate-500 mt-0.5 truncate">
                    /r/{managingCafe.slug}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeManageDrawer}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Drawer Sub-tabs */}
              <div className="px-5 border-b border-slate-100 flex items-center gap-4 overflow-x-auto shrink-0">
                {[
                  { id: 'plan', label: 'Plan & Activity' },
                  { id: 'details', label: 'Cafe Details' },
                  { id: 'owner', label: 'Owner & Staff' },
                  { id: 'danger', label: 'Access & Delete' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setDrawerTab(t.id)}
                    className={`py-3 text-xs font-semibold whitespace-nowrap border-b-2 transition cursor-pointer ${
                      drawerTab === t.id
                        ? 'border-slate-900 text-slate-900'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Body */}
              <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
                {detailsLoading ? (
                  <div className="space-y-3">
                    <div className="h-20 bg-slate-100 rounded-xl animate-pulse" />
                    <div className="h-32 bg-slate-100 rounded-xl animate-pulse" />
                  </div>
                ) : (
                  <>
                    {/* Drawer Tab 1: Plan & Activity */}
                    {drawerTab === 'plan' && (
                      <div className="space-y-5">
                        {cafeDetails?.counts && (
                          <div className="grid grid-cols-4 gap-2.5">
                            {[
                              { label: 'Tables', val: cafeDetails.counts.tablesCount },
                              { label: 'Menu', val: cafeDetails.counts.menuItemsCount },
                              { label: 'Staff', val: cafeDetails.counts.staffCount },
                              { label: 'Guests', val: cafeDetails.counts.customersCount },
                            ].map((m) => (
                              <div
                                key={m.label}
                                className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-center"
                              >
                                <p className="text-base font-bold text-slate-900 tabular-nums">
                                  {m.val}
                                </p>
                                <p className="text-[10px] text-slate-500 mt-0.5">{m.label}</p>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <h3 className="font-bold text-slate-900">Plan &amp; Trial Control</h3>
                            {(managingCafe.effectiveStatus === 'pilot' ||
                              managingCafe.effectiveStatus === 'expired') && (
                              <button
                                type="button"
                                disabled={savingManage}
                                onClick={() =>
                                  handlePatchRestaurant(
                                    managingCafe.id,
                                    { planStatus: 'active', isActive: true },
                                    `${managingCafe.name} converted from Pilot to Active`
                                  )
                                }
                                className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Convert to Active</span>
                              </button>
                            )}
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                                Plan Status
                              </label>
                              <select
                                value={planDraft.status}
                                onChange={(e) =>
                                  setPlanDraft((p) => ({ ...p, status: e.target.value }))
                                }
                                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white focus:border-slate-900 focus:outline-none"
                              >
                                <option value="pilot">Pilot</option>
                                <option value="active">Active (Paid)</option>
                                <option value="expired">Expired</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                                End Date
                              </label>
                              <input
                                type="date"
                                value={planDraft.pilotEndsAt}
                                onChange={(e) =>
                                  setPlanDraft((p) => ({ ...p, pilotEndsAt: e.target.value }))
                                }
                                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white focus:border-slate-900 focus:outline-none"
                              />
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 flex-wrap">
                            {[7, 15, 30, 90].map((d) => (
                              <button
                                key={d}
                                type="button"
                                disabled={savingManage}
                                onClick={() =>
                                  handlePatchRestaurant(
                                    managingCafe.id,
                                    { extendPilotDays: d },
                                    `Extended pilot by ${d} days`
                                  )
                                }
                                className="h-8 px-2.5 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold cursor-pointer"
                              >
                                +{d} Days
                              </button>
                            ))}
                          </div>

                          <button
                            type="button"
                            disabled={savingManage}
                            onClick={() =>
                              handlePatchRestaurant(
                                managingCafe.id,
                                {
                                  planStatus: planDraft.status,
                                  pilotEndsAt: planDraft.pilotEndsAt || undefined,
                                },
                                'Plan updated'
                              )
                            }
                            className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-semibold cursor-pointer"
                          >
                            {savingManage ? 'Saving...' : 'Save Plan Settings'}
                          </button>
                        </div>

                        {/* Recent Settled Payments */}
                        <div className="space-y-2">
                          <h3 className="font-bold text-slate-900">Recent Payments</h3>
                          {!cafeDetails?.recentPayments?.length ? (
                            <p className="text-slate-500 py-3">No paid bills recorded yet.</p>
                          ) : (
                            <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
                              {cafeDetails.recentPayments.map((p) => (
                                <div
                                  key={p.id}
                                  className="px-3.5 py-2.5 flex items-center justify-between gap-2"
                                >
                                  <div>
                                    <p className="font-semibold text-slate-900">
                                      Table {p.tableNumber} · {p.customerName}
                                    </p>
                                    <p className="text-[11px] text-slate-500 uppercase">
                                      {p.paymentMethod} · {formatDateTime(p.paidAt)}
                                    </p>
                                  </div>
                                  <span className="font-bold text-slate-900 tabular-nums">
                                    {formatCurrency(p.total)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Drawer Tab 2: Cafe Details */}
                    {drawerTab === 'details' && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault()
                          handlePatchRestaurant(managingCafe.id, editInfo, 'Cafe details saved')
                        }}
                        className="space-y-3.5"
                      >
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Restaurant Name
                          </label>
                          <input
                            required
                            value={editInfo.name}
                            onChange={(e) => setEditInfo((p) => ({ ...p, name: e.target.value }))}
                            className="w-full h-9 px-3 rounded-lg border border-slate-200 focus:border-slate-900 focus:outline-none"
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Phone
                            </label>
                            <input
                              value={editInfo.phone}
                              onChange={(e) =>
                                setEditInfo((p) => ({ ...p, phone: e.target.value }))
                              }
                              className="w-full h-9 px-3 rounded-lg border border-slate-200 focus:border-slate-900 focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              City
                            </label>
                            <input
                              value={editInfo.city}
                              onChange={(e) =>
                                setEditInfo((p) => ({ ...p, city: e.target.value }))
                              }
                              className="w-full h-9 px-3 rounded-lg border border-slate-200 focus:border-slate-900 focus:outline-none"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Email
                          </label>
                          <input
                            type="email"
                            value={editInfo.email}
                            onChange={(e) =>
                              setEditInfo((p) => ({ ...p, email: e.target.value }))
                            }
                            className="w-full h-9 px-3 rounded-lg border border-slate-200 focus:border-slate-900 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Address
                          </label>
                          <textarea
                            rows={2}
                            value={editInfo.address}
                            onChange={(e) =>
                              setEditInfo((p) => ({ ...p, address: e.target.value }))
                            }
                            className="w-full p-3 rounded-lg border border-slate-200 focus:border-slate-900 focus:outline-none"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={savingManage}
                          className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold cursor-pointer"
                        >
                          {savingManage ? 'Saving...' : 'Save Details'}
                        </button>
                      </form>
                    )}

                    {/* Drawer Tab 3: Owner & Staff */}
                    {drawerTab === 'owner' && (
                      <div className="space-y-5">
                        <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                          <h3 className="font-bold text-slate-900 flex items-center gap-2">
                            <KeyRound className="w-4 h-4 text-slate-600" />
                            <span>Reset Owner Password</span>
                          </h3>
                          <p className="text-[11px] text-slate-500">
                            Leave blank to auto-generate a secure password. All active owner sessions will be invalidated.
                          </p>
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={customOwnerPwd}
                              onChange={(e) => setCustomOwnerPwd(e.target.value)}
                              placeholder="Optional custom password (min 8 chars)"
                              className="flex-1 h-9 px-3 rounded-lg border border-slate-200 font-mono-sa focus:border-slate-900 focus:outline-none"
                            />
                            <button
                              type="button"
                              disabled={savingManage}
                              onClick={handleResetOwnerPwd}
                              className="h-9 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold shrink-0 cursor-pointer"
                            >
                              Reset
                            </button>
                          </div>

                          {resetPwdResult && (
                            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-[11px] text-emerald-700 font-medium truncate">
                                  {resetPwdResult.email}
                                </p>
                                <p className="font-mono-sa font-bold text-emerald-900">
                                  {resetPwdResult.password}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => copyText(resetPwdResult.password, 'reset-pwd')}
                                className="h-8 px-2.5 rounded-md bg-white border border-emerald-200 text-emerald-700 font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                              >
                                <Copy className="w-3.5 h-3.5" />
                                <span>{copiedKey === 'reset-pwd' ? 'Copied' : 'Copy'}</span>
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <h3 className="font-bold text-slate-900">
                            Team Accounts ({cafeDetails?.staff?.length || 0})
                          </h3>
                          <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
                            {(cafeDetails?.staff || []).map((member) => (
                              <div
                                key={member.id}
                                className="px-3.5 py-3 flex items-center justify-between gap-3"
                              >
                                <div className="min-w-0">
                                  <p className="font-semibold text-slate-900 truncate">
                                    {member.name}
                                  </p>
                                  <p className="text-[11px] text-slate-500 truncate">
                                    {member.email} · Last login: {formatDateTime(member.lastLoginAt)}
                                  </p>
                                </div>
                                <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-semibold uppercase shrink-0">
                                  {member.role}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Drawer Tab 4: Access & Delete */}
                    {drawerTab === 'danger' && (
                      <div className="space-y-4">
                        <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                          <div className="flex items-center justify-between gap-3">
                            <div>
                              <h3 className="font-bold text-slate-900">Restaurant Access</h3>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                {managingCafe.isActive
                                  ? 'Suspending blocks owner/staff logins and pauses ordering.'
                                  : 'This restaurant is currently suspended.'}
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={savingManage}
                              onClick={() =>
                                handlePatchRestaurant(
                                  managingCafe.id,
                                  { isActive: !managingCafe.isActive },
                                  managingCafe.isActive
                                    ? 'Restaurant suspended'
                                    : 'Restaurant reactivated'
                                )
                              }
                              className={`h-9 px-3.5 rounded-lg font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${
                                managingCafe.isActive
                                  ? 'border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                                  : 'bg-emerald-600 text-white hover:bg-emerald-700'
                              }`}
                            >
                              <Power className="w-3.5 h-3.5" />
                              <span>{managingCafe.isActive ? 'Suspend' : 'Activate'}</span>
                            </button>
                          </div>
                        </div>

                        <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-4 space-y-3">
                          <h3 className="font-bold text-rose-800">Delete Restaurant Permanently</h3>
                          <p className="text-[11px] text-rose-700 leading-relaxed">
                            Removes all users, tables, menu items, orders, payments, and customer records for this cafe. This action cannot be undone.
                          </p>
                          <div>
                            <label className="block text-[11px] font-semibold text-rose-800 mb-1">
                              Type{' '}
                              <span className="font-mono-sa bg-white px-1.5 py-0.5 rounded border border-rose-200">
                                {managingCafe.slug}
                              </span>{' '}
                              to confirm
                            </label>
                            <input
                              value={deleteConfirmSlug}
                              onChange={(e) => setDeleteConfirmSlug(e.target.value)}
                              placeholder={managingCafe.slug}
                              className="w-full h-9 px-3 rounded-lg border border-rose-300 bg-white font-mono-sa focus:border-rose-500 focus:outline-none"
                            />
                          </div>
                          <button
                            type="button"
                            disabled={
                              savingManage || deleteConfirmSlug.trim() !== managingCafe.slug
                            }
                            onClick={handleDeleteRestaurant}
                            className="h-9 px-4 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Permanently Delete</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  )
}
