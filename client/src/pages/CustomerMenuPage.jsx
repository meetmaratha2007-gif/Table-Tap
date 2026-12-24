import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { Search } from 'lucide-react'
import { io } from 'socket.io-client'
import { fetchPublicMenu } from '../services/menuService'
import { placeOrder, fetchOrderStatus } from '../services/orderService'
import { getSocketUrl } from '../context/SocketContext'
import api from '../services/api'
import { applyBrandColor } from '../utils/brandTheme'
import CafeBannerCarousel from '../components/shared/CafeBannerCarousel'

import CustomerHeader from '../components/customer/CustomerHeader'
import CategoryChipBar, { CategoryIcon } from '../components/customer/CategoryChipBar'
import MenuItemRow from '../components/customer/MenuItemRow'
import ItemDetailSheet from '../components/customer/ItemDetailSheet'
import CartBar from '../components/customer/CartBar'
import CartSheet from '../components/customer/CartSheet'
import OrderStatusScreen from '../components/customer/OrderStatusScreen'
import PastOrdersPanel from '../components/customer/PastOrdersPanel'
import ServiceScreenSheet from '../components/customer/ServiceScreenSheet'
import BillScreenSheet from '../components/customer/BillScreenSheet'
import CustomerSidebar from '../components/customer/CustomerSidebar'
import ContactUsSheet from '../components/customer/ContactUsSheet'
import GamesSheet from '../components/customer/GamesSheet'
import {
  CustomerMenuSkeleton,
  RestaurantNotFound,
} from '../components/customer/CustomerStates'

// CategoryIcon imported from CategoryChipBar

