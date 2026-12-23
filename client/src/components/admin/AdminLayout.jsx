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

    // Apply restaurant brand color to admin UI
    const cachedBrand = api.getCached('/api/restaurant/me')?.data?.restaurant?.settings?.brandColor
    if (cachedBrand) {
      applyBrandColor(cachedBrand)
    } else {
      api
        .get('/api/restaurant/me')
        .then((res) => {
          const bc = res.data?.restaurant?.settings?.brandColor
          if (bc) applyBrandColor(bc)
        })
        .catch(() => {})
    }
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

  // Navigation Items
  const overviewItems = useMemo(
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
            {
              path: '/admin/reports',
              label: 'Report & CSV',
              icon: FileSpreadsheet,
              desc: 'Sales, GST, payments & CSV',
            },
          ]
        : []),
    ],
    [isOwnerOrManager]
  )

  const operationsItems = useMemo(
    () => [
      ...(isManagerial
        ? [
            {
              path: '/admin/orders',
              label: 'Orders',
              icon: ClipboardList,
              desc: 'Live orders counter',
            },
          ]
        : []),
      {
        path: '/admin/service',
        label: role === 'staff' ? 'Waiter' : 'Service',
        icon: UtensilsCrossed,
        desc: 'Waiter station & table bells',
      },
      ...(isManagerial
        ? [
            {
              path: '/admin/tables',
              label: 'Tables',
              icon: Grid3X3,
              desc: 'Table floor & bills',
            },
            {
              path: '/admin/billing',
              label: 'Billing',
              icon: Receipt,
              desc: 'POS bills, Cash & Unpaid',
            },
            {
              path: '/admin/guests',
              label: 'Guests',
              icon: UserCheck,
              desc: 'Repeat & lapsed guests',
            },
          ]
        : []),
      {
        path: '/admin/availability',
        label: 'Availability',
        icon: Zap,
        desc: 'Live menu toggles',
      },
    ],
    [isManagerial]
  )

  const setupItems = useMemo(
    () => [
      ...(isOwnerOrManager
        ? [
            {
              path: '/admin/menu',
              label: 'Menu',
              icon: BookOpen,
              desc: 'Dishes & photos',
            },
            {
              path: '/admin/setup/tables',
              label: 'Tables Setup',
              icon: QrCode,
              desc: 'Manage tables & QR',
            },
            {
              path: '/admin/setup/qr-print',
              label: 'Print QR',
              icon: Printer,
              desc: 'QR cards & PDF print',
            },
          ]
        : []),
      ...(isOwner
        ? [
            {
              path: '/admin/staff',
              label: 'Staff',
              icon: Users,
              desc: 'Staff accounts & roles',
            },
            {
              path: '/admin/settings',
              label: 'Settings',
              icon: Settings,
              desc: 'Restaurant profile & taxes',
            },
          ]
        : []),
    ],
    [isOwnerOrManager, isOwner]
  )

  const personalItems = useMemo(
    () => [
      {
        path: '/admin/account',
        label: 'My Account',
        icon: User,
        desc: 'Profile & security',
      },
    ],
    []
  )

  const navSections = useMemo(
    () =>
      [
        { title: 'Overview', items: overviewItems },
        { title: 'Live Operations', items: operationsItems },
        { title: 'Setup & Config', items: setupItems },
        { title: 'Personal', items: personalItems },
      ].filter((sec) => sec.items.length > 0),
    [overviewItems, operationsItems, setupItems, personalItems]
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

  // Mobile Bottom Navigation: up to 4 items + More button
  const mobileNavItems = [
    ...(isOwnerOrManager ? [{ path: '/admin/home', label: 'Home', icon: Compass }] : []),
    ...(isManagerial ? [{ path: '/admin/orders', label: 'Orders', icon: ClipboardList }] : []),
    { path: '/admin/service', label: role === 'staff' ? 'Waiter' : 'Service', icon: UtensilsCrossed },
    ...(isManagerial ? [{ path: '/admin/tables', label: 'Tables', icon: Grid3X3 }] : []),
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
      className={`admin-shell-root h-full md:h-screen h-[100dvh] w-full overflow-hidden flex flex-col antialiased selection:bg-orange-100 selection:text-orange-900 transition-colors duration-300 relative ${
        isDark
          ? 'admin-dark bg-[#090F1D] text-slate-100'
          : 'bg-[#F5F4F0] text-slate-900'
      }`}
    >
      {/* Rich Ambient Backdrop Clipped Strictly Behind the Frosted Glass Sidebar */}
      <div
        className={`hidden md:block pointer-events-none absolute inset-y-0 left-0 overflow-hidden z-0 transition-all duration-300 ${
          collapsed ? 'w-20' : 'w-64'
        }`}
        aria-hidden="true"
      >
        <div
          className={`absolute inset-0 ${
            isDark
              ? 'bg-gradient-to-b from-orange-600/30 via-indigo-600/25 to-amber-500/25'
              : 'bg-gradient-to-b from-orange-300/45 via-amber-200/40 to-rose-200/35'
          }`}
        />
        <div
          className={`absolute -top-12 -left-10 w-64 h-64 rounded-full blur-3xl ${
            isDark ? 'bg-orange-500/40' : 'bg-orange-400/40'
          }`}
        />
        <div
          className={`absolute top-1/2 -left-12 w-60 h-60 rounded-full blur-3xl ${
            isDark ? 'bg-indigo-500/30' : 'bg-amber-300/45'
          }`}
        />
        <div
          className={`absolute -bottom-16 left-4 w-56 h-56 rounded-full blur-3xl ${
            isDark ? 'bg-amber-500/30' : 'bg-orange-300/40'
          }`}
        />
      </div>

      <div className="admin-shell-row flex flex-1 min-h-0 relative overflow-hidden">
        {/* Desktop & Tablet Glass Sidebar */}
        <aside
          className={`hidden md:flex flex-col min-h-0 transition-all duration-300 ease-in-out shrink-0 z-30 relative overflow-hidden ${
            isDark ? 'admin-glass-sidebar-dark' : 'admin-glass-sidebar-light'
          } ${collapsed ? 'w-20' : 'w-64'} ${barShaking ? 'animate-sidebar-shake' : ''}`}
        >
          {/* Sidebar Header: Restaurant info, spinning compass & collapse toggle */}
          <div
            className={`h-16 px-4 flex items-center justify-between border-b ${
              isDark ? 'border-white/10' : 'border-slate-200/60'
            }`}
          >
            <Link
              to={isOwnerOrManager ? '/admin/home' : '/admin/orders'}
              className="flex items-center gap-3 overflow-hidden"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-orange-500/30">
                <Compass
                  className="w-5 h-5"
                  style={{
                    transform: `rotate(${compassDeg}deg)`,
                    transition: 'transform 0.75s cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                />
              </div>
              {!collapsed && (
                <div className="overflow-hidden">
                  <span
                    className={`font-bold text-sm tracking-tight truncate block leading-tight ${
                      isDark ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    {user?.restaurant?.name || 'TableTap'}
                  </span>
                  <span className="text-[11px] font-semibold text-orange-500 uppercase tracking-wider block">
                    {role}
                  </span>
                </div>
              )}
            </Link>
            <button
              type="button"
              onClick={toggleCollapsed}
              className={`p-1.5 rounded-lg transition shrink-0 ${
                isDark
                  ? 'text-slate-400 hover:text-white hover:bg-white/10'
                  : 'text-slate-400 hover:text-slate-700 hover:bg-white/70'
              }`}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>

          {/* 3D Glass Flip + Draggable Liquid Lens Navigation */}
          <GlassSidebarNav
            sections={navSections}
            collapsed={collapsed}
            isDark={isDark}
            currentPath={location.pathname}
            onNavigate={(path) => navigate(path)}
            onTabLand={handleTabLand}
            compassDeg={compassDeg}
          />

          {/* Sidebar Footer: Light/Dark Mode Toggle & Sign Out */}
          <div
            className={`p-3 border-t space-y-1.5 ${
              isDark ? 'border-white/10' : 'border-slate-200/60'
            }`}
          >
            {/* Light / Dark Toggle Button */}
            <button
              type="button"
              onClick={toggleTheme}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                isDark
                  ? 'bg-white/8 hover:bg-white/15 text-slate-200 border border-white/10'
                  : 'bg-white/70 hover:bg-white text-slate-700 border border-slate-200/70 shadow-2xs'
              } ${collapsed ? 'justify-center px-0' : 'justify-between'}`}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-pressed={isDark}
            >
              <span className="flex items-center gap-3 min-w-0">
                {isDark ? (
                  <Sun className="w-4 h-4 text-amber-400 shrink-0" />
                ) : (
                  <Moon className="w-4 h-4 text-slate-600 shrink-0" />
                )}
                {!collapsed && (
                  <span className="truncate text-xs font-semibold">
                    {isDark ? 'Light Mode' : 'Dark Mode'}
                  </span>
                )}
              </span>

              {!collapsed && (
                <span
                  className={`w-9 h-5 rounded-full p-0.5 flex items-center transition-colors shrink-0 ${
                    isDark ? 'bg-orange-500 justify-end' : 'bg-slate-300 justify-start'
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
                isDark
                  ? 'text-slate-400 hover:text-rose-400 hover:bg-rose-500/10'
                  : 'text-slate-500 hover:text-rose-600 hover:bg-rose-50/80'
              } ${collapsed ? 'justify-center px-0' : ''}`}
              title="Sign out"
            >
              <LogOut className="w-5 h-5 shrink-0" />
              {!collapsed && <span>Sign Out</span>}
            </button>
          </div>
        </aside>

        {/* Main Content Area — Locked 3-row Native App Shell on Mobile */}
        <div className="admin-shell-col flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
          {/* Top App Bar */}
          <header
            className={`min-h-[58px] pt-[env(safe-area-inset-top)] md:pt-0 md:h-16 backdrop-blur-xl border-b px-3.5 sm:px-6 flex items-center justify-between gap-2 shrink-0 z-20 transition-colors ${
              isDark
                ? 'bg-slate-900/85 border-white/10'
                : 'bg-white/90 border-slate-200/75'
            }`}
          >
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
              {/* Mobile Brand Logo */}
              <div className="md:hidden flex items-center gap-2 shrink-0">
                <div className="w-8 h-8 rounded-lg bg-orange-600 text-white flex items-center justify-center font-bold text-sm shadow-xs">
                  T
                </div>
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
                  <div className="w-7 h-7 rounded-lg bg-orange-100 text-orange-700 font-bold text-xs flex items-center justify-center uppercase">
                    {user?.name ? user.name.substring(0, 2) : 'U'}
                  </div>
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
                      <span className="inline-block mt-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-orange-500/15 text-orange-500 border border-orange-500/25">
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

          {/* Page Body — ONLY this region scrolls inside the locked mobile app shell */}
          <main className="admin-shell-main flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain p-3.5 sm:p-6 lg:p-8">
            <div key={location.pathname} className="animate-fade-in max-w-7xl mx-auto">
              <Outlet />
            </div>
          </main>

          {/* Phone Bottom App Navigation Bar (shrink-0 real layout row — never overlaps content!) */}
          <nav
            aria-label="Mobile Navigation"
            className={`md:hidden shrink-0 backdrop-blur-xl border-t z-30 px-1.5 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] transition-colors ${
              isDark
                ? 'bg-slate-900/95 border-white/10'
                : 'bg-white/95 border-slate-200/80'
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
                    className={`flex flex-col items-center justify-center gap-1 py-1.5 px-2.5 rounded-xl min-w-[58px] min-h-[46px] transition select-none ${
                      isActive
                        ? 'text-orange-500 font-bold bg-orange-500/10'
                        : isDark
                        ? 'text-slate-400 hover:text-white font-medium'
                        : 'text-slate-500 hover:text-slate-900 font-medium'
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span className="text-[10px] leading-none">{item.label}</span>
                  </Link>
                )
              })}

              {/* More Button */}
              <button
                type="button"
                onClick={() => setShowMobileMore(true)}
                className={`flex flex-col items-center justify-center gap-1 py-1.5 px-2.5 rounded-xl min-w-[58px] min-h-[46px] transition select-none cursor-pointer ${
                  showMobileMore || isOnMorePage
                    ? 'text-orange-500 font-bold bg-orange-500/10'
                    : isDark
                    ? 'text-slate-400 hover:text-white font-medium'
                    : 'text-slate-500 hover:text-slate-900 font-medium'
                }`}
                aria-label="More navigation items"
              >
                <MoreHorizontal className="w-5 h-5 shrink-0" />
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
                      ? 'border-orange-400 bg-orange-500/10'
                      : 'border-slate-200 bg-slate-50/50 hover:bg-orange-50 hover:border-orange-200'
                  }`}
                >
                  <FileSpreadsheet className="w-4 h-4 text-orange-600 shrink-0" />
                  <span className="text-xs font-semibold text-slate-800 truncate">Report & CSV</span>
                </Link>
              )}
              <Link
                to="/admin/availability"
                onClick={() => setShowMobileMore(false)}
                className={`flex items-center gap-2.5 p-3 min-h-[48px] rounded-xl border transition ${
                  location.pathname === '/admin/availability'
                    ? 'border-orange-400 bg-orange-500/10'
                    : 'border-slate-200 bg-slate-50/50 hover:bg-orange-50 hover:border-orange-200'
                }`}
              >
                <Zap className="w-4 h-4 text-orange-600 shrink-0" />
                <span className="text-xs font-semibold text-slate-800 truncate">Availability</span>
              </Link>
              {isManagerial && (
                <Link
                  to="/admin/guests"
                  onClick={() => setShowMobileMore(false)}
                  className={`flex items-center gap-2.5 p-3 min-h-[48px] rounded-xl border transition ${
                    location.pathname === '/admin/guests'
                      ? 'border-orange-400 bg-orange-500/10'
                      : 'border-slate-200 bg-slate-50/50 hover:bg-orange-50 hover:border-orange-200'
                  }`}
                >
                  <UserCheck className="w-4 h-4 text-orange-600 shrink-0" />
                  <span className="text-xs font-semibold text-slate-800 truncate">Guests</span>
                </Link>
              )}
              {isOwnerOrManager && (
                <Link
                  to="/admin/menu"
                  onClick={() => setShowMobileMore(false)}
                  className={`flex items-center gap-2.5 p-3 min-h-[48px] rounded-xl border transition ${
                    location.pathname === '/admin/menu'
                      ? 'border-orange-400 bg-orange-500/10'
                      : 'border-slate-200 bg-slate-50/50 hover:bg-orange-50 hover:border-orange-200'
                  }`}
                >
                  <BookOpen className="w-4 h-4 text-orange-600 shrink-0" />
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
                      ? 'border-orange-400 bg-orange-500/10'
                      : 'border-slate-200 bg-slate-50/50 hover:bg-orange-50 hover:border-orange-200'
                  }`}
                >
                  <QrCode className="w-4 h-4 text-orange-600 shrink-0" />
                  <span className="text-xs font-semibold text-slate-800 truncate">Tables Setup</span>
                </Link>
                <Link
                  to="/admin/setup/qr-print"
                  onClick={() => setShowMobileMore(false)}
                  className={`flex items-center gap-2.5 p-3 min-h-[48px] rounded-xl border transition ${
                    location.pathname === '/admin/setup/qr-print'
                      ? 'border-orange-400 bg-orange-500/10'
                      : 'border-slate-200 bg-slate-50/50 hover:bg-orange-50 hover:border-orange-200'
                  }`}
                >
                  <Printer className="w-4 h-4 text-orange-600 shrink-0" />
                  <span className="text-xs font-semibold text-slate-800 truncate">Print QR Cards</span>
                </Link>
                {isOwner && (
                  <>
                    <Link
                      to="/admin/staff"
                      onClick={() => setShowMobileMore(false)}
                      className={`flex items-center gap-2.5 p-3 min-h-[48px] rounded-xl border transition ${
                        location.pathname === '/admin/staff'
                          ? 'border-orange-400 bg-orange-500/10'
                          : 'border-slate-200 bg-slate-50/50 hover:bg-orange-50 hover:border-orange-200'
                      }`}
                    >
                      <Users className="w-4 h-4 text-orange-600 shrink-0" />
                      <span className="text-xs font-semibold text-slate-800 truncate">Staff Accounts</span>
                    </Link>
                    <Link
                      to="/admin/settings"
                      onClick={() => setShowMobileMore(false)}
                      className={`flex items-center gap-2.5 p-3 min-h-[48px] rounded-xl border transition ${
                        location.pathname === '/admin/settings'
                          ? 'border-orange-400 bg-orange-500/10'
                          : 'border-slate-200 bg-slate-50/50 hover:bg-orange-50 hover:border-orange-200'
                      }`}
                    >
                      <Settings className="w-4 h-4 text-orange-600 shrink-0" />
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
                  className="flex items-center justify-center gap-2 p-3 min-h-[46px] rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-orange-50 transition cursor-pointer"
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
                  className="flex items-center justify-center gap-2 p-3 min-h-[46px] rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-orange-50 transition cursor-pointer"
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
                  className="w-full flex items-center justify-center gap-2 p-3 min-h-[46px] rounded-xl border border-orange-300 bg-orange-50 text-orange-700 font-bold text-xs hover:bg-orange-100 transition cursor-pointer"
                >
                  <Compass className="w-4 h-4 text-orange-600 shrink-0" />
                  <span>Install TableTap App on Home Screen</span>
                </button>
              )}

              <Link
                to="/admin/account"
                onClick={() => setShowMobileMore(false)}
                className="flex items-center justify-between p-3 min-h-[48px] rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-orange-50 transition"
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
