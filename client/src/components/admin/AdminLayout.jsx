import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Compass,
  ClipboardList,
  UtensilsCrossed,
  Grid3X3,
  Zap,
  BookOpen,
  QrCode,
  Printer,
  Users,
  UserCheck,
  Settings,
  User,
  LogOut,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Volume2,
  VolumeX,
  Sun,
  Moon,
  BellRing,
  Check,
  FileSpreadsheet,
  Receipt,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useSocket } from '../../context/SocketContext'
import { useToast } from '../ui/Toast'
import api, { getTodayStartIso } from '../../services/api'
import {
  isSoundEnabled,
  setSoundEnabled,
  playOrderChime,
  startWaiterAlertLoop,
  stopWaiterAlertLoop,
} from '../../utils/audioAlert'
import { applyBrandColor } from '../../utils/brandTheme'
import { resolveImageUrl } from '../../utils/imageUrl'
import { KhanaPeIcon } from '../shared/KhanaPeLogo'
import BottomSheet from '../ui/BottomSheet'
import GlassSidebarNav from './GlassSidebarNav'

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const { isConnected, subscribe } = useSocket()
  const { success: toastSuccess } = useToast()
  const location = useLocation()
  const navigate = useNavigate()

  // Collapsible sidebar state (persisted in localStorage)
  const [collapsed, setCollapsed] = useState(() => {
    return localStorage.getItem('tabletap_admin_sidebar_collapsed') === 'true'
  })

  // Mobile "More" sheet
  const [showMobileMore, setShowMobileMore] = useState(false)

  // Optional PWA "Add to Home Screen" install prompt
  const [installPromptEvent, setInstallPromptEvent] = useState(null)

  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault()
      setInstallPromptEvent(e)
    }
    const onInstalled = () => setInstallPromptEvent(null)
    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const handleInstallApp = async () => {
    if (!installPromptEvent) return
    installPromptEvent.prompt()
    try {
      await installPromptEvent.userChoice
    } catch {}
    setInstallPromptEvent(null)
  }

  // User menu dropdown
  const [showUserMenu, setShowUserMenu] = useState(false)
  const userMenuRef = useRef(null)

  // Active Waiter Call Alerts (keeps ringing until Attend is clicked)
  const [activeWaiterAlerts, setActiveWaiterAlerts] = useState([])

  // Spinning compass & sidebar landing shake state
  const [compassDeg, setCompassDeg] = useState(0)
  const [barShaking, setBarShaking] = useState(false)
  const shakeTimerRef = useRef(null)

  const handleTabLand = useCallback(() => {
    setCompassDeg((d) => d + 360)
    setBarShaking(false)
    if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current)
    requestAnimationFrame(() => {
      setBarShaking(true)
      shakeTimerRef.current = setTimeout(() => setBarShaking(false), 190)
    })
  }, [])

  useEffect(() => {
    return () => {
      if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current)
    }
  }, [])

  // Theme state: 'light' | 'dark' (persisted in localStorage)
  const [restaurantLogoUrl, setRestaurantLogoUrl] = useState(
    () => api.getCached('/api/restaurant/me')?.data?.restaurant?.logoUrl || ''
  )
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('tabletap_admin_theme') === 'dark' ? 'dark' : 'light'
    } catch {
      return 'light'
    }
  })
  const isDark = theme === 'dark'

  // Mirror dark mode class onto body (for portaled dialogs) + lock mobile app viewport + sync status-bar theme color
  useEffect(() => {
    document.body.classList.toggle('admin-dark', isDark)
    document.documentElement.classList.add('admin-app-locked')
    document.body.classList.add('admin-app-locked')

    const themeMeta = document.querySelector('meta[name="theme-color"]')
    if (themeMeta) {
      themeMeta.setAttribute('content', isDark ? '#0f172a' : '#f5f4f0')
    }

    return () => {
      document.body.classList.remove('admin-dark')
      document.documentElement.classList.remove('admin-app-locked')
      document.body.classList.remove('admin-app-locked')
      if (themeMeta) {
        themeMeta.setAttribute('content', '#0d0d0d')
      }
    }
  }, [isDark])

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark'
      try {
        localStorage.setItem('tabletap_admin_theme', next)
      } catch {}
      return next
    })
  }

  // Sound toggle state
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled())

  const handleToggleSound = () => {
    const next = !soundOn
    setSoundOn(next)
    setSoundEnabled(next)
    if (next) {
      playOrderChime()
    }
  }

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev
      localStorage.setItem('tabletap_admin_sidebar_collapsed', String(next))
      return next
    })
  }

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setShowUserMenu(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [])

  const role = user?.role || 'staff'
  const isManagerial = ['owner', 'manager', 'reception'].includes(role)
  const isOwnerOrManager = ['owner', 'manager'].includes(role)
  const isOwner = role === 'owner'

  // Background prefetch all role-allowed admin endpoints so tab switches render instantly
  useEffect(() => {
    if (!user) return

    const urls = [
      '/api/orders?active=true',
      '/api/service-requests',
      '/api/menu-items',
      '/api/categories',
    ]

    if (['owner', 'manager', 'reception'].includes(user.role)) {
      urls.push(
        `/api/orders?status=served&since=${getTodayStartIso()}`,
        '/api/tables/status',
        '/api/guests'
      )
    }
    if (['owner', 'manager'].includes(user.role)) {
      urls.push(
        '/api/reports/summary?range=today',
        '/api/reports/detailed?range=today',
        '/api/restaurant/me',
        '/api/tables',
        '/api/tables/qr/all'
      )
    }
    if (user.role === 'owner') {
      urls.push('/api/staff')
    }

    urls.forEach((url) => api.prefetch(url))

    // Apply restaurant brand color & logo to admin UI
    const cachedRest = api.getCached('/api/restaurant/me')?.data?.restaurant
    if (cachedRest?.settings?.brandColor) {
      applyBrandColor(cachedRest.settings.brandColor)
    }
    if (cachedRest?.logoUrl) {
      setRestaurantLogoUrl(cachedRest.logoUrl)
    }
    api
      .get('/api/restaurant/me')
      .then((res) => {
        const rest = res.data?.restaurant
        if (rest?.settings?.brandColor) applyBrandColor(rest.settings.brandColor)
        if (rest?.logoUrl !== undefined) setRestaurantLogoUrl(rest.logoUrl || '')
      })
      .catch(() => {})
  }, [user])

  // Keep cached admin data fresh in background when live socket events arrive
  useEffect(() => {
    const unsubNew = subscribe('order:new', () => {
      api.clearCache(['/api/orders', '/api/tables/status', '/api/reports', '/api/guests'])
    })
    const unsubUpdate = subscribe('order:updated', () => {
      api.clearCache(['/api/orders', '/api/tables/status', '/api/reports'])
    })
    const unsubClosed = subscribe('session:closed', () => {
      api.clearCache(['/api/tables/status', '/api/orders', '/api/reports', '/api/sessions'])
    })
    const unsubAvail = subscribe('menu:availability', () => {
      api.clearCache(['/api/menu-items'])
    })
    const unsubGuest = subscribe('guest:updated', () => {
      api.clearCache(['/api/guests'])
    })
    const unsubWaiter = subscribe('waiter:called', (payload) => {
      // Service section temporarily paused for owner/manager — only alert staff roles
      if (user?.role !== 'staff') return
      api.clearCache(['/api/service-requests'])
      const id = payload?.requestId || `waiter_${Date.now()}_${payload?.tableNumber || ''}`
      setActiveWaiterAlerts((prev) => {
        if (prev.some((a) => a.id === id)) return prev
        return [
          {
            id,
            requestId: payload?.requestId || null,
            tableNumber: payload?.tableNumber || '',
            tableLabel: payload?.tableLabel || `Table ${payload?.tableNumber || ''}`,
            message: payload?.message || 'Customer requested a waiter',
            requestedAt: payload?.requestedAt || new Date().toISOString(),
          },
          ...prev,
        ]
      })
      startWaiterAlertLoop()
    })
    const unsubBillPay = subscribe('bill:payment_requested', (payload) => {
      api.clearCache(['/api/service-requests'])
      playOrderChime()
      const methodLabel = String(payload?.method || 'upi').replace('_', ' ').toUpperCase()
      const payerSuffix = payload?.payerName ? ` (${payload.payerName})` : ''
      const tipSuffix = payload?.tipAmount > 0 ? ` • Tip ₹${payload.tipAmount}` : ''
      toastSuccess(
        `Table ${payload?.tableNumber || ''} wants to pay ₹${payload?.amount || 0} via ${methodLabel}${payerSuffix}${tipSuffix}`
      )
    })
    const unsubServiceUpdated = subscribe('service_request:updated', (payload) => {
      api.clearCache(['/api/service-requests'])
      if (payload?.status === 'done' && payload?.requestId) {
        setActiveWaiterAlerts((prev) => {
          const next = prev.filter((a) => a.requestId !== payload.requestId && a.id !== payload.requestId)
          if (next.length === 0) {
            stopWaiterAlertLoop()
          }
          return next
        })
      }
    })
    return () => {
      unsubNew()
      unsubUpdate()
      unsubClosed()
      unsubAvail()
      unsubGuest()
      unsubWaiter()
      unsubBillPay()
      unsubServiceUpdated()
      stopWaiterAlertLoop()
    }
  }, [subscribe, toastSuccess])

  const handleAttendAlert = async (alertItem) => {
    setActiveWaiterAlerts((prev) => {
      const next = prev.filter((a) => a.id !== alertItem.id)
      if (next.length === 0) {
        stopWaiterAlertLoop()
      }
      return next
    })
    if (alertItem?.requestId) {
      try {
        await api.patch(`/api/service-requests/${alertItem.requestId}/done`)
        api.clearCache(['/api/service-requests'])
      } catch {}
    }
  }

  // Navigation Items — ordered by daily priority for cafe owners & staff
  const primaryItems = useMemo(
    () => [
      ...(isOwnerOrManager
        ? [
            {
              path: '/admin/home',
              label: 'Home',
              icon: Compass,
              desc: 'Today overview & charts',
              spinOnLand: true,
            },
          ]
        : []),
      ...(isManagerial
        ? [
            {
              path: '/admin/orders',
              label: 'Orders',
              icon: ClipboardList,
              desc: 'Live orders counter',
            },
            {
              path: '/admin/billing',
              label: 'Billing',
              icon: Receipt,
              desc: 'POS bills, Cash & UPI QR',
            },
          ]
        : []),
      ...(isOwnerOrManager
        ? [
            {
              path: '/admin/menu',
              label: 'Menu',
              icon: BookOpen,
              desc: 'Dishes, photos & toggles',
            },
            {
              path: '/admin/setup/tables',
              label: 'Tables & QR',
              icon: QrCode,
              desc: 'Add tables & print QR',
            },
          ]
        : []),
      ...(isManagerial
        ? [
            {
              path: '/admin/tables',
              label: 'Tables',
              icon: Grid3X3,
              desc: 'Table floor & bills',
            },
            {
              path: '/admin/guests',
              label: 'Guests',
              icon: UserCheck,
              desc: 'Repeat & lapsed guests',
            },
          ]
        : []),
    ],
    [isOwnerOrManager, isManagerial]
  )

  const secondaryItems = useMemo(
    () => [
      ...(isOwnerOrManager
        ? [
            {
              path: '/admin/reports',
              label: 'Report & CSV',
              icon: FileSpreadsheet,
              desc: 'Sales, GST, payments & CSV',
            },
          ]
        : []),
      // Service section hidden for owner/manager/reception; visible only to specific staff/waiter roles
      ...(role === 'staff'
        ? [
            {
              path: '/admin/service',
              label: 'Waiter',
              icon: UtensilsCrossed,
              desc: 'Waiter station & table bells',
            },
          ]
        : []),
    ],
    [isOwnerOrManager, role]
  )

  const personalItems = useMemo(
    () => [
      {
        path: '/admin/account',
        label: 'My Account',
        icon: User,
        desc: 'Profile & security',
      },
      ...(isOwner
        ? [
            {
              path: '/admin/settings',
              label: 'Settings',
              icon: Settings,
              desc: 'Profile, staff & taxes',
            },
          ]
        : []),
    ],
    [isOwner]
  )

  const navSections = useMemo(
    () =>
      [
        { title: 'Main', items: primaryItems },
        { title: 'More', items: secondaryItems },
        { title: 'Account', items: personalItems },
      ].filter((sec) => sec.items.length > 0),
    [primaryItems, secondaryItems, personalItems]
  )

  // Page titles by path
  const getPageTitle = (pathname) => {
    if (pathname.includes('/admin/home')) return 'Home Overview'
    if (pathname.includes('/admin/reports')) return 'Report & CSV'
    if (pathname.includes('/admin/orders')) return 'Orders Counter'
    if (pathname.includes('/admin/service')) {
      return role === 'staff' ? 'Waiter Station' : 'Waiter & Floor Service'
    }
    if (pathname.includes('/admin/tables')) return 'Tables & Live Billing'
    if (pathname.includes('/admin/billing')) return 'Billing & Payments'
    if (pathname.includes('/admin/guests')) return 'Guests & Regulars'
    if (pathname.includes('/admin/availability')) return 'Menu Availability Toggles'
    if (pathname.includes('/admin/menu')) return 'Digital Menu'
    if (pathname.includes('/admin/setup/tables')) return 'Restaurant Tables Setup'
    if (pathname.includes('/admin/setup/qr-print')) return 'Print Table QR Cards'
    if (pathname.includes('/admin/staff')) return 'Staff & Permissions'
    if (pathname.includes('/admin/settings')) return 'Restaurant Settings'
    if (pathname.includes('/admin/account')) return 'My Account & Security'
    return 'Admin Dashboard'
  }

  // Mobile Bottom Navigation: top 4 priority items + More button
  const mobileNavItems = [
    ...(isOwnerOrManager ? [{ path: '/admin/home', label: 'Home', icon: Compass }] : []),
    ...(isManagerial ? [{ path: '/admin/orders', label: 'Orders', icon: ClipboardList }] : []),
    ...(isManagerial ? [{ path: '/admin/billing', label: 'Billing', icon: Receipt }] : []),
    ...(isOwnerOrManager ? [{ path: '/admin/menu', label: 'Menu', icon: BookOpen }] : []),
    ...(role === 'staff' ? [{ path: '/admin/service', label: 'Waiter', icon: UtensilsCrossed }] : []),
  ].slice(0, 4)

  const isOnMorePage =
    location.pathname.startsWith('/admin/') &&
    !mobileNavItems.some((item) => location.pathname === item.path)

  const handleLogout = async () => {
    try {
      await logout()
      navigate('/admin/login')
    } catch (e) {
      navigate('/admin/login')
    }
  }

  return (
    <div
      className={`admin-midnight-ice admin-shell-root min-h-[100dvh] md:h-screen w-full md:overflow-hidden flex flex-col antialiased transition-colors duration-150 relative ${
        isDark ? 'admin-dark' : ''
      }`}
    >
      <div className="admin-shell-row flex flex-1 md:min-h-0 relative md:overflow-hidden">
        {/* Desktop & Tablet Flat Midnight Ice Sidebar (224px) */}
        <aside
          className={`mi-sidebar hidden md:flex flex-col min-h-0 transition-all duration-150 shrink-0 z-30 relative overflow-hidden ${
            collapsed ? 'w-[68px]' : 'w-56'
          }`}
        >
          {/* Sidebar Header: KhanaPe + POS badge */}
          <div
            className={`h-14 px-4 flex items-center justify-between border-b ${
              isDark ? 'border-[#1E4D8C]' : 'border-[#C5DCF0]'
            }`}
          >
            <Link
              to={isOwnerOrManager ? '/admin/home' : '/admin/orders'}
              className="flex items-center gap-2.5 overflow-hidden"
            >
              {restaurantLogoUrl ? (
                <img
                  src={resolveImageUrl(restaurantLogoUrl)}
                  alt={user?.restaurant?.name || 'Cafe logo'}
                  className="w-7 h-7 rounded-[6px] object-cover border border-[#C5DCF0] shrink-0 bg-white"
                />
              ) : (
                <KhanaPeIcon className="w-7 h-7 shrink-0" />
              )}
              {!collapsed && (
                <span className="flex items-center gap-2 min-w-0">
                    <span
                      className={`font-bold text-[15px] tracking-[-0.02em] truncate inline-flex items-baseline ${
                        isDark ? 'text-white' : 'text-[#0B1230]'
                      }`}
                    >
                      <span>Khanape</span>
                      <span className="inline-block w-[4px] h-[4px] rounded-full bg-[#FF981A] mx-[1.5px] shrink-0" />
                      <span>in</span>
                    </span>
                  <span
                    className={`text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-[4px] border shrink-0 ${
                      isDark
                        ? 'bg-[#0B346E] text-[#C1E8FF] border-[#1E4D8C]'
                        : 'bg-[#E6F2FC] text-[#052659] border-[#C5DCF0]'
                    }`}
                  >
                    POS
                  </span>
                </span>
              )}
            </Link>
            <button
              type="button"
              onClick={toggleCollapsed}
              className={`p-1 rounded-[6px] transition shrink-0 ${
                isDark
                  ? 'text-[#7DA0CA] hover:text-[#F0F7FF] hover:bg-[#0B346E]'
                  : 'text-[#5483B3] hover:text-[#021024] hover:bg-[#E6F2FC]'
              }`}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>

          {/* Flat Crisp Midnight Ice Navigation */}
          <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5">
            {navSections.map((section) => (
              <div key={section.title} className="space-y-0.5">
                {!collapsed && (
                  <p
                    className={`px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] ${
                      isDark ? 'text-[#5483B3]' : 'text-[#5483B3]'
                    }`}
                  >
                    {section.title}
                  </p>
                )}
                {section.items.map((item) => {
                  const Icon = item.icon
                  const isActive =
                    location.pathname === item.path ||
                    (item.path === '/admin/orders' && location.pathname === '/admin')
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      title={collapsed ? item.label : undefined}
                      className={`mi-nav-item flex items-center gap-2.5 h-9 px-2.5 ${
                        collapsed ? 'justify-center px-0' : ''
                      } ${isActive ? 'mi-nav-item-active' : ''}`}
                    >
                      <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </Link>
                  )
                })}
              </div>
            ))}
          </nav>

          {/* Sidebar Footer: Live Cafe Status + Theme Toggle + Sign Out */}
          <div
            className={`p-3 border-t space-y-2 ${
              isDark ? 'border-[#1E4D8C]' : 'border-[#C5DCF0]'
            }`}
          >
            {!collapsed && (
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="min-w-0">
                  <p
                    className={`text-xs font-semibold truncate leading-tight ${
                      isDark ? 'text-[#F0F7FF]' : 'text-[#021024]'
                    }`}
                  >
                    {user?.restaurant?.name || 'KhanaPe Cafe'}
                  </p>
                  <p className="text-[11px] text-[#5483B3] uppercase tracking-wider mt-0.5">
                    {role}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] bg-[#ECFDF3] text-[#15803D] text-[10px] font-semibold shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#15803D]" />
                  Live
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              className={`w-full flex items-center gap-2.5 h-8 px-2.5 rounded-[6px] text-xs font-semibold transition cursor-pointer border ${
                isDark
                  ? 'bg-[#0B346E] hover:bg-[#124285] text-[#F0F7FF] border-[#1E4D8C]'
                  : 'bg-[#E6F2FC] hover:bg-[#C1E8FF] text-[#052659] border-[#C5DCF0]'
              } ${collapsed ? 'justify-center px-0' : 'justify-between'}`}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-pressed={isDark}
            >
              <span className="flex items-center gap-2 min-w-0">
                {isDark ? (
                  <Sun className="w-3.5 h-3.5 text-[#C1E8FF] shrink-0" strokeWidth={1.75} />
                ) : (
                  <Moon className="w-3.5 h-3.5 text-[#052659] shrink-0" strokeWidth={1.75} />
                )}
                {!collapsed && (
                  <span className="truncate">{isDark ? 'Light Mode' : 'Dark Mode'}</span>
                )}
              </span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className={`w-full flex items-center gap-2.5 h-8 px-2.5 rounded-[6px] text-xs font-semibold transition cursor-pointer ${
                isDark
                  ? 'text-[#7DA0CA] hover:text-[#FDA4AF] hover:bg-rose-500/10'
                  : 'text-[#5483B3] hover:text-[#B91C1C] hover:bg-[#FEF2F2]'
              } ${collapsed ? 'justify-center px-0' : ''}`}
              title="Sign out"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
              {!collapsed && <span>Sign Out</span>}
            </button>
          </div>
        </aside>

        {/* Main Content Area — Natural smooth scroll on mobile, fixed shell on desktop */}
        <div className="admin-shell-col flex-1 flex flex-col min-w-0 md:min-h-0 md:overflow-hidden">
          {/* Top App Bar */}
          <header
            className={`sticky top-0 min-h-[58px] pt-[env(safe-area-inset-top)] md:pt-0 md:h-16 border-b px-3.5 sm:px-6 flex items-center justify-between gap-2 shrink-0 z-30 transition-colors ${
              isDark
                ? 'bg-[#052659] border-[#1E4D8C]'
                : 'bg-white border-[#C5DCF0]'
            }`}
          >
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
              {/* Mobile Brand Logo */}
              <div className="md:hidden flex items-center gap-2 shrink-0">
                {restaurantLogoUrl ? (
                  <img
                    src={resolveImageUrl(restaurantLogoUrl)}
                    alt={user?.restaurant?.name || 'Cafe logo'}
                    className="w-7 h-7 rounded-[6px] object-cover border border-[#C5DCF0] bg-white"
                  />
                ) : (
                  <KhanaPeIcon className="w-7 h-7" />
                )}
              </div>

              {/* Page Title */}
              <h1
                className={`text-sm sm:text-lg font-bold tracking-tight truncate ${
                  isDark ? 'text-white' : 'text-slate-900'
                }`}
              >
                {getPageTitle(location.pathname)}
              </h1>
            </div>

            {/* Top Right Controls */}
            <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
              {/* Quick Theme Toggle (always accessible on mobile & desktop topbar) */}
              <button
                type="button"
                onClick={toggleTheme}
                className={`p-2 rounded-xl border transition cursor-pointer ${
                  isDark
                    ? 'bg-white/10 border-white/15 text-amber-300 hover:bg-white/15'
                    : 'bg-white/80 border-slate-200 text-slate-600 hover:border-orange-300 hover:text-orange-600'
                }`}
                title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              {/* Sound Toggle (chime on new orders) */}
              <button
                type="button"
                onClick={handleToggleSound}
                className={`p-2 rounded-xl border transition cursor-pointer ${
                  soundOn
                    ? isDark
                      ? 'bg-white/10 border-white/15 text-orange-400 hover:bg-white/15'
                      : 'bg-white/80 border-slate-200 text-slate-600 hover:border-orange-300 hover:text-orange-600'
                    : isDark
                    ? 'bg-white/5 border-white/10 text-slate-500'
                    : 'bg-slate-100 border-slate-200 text-slate-400'
                }`}
                title={soundOn ? 'Order chime enabled (click to mute)' : 'Order chime muted (click to unmute)'}
                aria-label={soundOn ? 'Mute sound' : 'Unmute sound'}
              >
                {soundOn ? <Volume2 className="w-4 h-4 text-orange-500" /> : <VolumeX className="w-4 h-4" />}
              </button>

              {/* User Dropdown Menu */}
              <div className="relative" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className={`flex items-center gap-2 p-1.5 rounded-xl border transition focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer ${
                    isDark
                      ? 'bg-white/10 border-white/15 hover:bg-white/15'
                      : 'bg-white/80 border-slate-200 hover:border-slate-300'
                  }`}
                  aria-expanded={showUserMenu}
                  aria-haspopup="true"
                >
                  {restaurantLogoUrl ? (
                    <img
                      src={resolveImageUrl(restaurantLogoUrl)}
                      alt={user?.restaurant?.name || 'Cafe logo'}
                      className="w-7 h-7 rounded-[6px] object-cover border border-[#C5DCF0] bg-white shrink-0"
                    />
                  ) : (
                    <div className="w-7 h-7 rounded-[6px] bg-[#E6F2FC] text-[#052659] border border-[#C5DCF0] font-bold text-xs flex items-center justify-center uppercase">
                      {user?.name ? user.name.substring(0, 2) : 'U'}
                    </div>
                  )}
                  <span
                    className={`hidden lg:inline text-xs font-semibold max-w-[120px] truncate ${
                      isDark ? 'text-slate-200' : 'text-slate-700'
                    }`}
                  >
                    {user?.name || 'Account'}
                  </span>
                </button>

                {showUserMenu && (
                  <div
                    className={`absolute right-0 mt-2 w-56 rounded-2xl shadow-modal border py-2 z-50 animate-scale-in backdrop-blur-xl ${
                      isDark
                        ? 'bg-slate-900/95 border-white/15 text-slate-100'
                        : 'bg-white/95 border-slate-200/90 text-slate-900'
                    }`}
                  >
                    <div className={`px-4 py-2 border-b ${isDark ? 'border-white/10' : 'border-slate-100'}`}>
                      <p className={`text-xs font-bold truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        {user?.name || 'User'}
                      </p>
                      <p className={`text-[11px] truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        {user?.email}
                      </p>
                      <span className="inline-block mt-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-[4px] bg-[#E6F2FC] text-[#052659] border border-[#C5DCF0]">
                        {role}
                      </span>
                    </div>

                    <div className="py-1">
                      <Link
                        to="/admin/account"
                        onClick={() => setShowUserMenu(false)}
                        className={`flex items-center gap-2.5 px-4 py-2 text-xs font-medium transition ${
                          isDark ? 'text-slate-200 hover:bg-white/10' : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <User className="w-4 h-4 text-slate-400" />
                        <span>My Account</span>
                      </Link>
                      {isOwner && (
                        <Link
                          to="/admin/settings"
                          onClick={() => setShowUserMenu(false)}
                          className={`flex items-center gap-2.5 px-4 py-2 text-xs font-medium transition ${
                            isDark ? 'text-slate-200 hover:bg-white/10' : 'text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <Settings className="w-4 h-4 text-slate-400" />
                          <span>Restaurant Settings</span>
                        </Link>
                      )}
                    </div>

                    <div className={`border-t pt-1 ${isDark ? 'border-white/10' : 'border-slate-100'}`}>
                      <button
                        type="button"
                        onClick={() => {
                          setShowUserMenu(false)
                          handleLogout()
                        }}
                        className={`w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-rose-500 transition ${
                          isDark ? 'hover:bg-rose-500/10' : 'hover:bg-rose-50'
                        }`}
                      >
                        <LogOut className="w-4 h-4 text-rose-500" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* Page Body — Smooth native vertical scroll on mobile & desktop */}
          <main className="admin-shell-main flex-1 md:min-h-0 md:overflow-y-auto overflow-x-hidden p-3.5 pb-24 sm:p-6 md:pb-8 lg:p-8">
            <div key={location.pathname} className="animate-fade-in max-w-7xl mx-auto">
              <Outlet />
            </div>
          </main>

          {/* Phone Bottom App Navigation Bar — Fixed & ALWAYS visible above Chrome bar */}
          <nav
            aria-label="Mobile Navigation"
            className={`md:hidden fixed bottom-0 left-0 right-0 border-t z-40 px-1.5 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] transition-colors ${
              isDark
                ? 'bg-[#052659] border-[#1E4D8C]'
                : 'bg-white border-[#C5DCF0]'
            }`}
          >
            <div className="flex items-center justify-around">
              {mobileNavItems.map((item) => {
                const Icon = item.icon
                const isActive = location.pathname === item.path
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex flex-col items-center justify-center gap-1 py-1.5 px-2.5 rounded-[6px] min-w-[58px] min-h-[46px] transition select-none ${
                      isActive
                        ? isDark
                          ? 'bg-[#124285] text-[#C1E8FF] font-semibold'
                          : 'bg-[#C1E8FF] text-[#021024] font-semibold'
                        : isDark
                        ? 'text-[#7DA0CA] hover:text-[#F0F7FF] font-medium'
                        : 'text-[#5483B3] hover:text-[#021024] font-medium'
                    }`}
                  >
                    <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.75} />
                    <span className="text-[10px] leading-none">{item.label}</span>
                  </Link>
                )
              })}

              {/* More Button */}
              <button
                type="button"
                onClick={() => setShowMobileMore(true)}
                className={`flex flex-col items-center justify-center gap-1 py-1.5 px-2.5 rounded-[6px] min-w-[58px] min-h-[46px] transition select-none cursor-pointer ${
                  showMobileMore || isOnMorePage
                    ? isDark
                      ? 'bg-[#124285] text-[#C1E8FF] font-semibold'
                      : 'bg-[#C1E8FF] text-[#021024] font-semibold'
                    : isDark
                    ? 'text-[#7DA0CA] hover:text-[#F0F7FF] font-medium'
                    : 'text-[#5483B3] hover:text-[#021024] font-medium'
                }`}
                aria-label="More navigation items"
              >
                <MoreHorizontal className="w-[18px] h-[18px] shrink-0" strokeWidth={1.75} />
                <span className="text-[10px] leading-none">More</span>
              </button>
            </div>
          </nav>

          {/* Floating Waiter Call Alert Banner (Rings until Attend is clicked) */}
          {activeWaiterAlerts.length > 0 && (
            <div
              role="alertdialog"
              aria-live="assertive"
              className="fixed top-20 right-4 left-4 sm:left-auto sm:w-96 z-50 space-y-2.5 animate-slide-up"
            >
              {activeWaiterAlerts.map((alertItem) => (
                <div
                  key={alertItem.id}
                  className="rounded-2xl bg-slate-900 text-white border-2 border-orange-500 shadow-2xl shadow-orange-500/30 p-4 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-orange-500 text-white flex items-center justify-center shrink-0 animate-pulse">
                      <BellRing className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-black tracking-tight text-white truncate">
                        Table {String(alertItem.tableNumber).padStart(2, '0')} • Service Bell
                      </p>
                      <p className="text-xs text-orange-200 truncate mt-0.5">
                        {alertItem.message}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAttendAlert(alertItem)}
                    className="min-h-[42px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white font-extrabold text-xs flex items-center gap-1.5 shrink-0 shadow-md cursor-pointer transition"
                  >
                    <Check className="w-4 h-4" />
                    <span>Attend</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile "More" BottomSheet */}
      <BottomSheet
        isOpen={showMobileMore}
        onClose={() => setShowMobileMore(false)}
        title="More Sections"
        subtitle={user?.restaurant?.name || 'Restaurant Management'}
      >
        <div className="space-y-4 py-1">
          {/* Operations Extra */}
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
              Operations & Menu
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {isOwnerOrManager && (
                <Link
                  to="/admin/reports"
                  onClick={() => setShowMobileMore(false)}
                  className={`flex items-center gap-2.5 p-3 min-h-[48px] rounded-xl border transition ${
                    location.pathname === '/admin/reports'
                      ? 'border-[#052659] bg-[#C1E8FF] text-[#021024]'
                      : 'border-slate-200 bg-slate-50/50 hover:bg-[#E6F2FC] hover:border-[#5483B3]'
                  }`}
                >
                  <FileSpreadsheet className="w-4 h-4 text-[#052659] shrink-0" />
                  <span className="text-xs font-semibold text-slate-800 truncate">Report & CSV</span>
                </Link>
              )}
              {isManagerial && (
                <Link
                  to="/admin/guests"
                  onClick={() => setShowMobileMore(false)}
                  className={`flex items-center gap-2.5 p-3 min-h-[48px] rounded-xl border transition ${
                    location.pathname === '/admin/guests'
                      ? 'border-[#052659] bg-[#C1E8FF] text-[#021024]'
                      : 'border-slate-200 bg-slate-50/50 hover:bg-[#E6F2FC] hover:border-[#5483B3]'
                  }`}
                >
                  <UserCheck className="w-4 h-4 text-[#052659] shrink-0" />
                  <span className="text-xs font-semibold text-slate-800 truncate">Guests</span>
                </Link>
              )}
              {isOwnerOrManager && (
                <Link
                  to="/admin/menu"
                  onClick={() => setShowMobileMore(false)}
                  className={`flex items-center gap-2.5 p-3 min-h-[48px] rounded-xl border transition ${
                    location.pathname === '/admin/menu'
                      ? 'border-[#052659] bg-[#C1E8FF] text-[#021024]'
                      : 'border-slate-200 bg-slate-50/50 hover:bg-[#E6F2FC] hover:border-[#5483B3]'
                  }`}
                >
                  <BookOpen className="w-4 h-4 text-[#052659] shrink-0" />
                  <span className="text-xs font-semibold text-slate-800 truncate">Dish Catalog</span>
                </Link>
              )}
            </div>
          </div>

          {/* Setup Section */}
          {isOwnerOrManager && (
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                Setup & QR
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  to="/admin/setup/tables"
                  onClick={() => setShowMobileMore(false)}
                  className={`flex items-center gap-2.5 p-3 min-h-[48px] rounded-xl border transition ${
                    location.pathname === '/admin/setup/tables'
                      ? 'border-[#052659] bg-[#C1E8FF] text-[#021024]'
                      : 'border-slate-200 bg-slate-50/50 hover:bg-[#E6F2FC] hover:border-[#5483B3]'
                  }`}
                >
                  <QrCode className="w-4 h-4 text-[#052659] shrink-0" />
                  <span className="text-xs font-semibold text-slate-800 truncate">Tables & QR</span>
                </Link>
                {isOwner && (
                  <>
                    <Link
                      to="/admin/settings"
                      onClick={() => setShowMobileMore(false)}
                      className={`flex items-center gap-2.5 p-3 min-h-[48px] rounded-xl border transition ${
                        location.pathname === '/admin/settings'
                          ? 'border-[#052659] bg-[#C1E8FF] text-[#021024]'
                          : 'border-slate-200 bg-slate-50/50 hover:bg-[#E6F2FC] hover:border-[#5483B3]'
                      }`}
                    >
                      <Settings className="w-4 h-4 text-[#052659] shrink-0" />
                      <span className="text-xs font-semibold text-slate-800 truncate">Settings</span>
                    </Link>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Account, App Preferences & Sign out */}
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
              App & Account
            </p>
            <div className="space-y-2">
              {/* Quick Preferences Row: Dark Mode + Order Chime */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="flex items-center justify-center gap-2 p-3 min-h-[46px] rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-[#E6F2FC] transition cursor-pointer"
                >
                  {isDark ? (
                    <Sun className="w-4 h-4 text-amber-400 shrink-0" />
                  ) : (
                    <Moon className="w-4 h-4 text-slate-600 shrink-0" />
                  )}
                  <span className="text-xs font-semibold text-slate-800">
                    {isDark ? 'Light Mode' : 'Dark Mode'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleSound}
                  className="flex items-center justify-center gap-2 p-3 min-h-[46px] rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-[#E6F2FC] transition cursor-pointer"
                >
                  {soundOn ? (
                    <Volume2 className="w-4 h-4 text-orange-500 shrink-0" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                  <span className="text-xs font-semibold text-slate-800">
                    {soundOn ? 'Sound On' : 'Sound Off'}
                  </span>
                </button>
              </div>

              {installPromptEvent && (
                <button
                  type="button"
                  onClick={handleInstallApp}
                  className="w-full flex items-center justify-center gap-2 p-3 min-h-[46px] rounded-xl border border-[#052659] bg-[#E6F2FC] text-[#021024] font-bold text-xs hover:bg-[#C1E8FF] transition cursor-pointer"
                >
                  <Compass className="w-4 h-4 text-[#052659] shrink-0" />
                  <span>Install KhanaPe App on Home Screen</span>
                </button>
              )}

              <Link
                to="/admin/account"
                onClick={() => setShowMobileMore(false)}
                className="flex items-center justify-between p-3 min-h-[48px] rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-[#E6F2FC] transition"
              >
                <div className="flex items-center gap-2.5">
                  <User className="w-4 h-4 text-slate-600 shrink-0" />
                  <span className="text-xs font-semibold text-slate-800">My Account</span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </Link>

              <button
                type="button"
                onClick={() => {
                  setShowMobileMore(false)
                  handleLogout()
                }}
                className="w-full flex items-center justify-center gap-2 p-3 min-h-[48px] rounded-xl border border-rose-200 bg-rose-50 text-rose-700 font-semibold text-xs hover:bg-rose-100 transition cursor-pointer"
              >
                <LogOut className="w-4 h-4 text-rose-600 shrink-0" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      </BottomSheet>
    </div>
  )
}