export default function CustomerMenuPage() {
  const { restaurantSlug, tableNumber } = useParams()
  const [searchParams] = useSearchParams()
  const qrKeyFromUrl = searchParams.get('k')

  // Loading & Data states
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [data, setData] = useState(null)

  // Language state (persisted in localStorage)
  const [lang, setLang] = useState(() => {
    try {
      return localStorage.getItem('tabletap_customer_lang') || 'en'
    } catch {
      return 'en'
    }
  })

  // Customer Day / Night theme state (persisted in localStorage)
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('tabletap_customer_theme') === 'dark' ? 'dark' : 'light'
    } catch {
      return 'light'
    }
  })
  const isDark = theme === 'dark'

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark'
      try {
        localStorage.setItem('tabletap_customer_theme', next)
      } catch {}
      return next
    })
  }

  // Header dynamic height measurement for zero-overlap sticky category bar
  const headerRef = useRef(null)
  const [headerHeight, setHeaderHeight] = useState(110)

  // Filtering states
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [vegOnly, setVegOnly] = useState(false)

  // Cart storage key per restaurant slug + table
  const cartStorageKey = useMemo(
    () => `tabletap_cart_${restaurantSlug || ''}_${tableNumber || ''}`,
    [restaurantSlug, tableNumber]
  )

  // Cart state (persisted per slug and table)
  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem(`tabletap_cart_${restaurantSlug || ''}_${tableNumber || ''}`)
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })

  // Sync cart to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(cartStorageKey, JSON.stringify(cart))
    } catch {}
  }, [cart, cartStorageKey])

  const [isCartOpen, setIsCartOpen] = useState(false)
  const [isServiceOpen, setIsServiceOpen] = useState(false)
  const [isBillOpen, setIsBillOpen] = useState(false)
  const [isGamesOpen, setIsGamesOpen] = useState(false)
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [isContactOpen, setIsContactOpen] = useState(false)

  // Active Item for Customization BottomSheet
  const [activeItemForSheet, setActiveItemForSheet] = useState(null)

  // Order submission states (persist guest contact details across repeat visits)
  const [customerName, setCustomerName] = useState(() => {
    try {
      return localStorage.getItem('tabletap_guest_name') || ''
    } catch {
      return ''
    }
  })
  const [customerPhone, setCustomerPhone] = useState(() => {
    try {
      return localStorage.getItem('tabletap_guest_phone') || ''
    } catch {
      return ''
    }
  })
  const [customerBirthday, setCustomerBirthday] = useState(() => {
    try {
      return localStorage.getItem('tabletap_guest_birthday') || ''
    } catch {
      return ''
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem('tabletap_guest_name', customerName)
      localStorage.setItem('tabletap_guest_phone', customerPhone)
      localStorage.setItem('tabletap_guest_birthday', customerBirthday)
    } catch {}
  }, [customerName, customerPhone, customerBirthday])
  const [orderNote, setOrderNote] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)
  const [placedOrderSuccess, setPlacedOrderSuccess] = useState(null)

  // Preserved idempotency key across retries until success
  const activeIdempotencyKeyRef = useRef(null)

  // QR security token storage key per restaurant slug + table
  const qrStorageKey = useMemo(
    () => `tabletap_qr_${restaurantSlug || ''}_${tableNumber || ''}`,
    [restaurantSlug, tableNumber]
  )

  const [qrToken, setQrToken] = useState(() => {
    if (qrKeyFromUrl) {
      try {
        localStorage.setItem(`tabletap_qr_${restaurantSlug || ''}_${tableNumber || ''}`, qrKeyFromUrl)
      } catch {}
      return qrKeyFromUrl
    }
    try {
      return localStorage.getItem(`tabletap_qr_${restaurantSlug || ''}_${tableNumber || ''}`) || null
    } catch {
      return null
    }
  })

  useEffect(() => {
    if (qrKeyFromUrl) {
      setQrToken(qrKeyFromUrl)
      try {
        localStorage.setItem(qrStorageKey, qrKeyFromUrl)
      } catch {}
    }
  }, [qrKeyFromUrl, qrStorageKey])

  // Session Token storage key per restaurant slug + table
  const sessionTokenKey = useMemo(
    () => `tabletap_session_${restaurantSlug || ''}_${tableNumber || ''}`,
    [restaurantSlug, tableNumber]
  )

  const [sessionToken, setSessionToken] = useState(() => {
    try {
      return localStorage.getItem(`tabletap_session_${restaurantSlug || ''}_${tableNumber || ''}`) || null
    } catch {
      return null
    }
  })

  // Past Orders & Active Bill state
  const [pastOrders, setPastOrders] = useState([])
  const [sessionSummary, setSessionSummary] = useState(null)
  const [appliedCoupon, setAppliedCoupon] = useState(null)

  // Set or toggle Language
  const setLangAndPersist = (nextLang) => {
    setLang(nextLang)
    try {
      localStorage.setItem('tabletap_customer_lang', nextLang)
    } catch {}
  }

  // Helper for localized text
  const loc = useCallback(
    (enText, hiText) => {
      if (lang === 'hi' && hiText && hiText.trim()) {
        return hiText.trim()
      }
      return enText || ''
    },
    [lang]
  )

  // Load menu data
  const loadMenu = useCallback(() => {
    const tokenToUse = qrKeyFromUrl || qrToken
    return fetchPublicMenu(restaurantSlug, tableNumber, tokenToUse)
      .then((res) => {
        setData(res)
        setLoading(false)

        if (res?.restaurant?.brandColor) {
          applyBrandColor(res.restaurant.brandColor)
        }
        try {
          if (!localStorage.getItem('tabletap_customer_theme') && res?.restaurant?.themeMode) {
            setTheme(res.restaurant.themeMode === 'dark' ? 'dark' : 'light')
          }
        } catch {}

        // Cross-check items in cart against latest availability
        if (res?.categories) {
          const availMap = new Map()
          for (const cat of res.categories) {
            for (const item of cat.items) {
              availMap.set(item.id, item.isAvailable !== false)
            }
          }

          setCart((prevCart) =>
            prevCart.map((ci) => {
              const isItemAvail = availMap.has(ci.menuItemId) ? availMap.get(ci.menuItemId) : true
              return {
                ...ci,
                isUnavailable: !isItemAvail,
              }
            })
          )
        }

        return res
      })
      .catch((err) => {
        console.error('[CustomerMenuPage] Fetch failed:', err)
        setError(err.message || 'Unable to load menu. Please scan again or ask staff.')
        setLoading(false)
      })
  }, [restaurantSlug, tableNumber, qrKeyFromUrl, qrToken])

  // Initial load
  useEffect(() => {
    setLoading(true)
    loadMenu()
  }, [loadMenu])

  // 20-second Menu Background Auto-Refresh
  useEffect(() => {
    const refreshTimer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadMenu()
      }
    }, 20000)
    return () => clearInterval(refreshTimer)
  }, [loadMenu])

  // Dynamic header height measurement
  useEffect(() => {
    if (!headerRef.current) return
    const updateH = () => {
      if (headerRef.current) {
        setHeaderHeight(headerRef.current.offsetHeight)
      }
    }
    updateH()
    const observer = new ResizeObserver(updateH)
    observer.observe(headerRef.current)
    return () => observer.disconnect()
  }, [data])

  // Filter categories and dishes
  const filteredCategories = useMemo(() => {
    if (!data?.categories) return []
    const q = searchQuery.toLowerCase().trim()

    return data.categories
      .map((cat) => {
        const matchingItems = cat.items.filter((item) => {
          const nameEn = (item.name || '').toLowerCase()
          const nameHi = (item.nameHi || '').toLowerCase()
          const desc = (item.description || '').toLowerCase()
          const matchesSearch = !q || nameEn.includes(q) || nameHi.includes(q) || desc.includes(q)

          let matchesDiet = true
          if (vegOnly) {
            matchesDiet = item.isVeg === true
          }

          return matchesSearch && matchesDiet
        })

        return {
          ...cat,
          items: matchingItems,
        }
      })
      .filter((cat) => cat.items.length > 0)
  }, [data, searchQuery, vegOnly])

  // Ignore scrollspy briefly while smooth scrolling to a clicked/dropped category
  const ignoreScrollspyUntilRef = useRef(0)

  // Scroll to category on chip click
  const handleCategoryClick = (catId) => {
    ignoreScrollspyUntilRef.current = Date.now() + 750
    setSelectedCategory(catId)
    if (catId === 'all') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } else {
      const el = document.getElementById(`category-${catId}`)
      if (el) {
        const headerOffset = headerHeight + 56
        const elementPosition = el.getBoundingClientRect().top
        const offsetPosition = elementPosition + window.pageYOffset - headerOffset
        window.scrollTo({
          top: offsetPosition,
          behavior: 'smooth',
        })
      }
    }
  }

  // Scrollspy: auto-highlight category as user scrolls
  useEffect(() => {
    if (filteredCategories.length === 0) return

    const handleScroll = () => {
      if (Date.now() < ignoreScrollspyUntilRef.current) return

      if (window.scrollY < 200) {
        setSelectedCategory('all')
        return
      }

      const headerOffset = headerHeight + 64
      for (let i = filteredCategories.length - 1; i >= 0; i--) {
        const cat = filteredCategories[i]
        const el = document.getElementById(`category-${cat.id}`)
        if (el) {
          const rect = el.getBoundingClientRect()
          if (rect.top <= headerOffset) {
            setSelectedCategory(cat.id)
            break
          }
        }
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [filteredCategories, headerHeight])

  // 15-second polling of past orders status if sessionToken exists
  useEffect(() => {
    if (!sessionToken || !restaurantSlug || !tableNumber) return
    let isMounted = true

    const checkStatus = () => {
      if (document.visibilityState !== 'visible') return

      fetchOrderStatus(restaurantSlug, tableNumber, sessionToken)
        .then((res) => {
          if (!isMounted || !res) return
          if (res.session) {
            setSessionSummary(res.session)
          }
          if (Array.isArray(res.orders)) {
            setPastOrders(res.orders)
            // If the placed order is currently showing in modal, update its status
            setPlacedOrderSuccess((prev) => {
              if (!prev) return null
              const updated = res.orders.find((o) => o.orderNumber === prev.orderNumber)
              return updated || prev
            })
          }
        })
        .catch((err) => {
          if (err.status === 403) {
            try {
              localStorage.removeItem(sessionTokenKey)
            } catch {}
            setSessionToken(null)
            setPastOrders([])
            setSessionSummary(null)
          }
        })
    }

    checkStatus()
    const timer = setInterval(checkStatus, 15000)

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') checkStatus()
    }
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      isMounted = false
      clearInterval(timer)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [sessionToken, restaurantSlug, tableNumber, sessionTokenKey])

  // Real-time WebSocket sync for instant order status & dish availability without refresh
  const customerSocketRef = useRef(null)
  const sessionTokenRef = useRef(sessionToken)
  useEffect(() => {
    sessionTokenRef.current = sessionToken
    if (sessionToken && customerSocketRef.current?.connected) {
      customerSocketRef.current.emit('customer:join_session', {
        slug: restaurantSlug,
        tableNumber,
        sessionToken,
      })
    }
  }, [sessionToken, restaurantSlug, tableNumber])

  useEffect(() => {
    if (!restaurantSlug) return

    const socket = io(getSocketUrl(), {
      auth: {
        slug: restaurantSlug,
        tableNumber,
        sessionToken: sessionTokenRef.current,
      },
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    })

    customerSocketRef.current = socket

    socket.on('connect', () => {
      if (sessionTokenRef.current) {
        socket.emit('customer:join_session', {
          slug: restaurantSlug,
          tableNumber,
          sessionToken: sessionTokenRef.current,
        })
      }
    })

    socket.on('order:updated', (payload) => {
      if (!payload) return
      setPastOrders((prev) => {
        if (payload.status === 'cancelled') {
          return prev.filter(
            (ord) =>
              ord.orderNumber !== payload.orderNumber &&
              (!ord._id || ord._id !== payload.orderId)
          )
        }
        return prev.map((ord) =>
          ord.orderNumber === payload.orderNumber || (ord._id && ord._id === payload.orderId)
            ? { ...ord, status: payload.status }
            : ord
        )
      })
      setPlacedOrderSuccess((prev) => {
        if (!prev) return prev
        const matches =
          prev.orderNumber === payload.orderNumber ||
          (prev._id && prev._id === payload.orderId)
        if (!matches) return prev
        return payload.status === 'cancelled' ? null : { ...prev, status: payload.status }
      })
    })

    socket.on('menu:availability', (payload) => {
      if (!payload?.itemId) return
      setData((prev) => {
        if (!prev?.categories) return prev
        return {
          ...prev,
          categories: prev.categories.map((cat) => ({
            ...cat,
            items: cat.items.map((it) =>
              it.id === payload.itemId ? { ...it, isAvailable: payload.isAvailable } : it
            ),
          })),
        }
      })
      setCart((prevCart) =>
        prevCart.map((ci) =>
          ci.menuItemId === payload.itemId ? { ...ci, isUnavailable: !payload.isAvailable } : ci
        )
      )
    })

    socket.on('session:closed', () => {
      try {
        localStorage.removeItem(sessionTokenKey)
      } catch {}
      setSessionToken(null)
      setPastOrders([])
      setSessionSummary(null)
      setPlacedOrderSuccess(null)
    })

    return () => {
      socket.disconnect()
      customerSocketRef.current = null
    }
  }, [restaurantSlug, tableNumber, sessionTokenKey])

  // Cart quantity map per menuItemId for quick lookup
  const cartQtyByItemId = useMemo(() => {
    const map = {}
    for (const item of cart) {
      map[item.menuItemId] = (map[item.menuItemId] || 0) + item.quantity
    }
    return map
  }, [cart])

  // Direct add for dishes with NO options
  const handleDirectAdd = (item) => {
    if (!item.isAvailable) return
    const cartItemId = `${item.id}___`

    setCart((prevCart) => {
      const existingIdx = prevCart.findIndex((ci) => ci.cartItemId === cartItemId)
      if (existingIdx > -1) {
        const updated = [...prevCart]
        updated[existingIdx].quantity = Math.min(20, updated[existingIdx].quantity + 1)
        return updated
      }
      return [
        ...prevCart,
        {
          cartItemId,
          menuItemId: item.id,
          name: item.name,
          nameHi: item.nameHi,
          basePrice: item.price,
          unitPrice: item.price,
          isVeg: item.isVeg,
          quantity: 1,
          spiceLevel: '',
          extras: [],
          notes: '',
          isUnavailable: false,
        },
      ]
    })
  }

  // Direct update for simple dishes in card row
  const handleDirectUpdateQty = (item, newQty) => {
    const cartItemId = `${item.id}___`
    if (newQty <= 0) {
      setCart((prev) => prev.filter((ci) => ci.cartItemId !== cartItemId))
    } else {
      setCart((prev) => {
        const existingIdx = prev.findIndex((ci) => ci.cartItemId === cartItemId)
        if (existingIdx > -1) {
          const updated = [...prev]
          updated[existingIdx].quantity = Math.min(20, newQty)
          return updated
        }
        return [
          ...prev,
          {
            cartItemId,
            menuItemId: item.id,
            name: item.name,
            nameHi: item.nameHi,
            basePrice: item.price,
            unitPrice: item.price,
            isVeg: item.isVeg,
            quantity: Math.min(20, newQty),
            spiceLevel: '',
            extras: [],
            notes: '',
            isUnavailable: false,
          },
        ]
      })
    }
  }

  // Add customized item from sheet
  const handleAddCustomizedToCart = ({
    item,
    selectedSize = '',
    spice,
    extras,
    selectedDeals = [],
    allergyNote = '',
    notes,
    quantity,
    unitPrice,
  }) => {
    const cartItemId = `${item.id}_${selectedSize}_${spice}_${[...extras].sort().join('|')}_${[...selectedDeals].sort().join('|')}_${allergyNote}_${notes}`

    setCart((prevCart) => {
      const existingIdx = prevCart.findIndex((ci) => ci.cartItemId === cartItemId)
      if (existingIdx > -1) {
        const updated = [...prevCart]
        updated[existingIdx].quantity = Math.min(20, updated[existingIdx].quantity + quantity)
        return updated
      }
      return [
        ...prevCart,
        {
          cartItemId,
          menuItemId: item.id,
          name: item.name,
          nameHi: item.nameHi,
          basePrice: item.price,
          unitPrice,
          isVeg: item.isVeg,
          quantity,
          selectedSize,
          spiceLevel: spice,
          extras,
          selectedDeals,
          allergyNote,
          notes,
          isUnavailable: false,
        },
      ]
    })
  }

  // Update item quantity in CartSheet
  const handleUpdateCartQty = (cartItemId, newQty) => {
    if (newQty <= 0) {
      setCart((prev) => prev.filter((it) => it.cartItemId !== cartItemId))
    } else {
      setCart((prev) =>
        prev.map((it) => (it.cartItemId === cartItemId ? { ...it, quantity: Math.min(20, newQty) } : it))
      )
    }
  }

  // Cart price totals
  const cartItemCount = useMemo(
    () => cart.reduce((sum, it) => sum + it.quantity, 0),
    [cart]
  )

  const cartSubtotal = useMemo(
    () => cart.reduce((sum, it) => sum + it.unitPrice * it.quantity, 0),
    [cart]
  )

  const taxPercent = data?.restaurant?.taxPercent || 0
  const cartTax = useMemo(
    () => Math.round((cartSubtotal * taxPercent) / 100),
    [cartSubtotal, taxPercent]
  )
  const cartDiscount = useMemo(() => {
    if (!appliedCoupon || cartSubtotal < (appliedCoupon.minOrder || 0)) return 0
    if (appliedCoupon.type === 'flat') {
      return Math.min(cartSubtotal, Number(appliedCoupon.value) || 0)
    }
    return Math.min(
      cartSubtotal,
      Math.round((cartSubtotal * Math.min(90, Number(appliedCoupon.value) || 0)) / 100)
    )
  }, [appliedCoupon, cartSubtotal])
  const cartTotal = Math.max(0, cartSubtotal + cartTax - cartDiscount)

  const handleApplyCoupon = async (code) => {
    const res = await api.post(`/api/public/${encodeURIComponent(restaurantSlug)}/apply-coupon`, {
      code,
      subtotal: cartSubtotal,
      sessionToken: sessionToken || undefined,
      tableNumber: tableNumber || undefined,
    })
    if (res.data?.coupon) {
      setAppliedCoupon(res.data.coupon)
    }
    if (res.data?.session) {
      setSessionSummary(res.data.session)
    }
    return res.data
  }

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null)
  }

  // Submit order to backend
  const handlePlaceOrder = async () => {
    if (cart.length === 0) return
    setIsSubmitting(true)
    setSubmitError(null)

    if (!activeIdempotencyKeyRef.current) {
      activeIdempotencyKeyRef.current =
        typeof crypto?.randomUUID === 'function'
          ? crypto.randomUUID()
          : `idemp_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
    }

    try {
      let customerLocation = undefined
      if (data?.restaurant?.geofenceEnabled) {
        if (!navigator.geolocation) {
          throw new Error(
            lang === 'hi'
              ? 'ऑर्डर करने के लिए लोकेशन सपोर्ट ज़रूरी है।'
              : 'Your browser does not support location verification required by this cafe.'
          )
        }
        customerLocation = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(
            (pos) =>
              resolve({
                lat: pos.coords.latitude,
                lng: pos.coords.longitude,
              }),
            () =>
              reject(
                new Error(
                  lang === 'hi'
                    ? 'कृपया ऑर्डर करने के लिए लोकेशन की अनुमति दें (100–150m सीमा)।'
                    : 'Please allow location access to confirm you are inside the cafe.'
                )
              ),
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 }
          )
        })
      }

      const res = await placeOrder({
        slug: restaurantSlug,
        tableNumber,
        idempotencyKey: activeIdempotencyKeyRef.current,
        items: cart.map((it) => ({
          menuItemId: it.menuItemId,
          quantity: it.quantity,
          selectedSize: it.selectedSize || undefined,
          spiceLevel: it.spiceLevel || undefined,
          extras: it.extras || [],
          selectedDeals: it.selectedDeals || [],
          allergyNote: it.allergyNote || '',
          notes: it.notes || '',
        })),
        note: orderNote,
        customerName,
        customerPhone,
        customerBirthday,
        sessionToken,
        qrToken: qrToken || qrKeyFromUrl,
        couponCode: appliedCoupon?.code || undefined,
        customerLocation,
      })

      // Success
      activeIdempotencyKeyRef.current = null
      setIsSubmitting(false)
      setIsCartOpen(false)
      setCart([])
      setOrderNote('')

      if (res.sessionToken) {
        setSessionToken(res.sessionToken)
        try {
          localStorage.setItem(sessionTokenKey, res.sessionToken)
        } catch {}
      }

      setPlacedOrderSuccess(res.order)
      if (res.order) {
        setPastOrders((prev) => {
          const exists = prev.some((o) => o.orderNumber === res.order.orderNumber)
          return exists ? prev : [...prev, res.order]
        })
      }
      loadMenu()
    } catch (err) {
      setIsSubmitting(false)

      if (err.status === 409 && err.data?.unavailable) {
        const unavailList = err.data.unavailable
        const unavailIds = new Set(unavailList.map((u) => u.menuItemId))

        setCart((prev) =>
          prev.map((ci) => ({
            ...ci,
            isUnavailable: unavailIds.has(ci.menuItemId),
          }))
        )

        setSubmitError(
          lang === 'hi'
            ? 'आपके कार्ट के कुछ व्यंजन अब अनुपलब्ध हैं। कृपया उन्हें हटाएं।'
            : 'Some items in your cart are no longer available. Please remove them to proceed.'
        )
        loadMenu()
      } else if (err.status === 429) {
        setSubmitError(
          lang === 'hi'
            ? 'बहुत सारे अनुरोध आए हैं। कृपया 1 मिनट बाद प्रयास करें।'
            : 'Too many requests, please wait a minute.'
        )
      } else if (err.status === 403 || (err.status === 400 && err.message?.includes('scan the QR'))) {
        try {
          localStorage.removeItem(qrStorageKey)
        } catch {}
        setQrToken(null)
        setSubmitError(
          lang === 'hi'
            ? 'ऑर्डर करने के लिए कृपया अपनी टेबल पर लगा QR कोड स्कैन करें।'
            : 'Please scan the QR code on your table to order.'
        )
        loadMenu()
      } else if (err.code === 'ERR_NETWORK' || !window.navigator.onLine) {
        setSubmitError(
          lang === 'hi' ? 'इंटरनेट कनेक्शन नहीं है। पुनः प्रयास करें।' : 'No internet, tap to retry.'
        )
      } else {
        setSubmitError(err.message || 'Unable to place order. Please try again.')
      }
    }
  }

  // ── Skeletons during loading ──
  if (loading) {
    return <CustomerMenuSkeleton />
  }

  // ── Error screen ──
  if (error || !data) {
    return <RestaurantNotFound error={error} lang={lang} onRetry={loadMenu} />
  }

  const { restaurant, table } = data
  const isTableValid = Boolean(table?.valid)
  const canOrder = Boolean(table?.canOrder)

  return (
    <div
      className={`min-h-screen w-full sm:py-4 sm:px-4 transition-colors duration-300 ${
        isDark ? 'customer-dark bg-[#070b14]' : 'bg-[#ECE8E1]'
      }`}
    >
      <div
        className="customer-phone-shell min-h-screen sm:min-h-[calc(100vh-2rem)] w-full max-w-[430px] mx-auto bg-[#FAF7F2] text-[#1A1512] pb-32 relative sm:rounded-[28px] sm:border sm:border-[#EAE4DC] sm:shadow-xl transition-colors duration-300"
        style={{ fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif" }}
      >
      {/* ── 1. Header (Sidebar Button, Restaurant, Table Chip, Search, Veg-only) ── */}
      <CustomerHeader
        restaurant={restaurant}
        table={table}
        isTableValid={isTableValid}
        lang={lang}
        onOpenSidebar={() => setIsSidebarOpen(true)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        vegOnly={vegOnly}
        onToggleVegOnly={() => setVegOnly(!vegOnly)}
        headerRef={headerRef}
      />

      {/* ── 2. Sticky Category Chip Bar with Scrollspy & Floating "Menu" Button ── */}
      <CategoryChipBar
        categories={filteredCategories}
        selectedCategory={selectedCategory}
        onSelectCategory={handleCategoryClick}
        headerHeight={headerHeight}
        lang={lang}
        loc={loc}
        hasCart={cartItemCount > 0}
        isDark={isDark}
      />

      {/* ── 4. "Your Orders" Status Panel (Visible if sessionToken exists) ── */}
      {sessionToken && pastOrders.length > 0 && (
        <PastOrdersPanel
          orders={pastOrders}
          lang={lang}
          tableNumber={tableNumber}
          onOpenBill={() => setIsBillOpen(true)}
        />
      )}

      {/* ── 5. Cafe Hero Banner & Category Sections ── */}
      <main className="px-4 pt-4 pb-5 space-y-6">
        {!searchQuery && (
          <CafeBannerCarousel restaurant={restaurant} heightClass="h-32" titleAs="h2" />
        )}
        {filteredCategories.length === 0 ? (
          <div className="py-16 text-center text-slate-500">
            <div className="w-12 h-12 rounded-2xl bg-stone-200/70 text-stone-500 flex items-center justify-center mx-auto mb-3">
              <Search className="w-6 h-6" />
            </div>
            <p className="font-bold text-slate-800 text-base mb-1">
              {lang === 'hi' ? 'कोई व्यंजन नहीं मिला' : 'No items match your search'}
            </p>
            <p className="text-xs text-slate-500 mb-4">
              {lang === 'hi'
                ? 'कृपया अलग शब्द खोजें या फ़िल्टर बंद करें।'
                : 'Try searching for something else or turning off the veg filter.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('')
                setVegOnly(false)
                setSelectedCategory('all')
              }}
              className="min-h-[44px] px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              {lang === 'hi' ? 'फ़िल्टर रीसेट करें' : 'Reset Filters'}
            </button>
          </div>
        ) : (
          filteredCategories.map((category) => (
            <section
              key={category.id}
              id={`category-${category.id}`}
              className="space-y-3 scroll-mt-44"
            >
              {/* Category Header with Item Count */}
              <div className="flex items-center justify-between pt-1">
                <h2 className="font-bold text-[15px] text-[#1A1512] tracking-tight flex items-center gap-2">
                  <CategoryIcon name={category.name} className="w-4 h-4 text-[#0284C7] shrink-0" />
                  <span>{loc(category.name, category.nameHi)}</span>
                </h2>
                <span className="text-[12px] font-medium text-[#8C847B] tabular-nums">
                  {category.items.length}{' '}
                  {lang === 'hi'
                    ? 'व्यंजन'
                    : category.items.length === 1
                    ? 'item'
                    : 'items'}
                </span>
              </div>

              {/* Items List in this Category */}
              <div className="flex flex-col gap-2.5">
                {category.items.map((item) => (
                  <MenuItemRow
                    key={item.id}
                    item={item}
                    lang={lang}
                    loc={loc}
                    canOrder={canOrder}
                    isTableValid={isTableValid}
                    cartQty={cartQtyByItemId[item.id] || 0}
                    onOpenSheet={(it) => setActiveItemForSheet(it)}
                    onDirectAdd={handleDirectAdd}
                    onDirectUpdateQty={handleDirectUpdateQty}
                  />
                ))}
              </div>
            </section>
          ))
        )}
      </main>

      {/* ── 6. Bottom Sticky Cart Bar ── */}
      <CartBar
        cartItemCount={cartItemCount}
        cartTotal={cartTotal}
        onOpenCart={() => setIsCartOpen(true)}
        lang={lang}
      />

      {/* ── 7. Item Customization BottomSheet ── */}
      <ItemDetailSheet
        isOpen={Boolean(activeItemForSheet)}
        item={activeItemForSheet}
        onClose={() => setActiveItemForSheet(null)}
        onAddToCart={handleAddCustomizedToCart}
        lang={lang}
        loc={loc}
      />

      {/* ── 8. Review Cart & Checkout BottomSheet ── */}
      <CartSheet
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        tableNumber={tableNumber}
        taxPercent={taxPercent}
        subtotal={cartSubtotal}
        tax={cartTax}
        discount={cartDiscount}
        total={cartTotal}
        coupons={restaurant?.coupons || []}
        appliedCoupon={appliedCoupon}
        onApplyCoupon={handleApplyCoupon}
        onRemoveCoupon={handleRemoveCoupon}
        customerName={customerName}
        onChangeCustomerName={setCustomerName}
        customerPhone={customerPhone}
        onChangeCustomerPhone={setCustomerPhone}
        customerBirthday={customerBirthday}
        onChangeCustomerBirthday={setCustomerBirthday}
        orderNote={orderNote}
        onChangeOrderNote={setOrderNote}
        onUpdateQty={handleUpdateCartQty}
        onPlaceOrder={handlePlaceOrder}
        isSubmitting={isSubmitting}
        submitError={submitError}
        lang={lang}
        loc={loc}
      />

      {/* ── 9. Order Placed Success Confirmation ── */}
      {placedOrderSuccess && (
        <OrderStatusScreen
          order={placedOrderSuccess}
          tableNumber={tableNumber}
          onDismiss={() => setPlacedOrderSuccess(null)}
          onOpenGames={() => {
            setPlacedOrderSuccess(null)
            setIsGamesOpen(true)
          }}
          lang={lang}
        />
      )}

      {/* ── 10. Service Screen (Request Waiter & Guest WiFi Password) ── */}
      <ServiceScreenSheet
        isOpen={isServiceOpen}
        onClose={() => setIsServiceOpen(false)}
        restaurantSlug={restaurantSlug}
        restaurant={restaurant}
        tableNumber={tableNumber}
        lang={lang}
      />

      {/* ── 11. Bill Screen (Requesting for Bill, Cash/UPI, Coupon, Tip) ── */}
      <BillScreenSheet
        isOpen={isBillOpen}
        onClose={() => setIsBillOpen(false)}
        restaurantSlug={restaurantSlug}
        restaurant={restaurant}
        tableNumber={tableNumber}
        sessionSummary={sessionSummary}
        sessionToken={sessionToken}
        pastOrders={pastOrders}
        cartTotal={cartTotal}
        customerName={customerName}
        customerPhone={customerPhone}
        appliedCoupon={appliedCoupon}
        onApplyCoupon={handleApplyCoupon}
        onRemoveCoupon={handleRemoveCoupon}
        lang={lang}
      />

      {/* ── 12. Mobile Glass Sidebar Drawer ── */}
      <CustomerSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        restaurant={restaurant}
        tableNumber={tableNumber}
        lang={lang}
        onSetLang={setLangAndPersist}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        vegOnly={vegOnly}
        onToggleVegOnly={() => setVegOnly((v) => !v)}
        onOpenService={() => setIsServiceOpen(true)}
        onOpenBill={() => setIsBillOpen(true)}
        onOpenGames={() => setIsGamesOpen(true)}
        onOpenContact={() => setIsContactOpen(true)}
        billTotal={sessionSummary?.total || 0}
        activeOrdersCount={(pastOrders || []).filter((o) => o.status !== 'cancelled').length}
      />

      {/* ── 12b. Wait-Time Multiplayer Games Sheet ── */}
      <GamesSheet
        isOpen={isGamesOpen}
        onClose={() => setIsGamesOpen(false)}
        socket={customerSocketRef.current}
        tableNumber={tableNumber || '1'}
        customerName={customerName}
        lang={lang}
      />

      {/* ── 13. Contact Us Sheet (Phone, Email, WhatsApp, Address & Map) ── */}
      <ContactUsSheet
        isOpen={isContactOpen}
        onClose={() => setIsContactOpen(false)}
        restaurant={restaurant}
        tableNumber={tableNumber}
        lang={lang}
      />
      </div>
    </div>
  )
}
