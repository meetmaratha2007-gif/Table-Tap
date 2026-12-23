import React, { useState, useEffect, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Building2,
  Receipt,
  Sparkles,
  Save,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  Settings,
  Wifi,
  Star,
  Palette,
  Tag,
  Wallet,
  Upload,
  Trash2,
  Plus,
  Sun,
  Moon,
  Check,
  Image as ImageIcon,
  MapPin,
  LocateFixed,
  Mail,
  Users,
} from 'lucide-react'
import AdminStaffPage from './AdminStaffPage'
import api from '../../services/api'
import { useToast } from '../../components/ui/Toast'
import { resolveImageUrl } from '../../utils/imageUrl'
import { BRAND_COLOR_PRESETS, applyBrandColor } from '../../utils/brandTheme'
import { DEFAULT_BANNER_PATHS } from '../../components/shared/CafeBannerCarousel'

const normalizeBanners = (arr) => [0, 1, 2].map((i) => String(arr?.[i] || '').trim())
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Textarea from '../../components/ui/Textarea'
import Card from '../../components/ui/Card'
import Skeleton from '../../components/ui/Skeleton'

const SECTION_TABS = [
  { id: 'branding', label: 'Profile & Brand', icon: Building2 },
  { id: 'payments', label: 'Billing & Payments', icon: Wallet },
  { id: 'offers', label: 'Offers & WiFi', icon: Tag },
  { id: 'staff', label: 'Staff & Roles', icon: Users },
  { id: 'contact', label: 'Contact & Plan', icon: Star },
]

export default function AdminSettingsPage() {
  const { success: toastSuccess, error: toastError } = useToast()
  const [searchParams] = useSearchParams()

  const cachedRest = api.getCached('/api/restaurant/me')?.data?.restaurant
  const cachedForm = cachedRest
    ? {
        name: cachedRest.name || '',
        phone: cachedRest.phone || '',
        email: cachedRest.email || '',
        whatsappNumber: cachedRest.whatsappNumber || '',
        city: cachedRest.city || '',
        address: cachedRest.address || '',
        logoUrl: cachedRest.logoUrl || '',
        taxPercent: cachedRest.settings?.taxPercent ?? 0,
        serviceChargePercent: cachedRest.settings?.serviceChargePercent ?? 0,
        wifiName: cachedRest.settings?.wifiName || '',
        wifiPassword: cachedRest.settings?.wifiPassword || '',
        googleReviewUrl: cachedRest.settings?.googleReviewUrl || '',
        upiId: cachedRest.settings?.upiId || '',
        bankDetails: cachedRest.settings?.bankDetails || '',
        brandColor: cachedRest.settings?.brandColor || '#f97316',
        themeMode: cachedRest.settings?.themeMode || 'light',
        banners: normalizeBanners(cachedRest.settings?.banners),
        coupons: cachedRest.settings?.coupons || [],
        paymentModes: {
          upi: cachedRest.settings?.paymentModes?.upi !== false,
          card: cachedRest.settings?.paymentModes?.card !== false,
          cash: cachedRest.settings?.paymentModes?.cash !== false,
          bankTransfer: cachedRest.settings?.paymentModes?.bankTransfer !== false,
        },
      }
    : null

  const [activeTab, setActiveTab] = useState(() => {
    const t = searchParams.get('tab')
    return SECTION_TABS.some((s) => s.id === t) ? t : 'branding'
  })
  const [loading, setLoading] = useState(!cachedRest)
  const [saving, setSaving] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [uploadingBannerIdx, setUploadingBannerIdx] = useState(null)
  const [savingBanners, setSavingBanners] = useState(false)
  const [savedBannerMsg, setSavedBannerMsg] = useState('')
  const [error, setError] = useState(null)
  const [successMsg, setSuccessMsg] = useState(null)

  const [newCoupon, setNewCoupon] = useState({
    code: '',
    type: 'percent',
    value: '20',
  })

  const [formData, setFormData] = useState(
    cachedForm || {
      name: '',
      phone: '',
      email: '',
      whatsappNumber: '',
      city: '',
      address: '',
      logoUrl: '',
      taxPercent: 5,
      serviceChargePercent: 0,
      wifiName: '',
      wifiPassword: '',
      googleReviewUrl: '',
      upiId: '',
      bankDetails: '',
      brandColor: '#f97316',
      themeMode: 'light',
      banners: ['', '', ''],
      coupons: [],
      paymentModes: {
        upi: true,
        card: true,
        cash: true,
        bankTransfer: true,
      },
      geofenceEnabled: false,
      latitude: '',
      longitude: '',
      allowedRadiusMeters: 150,
    }
  )

  const [initialData, setInitialData] = useState(cachedForm)

  const [readOnlyInfo, setReadOnlyInfo] = useState({
    slug: cachedRest?.slug || '',
    planStatus: cachedRest?.plan?.status || 'pilot',
    pilotEndsAt: cachedRest?.plan?.pilotEndsAt || null,
    emailServiceReady: Boolean(cachedRest?.settings?.emailServiceReady),
  })
  const [locatingGps, setLocatingGps] = useState(false)

  useEffect(() => {
    const fetchSettings = async () => {
      const hasCached = Boolean(api.getCached('/api/restaurant/me'))
      try {
        if (!hasCached) setLoading(true)
        setError(null)
        const res = await api.get('/api/restaurant/me')
        const r = res.data?.restaurant || {}

        const data = {
          name: r.name || '',
          phone: r.phone || '',
          email: r.email || '',
          whatsappNumber: r.whatsappNumber || '',
          city: r.city || '',
          address: r.address || '',
          logoUrl: r.logoUrl || '',
          taxPercent: r.settings?.taxPercent ?? 0,
          serviceChargePercent: r.settings?.serviceChargePercent ?? 0,
          wifiName: r.settings?.wifiName || '',
          wifiPassword: r.settings?.wifiPassword || '',
          googleReviewUrl: r.settings?.googleReviewUrl || '',
          upiId: r.settings?.upiId || '',
          bankDetails: r.settings?.bankDetails || '',
          brandColor: r.settings?.brandColor || '#f97316',
          themeMode: r.settings?.themeMode || 'light',
          banners: normalizeBanners(r.settings?.banners),
          coupons: r.settings?.coupons || [],
          paymentModes: {
            upi: r.settings?.paymentModes?.upi !== false,
            card: r.settings?.paymentModes?.card !== false,
            cash: r.settings?.paymentModes?.cash !== false,
            bankTransfer: r.settings?.paymentModes?.bankTransfer !== false,
          },
          geofenceEnabled: Boolean(r.settings?.geofenceEnabled),
          latitude:
            r.settings?.latitude !== null && r.settings?.latitude !== undefined
              ? String(r.settings.latitude)
              : '',
          longitude:
            r.settings?.longitude !== null && r.settings?.longitude !== undefined
              ? String(r.settings.longitude)
              : '',
          allowedRadiusMeters: r.settings?.allowedRadiusMeters ?? 150,
        }

        applyBrandColor(data.brandColor)
        setFormData(data)
        setInitialData(data)
        setReadOnlyInfo({
          slug: r.slug || '',
          planStatus: r.plan?.status || 'pilot',
          pilotEndsAt: r.plan?.pilotEndsAt || null,
          emailServiceReady: Boolean(r.settings?.emailServiceReady),
        })
        setLoading(false)
      } catch (err) {
        console.error('Failed to load restaurant settings:', err)
        if (!hasCached) {
          setError(err.message || 'Unable to load restaurant settings')
        }
        setLoading(false)
      }
    }

    fetchSettings()
  }, [])

  const isDirty = useMemo(() => {
    if (!initialData) return false
    return JSON.stringify(formData) !== JSON.stringify(initialData)
  }, [formData, initialData])

  const hasBannerChanges = useMemo(() => {
    if (!initialData) return false
    return (
      JSON.stringify(normalizeBanners(formData.banners)) !==
      JSON.stringify(normalizeBanners(initialData.banners))
    )
  }, [formData.banners, initialData])

  // Track which section tabs have unsaved changes
  const dirtyTabs = useMemo(() => {
    if (!initialData) return {}
    const branding =
      formData.name !== initialData.name ||
      formData.phone !== initialData.phone ||
      formData.city !== initialData.city ||
      formData.address !== initialData.address ||
      formData.logoUrl !== initialData.logoUrl ||
      formData.brandColor !== initialData.brandColor ||
      formData.themeMode !== initialData.themeMode ||
      JSON.stringify(formData.banners) !== JSON.stringify(initialData.banners)

    const payments =
      String(formData.taxPercent) !== String(initialData.taxPercent) ||
      String(formData.serviceChargePercent) !== String(initialData.serviceChargePercent) ||
      formData.upiId !== initialData.upiId ||
      formData.bankDetails !== initialData.bankDetails ||
      JSON.stringify(formData.paymentModes) !== JSON.stringify(initialData.paymentModes)

    const offers =
      formData.wifiName !== initialData.wifiName ||
      formData.wifiPassword !== initialData.wifiPassword ||
      JSON.stringify(formData.coupons) !== JSON.stringify(initialData.coupons)

    const contact =
      formData.email !== initialData.email ||
      formData.whatsappNumber !== initialData.whatsappNumber ||
      formData.googleReviewUrl !== initialData.googleReviewUrl

    return { branding, payments, offers, contact }
  }, [formData, initialData])

  const handleReset = async () => {
    if (!initialData) return
    const logoWasUploaded = formData.logoUrl !== initialData.logoUrl
    setFormData(initialData)
    applyBrandColor(initialData.brandColor)
    setError(null)

    if (logoWasUploaded) {
      try {
        await api.patch('/api/restaurant/me', { logoUrl: initialData.logoUrl || '' })
        api.clearCache(['/api/restaurant/me'])
      } catch {}
    }
  }

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    const fd = new FormData()
    fd.append('image', file)

    try {
      setUploadingLogo(true)
      const res = await api.post('/api/restaurant/me/logo', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      const newLogoUrl = res.data?.logoUrl || ''
      setFormData((prev) => ({ ...prev, logoUrl: newLogoUrl }))
      api.clearCache(['/api/restaurant/me'])
      toastSuccess('Logo uploaded! Click Save Changes to confirm.')
    } catch (err) {
      toastError(err.message || 'Failed to upload logo')
    } finally {
      setUploadingLogo(false)
    }
  }

  const handleRemoveLogo = () => {
    setFormData((prev) => ({ ...prev, logoUrl: '' }))
  }

  const handleBannerUpload = async (idx, e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    const fd = new FormData()
    fd.append('image', file)

    try {
      setUploadingBannerIdx(idx)
      const res = await api.post(`/api/restaurant/me/banners/${idx}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      const nextBanners = normalizeBanners(res.data?.banners)
      setFormData((prev) => ({ ...prev, banners: nextBanners }))
      setInitialData((prev) => (prev ? { ...prev, banners: nextBanners } : prev))
      api.clearCache(['/api/restaurant/me'])
      setSavedBannerMsg(`Banner ${idx + 1} uploaded & saved live!`)
      setTimeout(() => setSavedBannerMsg(''), 4000)
      toastSuccess(`Banner ${idx + 1} updated live!`)
    } catch (err) {
      toastError(err.message || `Failed to upload banner ${idx + 1}`)
    } finally {
      setUploadingBannerIdx(null)
    }
  }

  const handleResetBanner = async (idx) => {
    const current = String(formData.banners?.[idx] || '').trim()
    if (!current) return

    if (current.startsWith('/uploads/')) {
      try {
        setUploadingBannerIdx(idx)
        const res = await api.delete(`/api/restaurant/me/banners/${idx}`)
        const nextBanners = normalizeBanners(res.data?.banners)
        setFormData((prev) => ({ ...prev, banners: nextBanners }))
        setInitialData((prev) => (prev ? { ...prev, banners: nextBanners } : prev))
        api.clearCache(['/api/restaurant/me'])
        setSavedBannerMsg(`Banner ${idx + 1} reset to default!`)
        setTimeout(() => setSavedBannerMsg(''), 4000)
        toastSuccess(`Banner ${idx + 1} reset to default!`)
      } catch (err) {
        toastError(err.message || `Failed to reset banner ${idx + 1}`)
      } finally {
        setUploadingBannerIdx(null)
      }
      return
    }

    const nextBanners = normalizeBanners(formData.banners)
    nextBanners[idx] = ''
    setFormData((prev) => ({ ...prev, banners: nextBanners }))
  }

  const handleBannerUrlChange = (idx, value) => {
    setFormData((prev) => {
      const next = normalizeBanners(prev.banners)
      next[idx] = value
      return { ...prev, banners: next }
    })
  }

  const handleSaveBanners = async () => {
    if (savingBanners) return
    const cleaned = normalizeBanners(formData.banners)
    for (let i = 0; i < cleaned.length; i++) {
      const v = cleaned[i]
      if (
        v &&
        !/^https:\/\/[^\s]+$/i.test(v) &&
        !v.startsWith('/uploads/') &&
        !v.startsWith('/landing/')
      ) {
        toastError(`Banner ${i + 1} URL must start with https:// (or leave empty for default)`)
        return
      }
    }

    try {
      setSavingBanners(true)
      const res = await api.patch('/api/restaurant/me', { banners: cleaned })
      const updated = res.data?.restaurant
      const savedList = normalizeBanners(updated?.settings?.banners ?? cleaned)
      setFormData((prev) => ({ ...prev, banners: savedList }))
      setInitialData((prev) => (prev ? { ...prev, banners: savedList } : prev))
      api.clearCache(['/api/restaurant/me'])
      setSavedBannerMsg('All banners saved live!')
      setTimeout(() => setSavedBannerMsg(''), 4000)
      toastSuccess('Banner images saved live!')
    } catch (err) {
      toastError(err.message || 'Failed to save banner images')
    } finally {
      setSavingBanners(false)
    }
  }

  const handleAddCoupon = () => {
    const code = newCoupon.code
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '')
    if (!code) {
      toastError('Enter a valid coupon code (e.g. WELCOME20)')
      return
    }
    if ((formData.coupons || []).some((c) => c.code === code)) {
      toastError(`Coupon ${code} already exists`)
      return
    }
    const value = Math.max(1, Number(newCoupon.value) || 10)
    setFormData((prev) => ({
      ...prev,
      coupons: [
        ...(prev.coupons || []),
        { code, type: newCoupon.type, value, minOrder: 0, isActive: true },
      ],
    }))
    setNewCoupon({ code: '', type: 'percent', value: '20' })
  }

  const handleToggleCoupon = (code) => {
    setFormData((prev) => ({
      ...prev,
      coupons: (prev.coupons || []).map((c) =>
        c.code === code ? { ...c, isActive: !c.isActive } : c
      ),
    }))
  }

  const handleDeleteCoupon = (code) => {
    setFormData((prev) => ({
      ...prev,
      coupons: (prev.coupons || []).filter((c) => c.code !== code),
    }))
  }

  const handleSubmit = async (e) => {
    if (e) e.preventDefault()
    setError(null)
    setSuccessMsg(null)

    const trimmedName = formData.name.trim()
    if (!trimmedName || trimmedName.length > 80) {
      setError('Restaurant name must be between 1 and 80 characters.')
      setActiveTab('branding')
      return
    }

    const trimmedPhone = formData.phone.trim()
    if (trimmedPhone !== '' && !/^[6-9]\d{9}$/.test(trimmedPhone)) {
      setError('Phone number must be a valid 10-digit Indian mobile number or empty.')
      setActiveTab('branding')
      return
    }

    const trimmedLogo = formData.logoUrl.trim()
    if (
      trimmedLogo !== '' &&
      !trimmedLogo.startsWith('https://') &&
      !trimmedLogo.startsWith('/uploads/')
    ) {
      setError('Logo URL must be an https URL, uploaded image, or left empty.')
      setActiveTab('branding')
      return
    }

    const tax = Number(formData.taxPercent)
    if (isNaN(tax) || tax < 0 || tax > 28) {
      setError('Tax percentage must be between 0% and 28%.')
      setActiveTab('payments')
      return
    }

    const sc = Number(formData.serviceChargePercent)
    if (isNaN(sc) || sc < 0 || sc > 20) {
      setError('Service charge percentage must be between 0% and 20%.')
      setActiveTab('payments')
      return
    }

    try {
      setSaving(true)

      const payload = {
        name: trimmedName,
        phone: trimmedPhone,
        email: (formData.email || '').trim(),
        whatsappNumber: (formData.whatsappNumber || '').trim(),
        city: formData.city.trim(),
        address: formData.address.trim(),
        taxPercent: tax,
        serviceChargePercent: sc,
        wifiName: (formData.wifiName || '').trim(),
        wifiPassword: (formData.wifiPassword || '').trim(),
        googleReviewUrl: (formData.googleReviewUrl || '').trim(),
        upiId: (formData.upiId || '').trim(),
        bankDetails: (formData.bankDetails || '').trim(),
        brandColor: formData.brandColor || '#f97316',
        themeMode: formData.themeMode || 'light',
        banners: normalizeBanners(formData.banners),
        coupons: formData.coupons || [],
        paymentModes: formData.paymentModes || {
          upi: true,
          card: true,
          cash: true,
          bankTransfer: true,
        },
        geofenceEnabled: Boolean(formData.geofenceEnabled),
        latitude:
          formData.latitude === '' || formData.latitude === null
            ? null
            : Number(formData.latitude),
        longitude:
          formData.longitude === '' || formData.longitude === null
            ? null
            : Number(formData.longitude),
        allowedRadiusMeters: Math.max(
          30,
          Math.min(1000, Number(formData.allowedRadiusMeters) || 150)
        ),
      }
      if (trimmedLogo !== (initialData?.logoUrl || '')) {
        payload.logoUrl = trimmedLogo
      }

      const res = await api.patch('/api/restaurant/me', payload)
      const updated = res.data?.restaurant

      if (updated) {
        const newData = {
          name: updated.name || '',
          phone: updated.phone || '',
          email: updated.email || '',
          whatsappNumber: updated.whatsappNumber || '',
          city: updated.city || '',
          address: updated.address || '',
          logoUrl: updated.logoUrl || '',
          taxPercent: updated.settings?.taxPercent ?? 0,
          serviceChargePercent: updated.settings?.serviceChargePercent ?? 0,
          wifiName: updated.settings?.wifiName || '',
          wifiPassword: updated.settings?.wifiPassword || '',
          googleReviewUrl: updated.settings?.googleReviewUrl || '',
          upiId: updated.settings?.upiId || '',
          bankDetails: updated.settings?.bankDetails || '',
          brandColor: updated.settings?.brandColor || '#f97316',
          themeMode: updated.settings?.themeMode || 'light',
          banners: normalizeBanners(updated.settings?.banners),
          coupons: updated.settings?.coupons || [],
          paymentModes: {
            upi: updated.settings?.paymentModes?.upi !== false,
            card: updated.settings?.paymentModes?.card !== false,
            cash: updated.settings?.paymentModes?.cash !== false,
            bankTransfer: updated.settings?.paymentModes?.bankTransfer !== false,
          },
        }
        applyBrandColor(newData.brandColor)
        setFormData(newData)
        setInitialData(newData)
      }

      setSuccessMsg('Settings saved!')
      setTimeout(() => setSuccessMsg(null), 3500)
      toastSuccess('Restaurant settings saved!')
    } catch (err) {
      setError(err.message || 'Failed to update restaurant settings.')
      toastError(err.message || 'Failed to update settings')
    } finally {
      setSaving(false)
    }
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Active'
    try {
      return new Date(dateStr).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    } catch {
      return dateStr
    }
  }

  return (
    <div className="space-y-6 pb-28 md:pb-20 max-w-4xl mx-auto">
      {/* Page Header */}
      <div className="space-y-4">
        <div>
          <h1 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Settings className="w-5 h-5 text-orange-600 shrink-0" />
            <span>Restaurant Settings</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5 font-medium">
            Pick a section below to update branding, payment options, coupons, or cafe contact info
          </p>
        </div>

        {/* Clean 4-Section Navigation Bar */}
        <div
          className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          role="tablist"
          aria-label="Settings sections"
        >
          {SECTION_TABS.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            const hasChanges = Boolean(dirtyTabs[tab.id])

            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[42px] px-4 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-2 border transition cursor-pointer shrink-0 ${
                  isActive
                    ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-orange-400' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
                {hasChanges && (
                  <span
                    className="w-2 h-2 rounded-full bg-orange-500 shrink-0"
                    title="Unsaved changes in this section"
                  />
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Feedback Alerts */}
      {error && (
        <div
          className="p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-2xl flex items-start gap-3"
          role="alert"
        >
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <p className="flex-1 font-medium">{error}</p>
        </div>
      )}

      {successMsg && (
        <div
          className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-2xl flex items-start gap-3"
          role="status"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <p className="flex-1 font-medium">{successMsg}</p>
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-64 rounded-2xl" />
          <Skeleton className="h-44 rounded-2xl" />
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* ════════════════════════════════════════════════════════════════
              TAB 1: PROFILE & BRANDING
             ════════════════════════════════════════════════════════════════ */}
          {activeTab === 'branding' && (
            <div className="space-y-6">
              {/* Cafe Logo & Identity */}
              <Card className="p-6 space-y-5">
                <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
                  <Building2 className="w-5 h-5 text-orange-600" />
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Cafe Logo & Profile</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Shown at the top of your QR menu, sidebar, and receipts
                    </p>
                  </div>
                </div>

                {/* Change Logo Row */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-2xl bg-slate-50/70 border border-slate-200/80">
                  <div className="w-16 h-16 shrink-0 rounded-2xl bg-white border border-slate-200 overflow-hidden flex items-center justify-center text-xl font-black text-orange-600">
                    {formData.logoUrl ? (
                      <img
                        src={resolveImageUrl(formData.logoUrl)}
                        alt="Cafe Logo"
                        className="w-full h-full object-contain p-1"
                      />
                    ) : (
                      formData.name?.charAt(0) || 'T'
                    )}
                  </div>

                  <div className="flex-1 space-y-2 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <label className="min-h-[38px] px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingLogo ? 'Uploading...' : 'Upload New Logo'}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          disabled={uploadingLogo}
                          onChange={handleLogoUpload}
                        />
                      </label>
                      {formData.logoUrl && (
                        <button
                          type="button"
                          onClick={handleRemoveLogo}
                          disabled={uploadingLogo}
                          className="min-h-[38px] px-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      PNG, JPG, or WebP supported. Or paste an external https image link below.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Restaurant Name"
                    required
                    maxLength={80}
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Demo Cafe"
                  />

                  <Input
                    label="Phone Number"
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="10-digit mobile (e.g. 9876500000)"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="City"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder="e.g. Jaipur"
                  />

                  <Input
                    label="Logo URL (optional)"
                    type="text"
                    value={formData.logoUrl}
                    onChange={(e) => setFormData({ ...formData, logoUrl: e.target.value })}
                    placeholder="https://example.com/logo.png"
                  />
                </div>

                <Textarea
                  label="Full Address"
                  rows={2}
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Street, Landmark, City, State, PIN"
                />
              </Card>

              {/* Ordering Screen Banner Images (3 Slides) */}
              <Card className="p-5 sm:p-6 space-y-5">
                <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
                  <ImageIcon className="w-5 h-5 text-orange-600 shrink-0" />
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Ordering Screen Banners (3 Images)
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Customize the 3 sliding cafe photos shown at the top of your customer QR menu. Upload straight from phone or paste an https:// image link.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[0, 1, 2].map((idx) => {
                    const customVal = String(formData.banners?.[idx] || '').trim()
                    const initialVal = String(initialData?.banners?.[idx] || '').trim()
                    const slotDirty = customVal !== initialVal
                    const fallbackPath = DEFAULT_BANNER_PATHS[idx]
                    const previewSrc = resolveImageUrl(customVal || fallbackPath)
                    const isUploading = uploadingBannerIdx === idx

                    return (
                      <div
                        key={idx}
                        className={`rounded-2xl border overflow-hidden flex flex-col transition-colors ${
                          slotDirty
                            ? 'border-orange-400 bg-orange-50/30 ring-1 ring-orange-400/30'
                            : 'border-slate-200/80 bg-slate-50/70'
                        }`}
                      >
                        <div className="relative aspect-[5/2] bg-slate-900 overflow-hidden">
                          <img
                            src={previewSrc}
                            alt={`Ordering banner ${idx + 1}`}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              if (!e.currentTarget.dataset.fallbackApplied) {
                                e.currentTarget.dataset.fallbackApplied = '1'
                                e.currentTarget.src = fallbackPath
                              }
                            }}
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/65 backdrop-blur-xs text-[10px] font-bold text-white">
                            Banner {idx + 1}
                          </span>
                          <span
                            className={`absolute top-2 right-2 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              slotDirty
                                ? 'bg-amber-500 text-white'
                                : customVal
                                ? 'bg-emerald-500/90 text-white'
                                : 'bg-white/85 text-slate-700'
                            }`}
                          >
                            {slotDirty ? 'Unsaved' : customVal ? 'Saved Live' : 'Default'}
                          </span>
                        </div>

                        <div className="p-3 space-y-2.5 flex-1 flex flex-col justify-between">
                          <div className="flex items-center gap-2">
                            <label className="flex-1 min-h-[40px] px-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition">
                              <Upload className="w-3.5 h-3.5 shrink-0" />
                              <span>{isUploading ? 'Uploading...' : 'Upload'}</span>
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                className="hidden"
                                disabled={isUploading}
                                onChange={(e) => handleBannerUpload(idx, e)}
                              />
                            </label>
                            {customVal && (
                              <button
                                type="button"
                                onClick={() => handleResetBanner(idx)}
                                disabled={isUploading}
                                className="min-h-[40px] px-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer transition shrink-0"
                                title={`Reset Banner ${idx + 1} to default`}
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            <input
                              type="url"
                              value={formData.banners?.[idx] || ''}
                              onChange={(e) => handleBannerUrlChange(idx, e.target.value)}
                              placeholder="Or paste https:// image URL"
                              className="flex-1 min-w-0 h-10 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none"
                            />
                            {slotDirty && (
                              <button
                                type="button"
                                onClick={handleSaveBanners}
                                disabled={savingBanners}
                                className="h-10 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0 cursor-pointer transition disabled:opacity-60"
                              >
                                {savingBanners ? '...' : 'Save'}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Explicit Save Banners Footer Bar (always visible inside card on mobile!) */}
                <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="text-[11px] text-slate-500">
                    {savedBannerMsg ? (
                      <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        {savedBannerMsg}
                      </span>
                    ) : hasBannerChanges ? (
                      <span className="font-semibold text-amber-700">
                        You have unsaved banner URL changes — tap Save Banners.
                      </span>
                    ) : (
                      <span>
                        Uploaded photos save immediately. Paste any <code className="font-mono">https://</code> URL &amp; tap <strong>Save Banners</strong>.
                      </span>
                    )}
                  </div>

                  <Button
                    type="button"
                    variant={hasBannerChanges ? 'primary' : 'secondary'}
                    size="sm"
                    icon={hasBannerChanges ? Save : Check}
                    loading={savingBanners}
                    onClick={handleSaveBanners}
                    className={`w-full sm:w-auto min-h-[42px] font-bold ${
                      !hasBannerChanges
                        ? 'text-emerald-700 border-emerald-200 bg-emerald-50 hover:bg-emerald-100'
                        : ''
                    }`}
                  >
                    {hasBannerChanges ? 'Save Banners' : 'All Banners Saved'}
                  </Button>
                </div>
              </Card>

              {/* Brand Color & App Theme */}
              <Card className="p-6 space-y-5">
                <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
                  <Palette className="w-5 h-5 text-orange-600" />
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Brand Color & Theme</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Changes the accent color and default Day / Night mode across your app
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Brand Accent Color
                  </label>
                  <div className="flex items-center gap-2 flex-wrap">
                    {BRAND_COLOR_PRESETS.map((preset) => {
                      const selected =
                        (formData.brandColor || '').toLowerCase() === preset.hex.toLowerCase()
                      return (
                        <button
                          key={preset.hex}
                          type="button"
                          onClick={() => {
                            applyBrandColor(preset.hex)
                            setFormData({ ...formData, brandColor: preset.hex })
                          }}
                          className={`h-10 px-3 rounded-xl border text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
                            selected
                              ? 'border-slate-900 bg-slate-900 text-white'
                              : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full border border-white/50 shrink-0 flex items-center justify-center"
                            style={{ backgroundColor: preset.hex }}
                          >
                            {selected && <Check className="w-2.5 h-2.5 text-white" />}
                          </span>
                          <span>{preset.name}</span>
                        </button>
                      )
                    })}

                    <label className="h-10 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-2 cursor-pointer">
                      <input
                        type="color"
                        value={formData.brandColor || '#f97316'}
                        onChange={(e) => {
                          const val = e.target.value
                          applyBrandColor(val)
                          setFormData({ ...formData, brandColor: val })
                        }}
                        className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer"
                      />
                      <span>Custom ({formData.brandColor})</span>
                    </label>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Default Customer Theme Mode
                  </label>
                  <div className="grid grid-cols-2 gap-3 max-w-md">
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, themeMode: 'light' })}
                      className={`min-h-[44px] px-4 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                        formData.themeMode === 'light'
                          ? 'bg-orange-50 border-orange-500 text-orange-700'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Sun className="w-4 h-4" />
                      <span>Day / Light</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, themeMode: 'dark' })}
                      className={`min-h-[44px] px-4 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                        formData.themeMode === 'dark'
                          ? 'bg-slate-900 border-slate-900 text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Moon className="w-4 h-4" />
                      <span>Night / Dark</span>
                    </button>
                  </div>
                </div>
              </Card>
            </div>
          )}

          {/* ════════════════════════════════════════════════════════════════
              TAB 2: BILLING & PAYMENT MODES
             ════════════════════════════════════════════════════════════════ */}
          {activeTab === 'payments' && (
            <div className="space-y-6">
              {/* Payment Modes Toggle Switches */}
              <Card className="p-6 space-y-4">
                <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
                  <Wallet className="w-5 h-5 text-orange-600" />
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Customer Payment Modes
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Toggle which payment options appear on the customer Pay at Table screen
                    </p>
                  </div>
                </div>

                <div className="divide-y divide-slate-100">
                  {[
                    { key: 'upi', label: 'Online UPI', desc: 'UPI apps & cafe UPI ID' },
                    { key: 'card', label: 'Card', desc: 'Debit / Credit card machine at table' },
                    { key: 'cash', label: 'Cash at Table', desc: 'Pay cash directly to waiter' },
                    { key: 'bankTransfer', label: 'Bank Transfer', desc: 'Direct NEFT / IMPS transfer' },
                  ].map((mode) => {
                    const enabled = formData.paymentModes?.[mode.key] !== false
                    return (
                      <div
                        key={mode.key}
                        className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-4"
                      >
                        <div>
                          <span className="text-sm font-bold text-slate-900 block">
                            {mode.label}
                          </span>
                          <span className="text-xs text-slate-500">{mode.desc}</span>
                        </div>

                        <button
                          type="button"
                          role="switch"
                          aria-checked={enabled}
                          onClick={() =>
                            setFormData((prev) => ({
                              ...prev,
                              paymentModes: {
                                ...(prev.paymentModes || {}),
                                [mode.key]: !enabled,
                              },
                            }))
                          }
                          aria-pressed={enabled}
                          aria-label={`Toggle ${mode.label}`}
                          className={`w-12 h-6 rounded-full p-0.5 flex items-center transition-colors shrink-0 cursor-pointer ${
                            enabled ? 'bg-emerald-500 justify-end' : 'bg-slate-300 justify-start'
                          }`}
                        >
                          <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
                        </button>
                      </div>
                    )
                  })}
                </div>
              </Card>

              {/* UPI & Bank Transfer Receiving Details */}
              <Card className="p-6 space-y-5">
                <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
                  <Receipt className="w-5 h-5 text-orange-600" />
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Taxes & Receiving Accounts
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      GST, service charge rates, and UPI / bank account details for customer bills
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="GST / Tax Rate (%)"
                    type="number"
                    min="0"
                    max="28"
                    step="0.1"
                    required
                    value={formData.taxPercent}
                    onChange={(e) => setFormData({ ...formData, taxPercent: e.target.value })}
                    placeholder="5"
                  />

                  <Input
                    label="Service Charge (%)"
                    type="number"
                    min="0"
                    max="20"
                    step="0.5"
                    required
                    value={formData.serviceChargePercent}
                    onChange={(e) =>
                      setFormData({ ...formData, serviceChargePercent: e.target.value })
                    }
                    placeholder="0"
                  />
                </div>

                <Input
                  label="Cafe UPI ID"
                  maxLength={100}
                  value={formData.upiId}
                  onChange={(e) => setFormData({ ...formData, upiId: e.target.value })}
                  placeholder="e.g. democafe@upi"
                  helperText="Displayed when guest picks UPI on Bill Screen"
                />

                <Textarea
                  label="Bank Transfer Details (optional)"
                  rows={2}
                  maxLength={300}
                  value={formData.bankDetails}
                  onChange={(e) => setFormData({ ...formData, bankDetails: e.target.value })}
                  placeholder="Account Name • Bank Name • A/C Number • IFSC"
                />
              </Card>
            </div>
          )}

          {/* ════════════════════════════════════════════════════════════════
              TAB 3: OFFERS & GUEST WIFI
             ════════════════════════════════════════════════════════════════ */}
          {activeTab === 'offers' && (
            <div className="space-y-6">
              {/* Discount Coupons */}
              <Card className="p-6 space-y-5">
                <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
                  <Tag className="w-5 h-5 text-orange-600" />
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Discount Coupons</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Customers can apply active coupons on Cart and Bill Screen (e.g. WELCOME20)
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                  <div className="sm:col-span-4">
                    <Input
                      label="Coupon Code"
                      maxLength={24}
                      value={newCoupon.code}
                      onChange={(e) =>
                        setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })
                      }
                      placeholder="WELCOME20"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Discount Type
                    </label>
                    <select
                      value={newCoupon.type}
                      onChange={(e) => setNewCoupon({ ...newCoupon, type: e.target.value })}
                      className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800"
                    >
                      <option value="percent">% Off</option>
                      <option value="flat">₹ Flat Off</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <Input
                      label={newCoupon.type === 'percent' ? 'Percent %' : 'Amount ₹'}
                      type="number"
                      min="1"
                      max={newCoupon.type === 'percent' ? '90' : '10000'}
                      value={newCoupon.value}
                      onChange={(e) => setNewCoupon({ ...newCoupon, value: e.target.value })}
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <button
                      type="button"
                      onClick={handleAddCoupon}
                      className="w-full min-h-[42px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Coupon</span>
                    </button>
                  </div>
                </div>

                {(formData.coupons || []).length === 0 ? (
                  <p className="text-xs text-slate-400">
                    No coupons yet. Create one above so customers can redeem a discount.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {(formData.coupons || []).map((c) => (
                      <div
                        key={c.code}
                        className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="px-2.5 py-1 rounded-lg bg-orange-50 border border-orange-200 text-orange-700 font-black text-xs tracking-wider">
                            {c.code}
                          </span>
                          <span className="text-xs font-bold text-slate-800">
                            {c.type === 'flat' ? `₹${c.value} OFF` : `${c.value}% OFF`}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={c.isActive !== false}
                            onClick={() => handleToggleCoupon(c.code)}
                            aria-pressed={c.isActive !== false}
                            className={`w-11 h-6 rounded-full p-0.5 flex items-center transition-colors cursor-pointer ${
                              c.isActive !== false
                                ? 'bg-emerald-500 justify-end'
                                : 'bg-slate-300 justify-start'
                            }`}
                            title={c.isActive !== false ? 'Active' : 'Paused'}
                          >
                            <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteCoupon(c.code)}
                            className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                            aria-label={`Delete coupon ${c.code}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              {/* Guest WiFi Details */}
              <Card className="p-6 space-y-5">
                <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
                  <Wifi className="w-5 h-5 text-orange-600" />
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Guest WiFi Details</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Shown on Customer Sidebar & Service Screen so guests can copy the password
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="WiFi Network Name (SSID)"
                    maxLength={60}
                    value={formData.wifiName}
                    onChange={(e) => setFormData({ ...formData, wifiName: e.target.value })}
                    placeholder="e.g. DemoCafe_Guest"
                  />

                  <Input
                    label="WiFi Password"
                    maxLength={60}
                    value={formData.wifiPassword}
                    onChange={(e) => setFormData({ ...formData, wifiPassword: e.target.value })}
                    placeholder="e.g. DemoCafe@2026"
                  />
                </div>
              </Card>
            </div>
          )}

          {/* ════════════════════════════════════════════════════════════════
              TAB 4: CONTACT, REVIEWS & PLAN
             ════════════════════════════════════════════════════════════════ */}
          {activeTab === 'contact' && (
            <div className="space-y-6">
              <Card className="p-6 space-y-5">
                <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
                  <Star className="w-5 h-5 text-orange-600" />
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Cafe Contact & Google Reviews
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Used on the customer Contact Us page and Bill Screen review links
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Cafe Email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="e.g. hello@democafe.in"
                  />

                  <Input
                    label="Cafe WhatsApp Number"
                    type="tel"
                    value={formData.whatsappNumber}
                    onChange={(e) =>
                      setFormData({ ...formData, whatsappNumber: e.target.value })
                    }
                    placeholder="e.g. 919876500000"
                    helperText="Include country code (e.g. 91 for India)"
                  />
                </div>

                <Input
                  label="Google Review URL"
                  type="url"
                  maxLength={300}
                  value={formData.googleReviewUrl}
                  onChange={(e) =>
                    setFormData({ ...formData, googleReviewUrl: e.target.value })
                  }
                  placeholder="https://g.page/r/..."
                  helperText="Direct link where guests leave a Google review"
                />
              </Card>

              <Card className="p-6 space-y-4">
                <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
                  <Sparkles className="w-5 h-5 text-orange-600" />
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Restaurant Identifier & Plan
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Account licensing and QR identifier info
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50">
                    <span className="text-slate-400 font-bold uppercase tracking-wider block">
                      QR Slug
                    </span>
                    <span className="font-bold text-slate-900 text-sm mt-1 block">
                      {readOnlyInfo.slug || '—'}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50">
                    <span className="text-slate-400 font-bold uppercase tracking-wider block">
                      Plan Tier
                    </span>
                    <span className="font-extrabold text-slate-900 text-sm uppercase mt-1 block">
                      {readOnlyInfo.planStatus}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50">
                    <span className="text-slate-400 font-bold uppercase tracking-wider block">
                      Status
                    </span>
                    <span className="font-semibold text-slate-800 text-sm mt-1 block">
                      {readOnlyInfo.pilotEndsAt
                        ? `Ends ${formatDate(readOnlyInfo.pilotEndsAt)}`
                        : 'Active'}
                    </span>
                  </div>
                </div>
              </Card>

              {/* ── Order Location Radius (Geofence 100–150m) ── */}
              <Card className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-orange-600" />
                    <h3 className="text-sm font-bold text-slate-900">
                      Order Location Radius (Geofence)
                    </h3>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(formData.geofenceEnabled)}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          geofenceEnabled: e.target.checked,
                        }))
                      }
                      className="w-4 h-4 accent-orange-500 rounded"
                    />
                    <span>{formData.geofenceEnabled ? 'Enabled' : 'Disabled'}</span>
                  </label>
                </div>

                <p className="text-xs text-slate-500">
                  When enabled, only guests physically within your chosen radius (e.g. 100–150m) of the cafe GPS coordinates can place orders.
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={locatingGps}
                    onClick={() => {
                      if (!navigator.geolocation) {
                        toastError('GPS is not supported on this browser.')
                        return
                      }
                      setLocatingGps(true)
                      navigator.geolocation.getCurrentPosition(
                        (pos) => {
                          setFormData((prev) => ({
                            ...prev,
                            latitude: pos.coords.latitude.toFixed(6),
                            longitude: pos.coords.longitude.toFixed(6),
                          }))
                          setLocatingGps(false)
                          toastSuccess('Cafe GPS location captured! Click Save Changes.')
                        },
                        () => {
                          setLocatingGps(false)
                          toastError('Could not read GPS location. Allow permission or enter manually.')
                        },
                        { enableHighAccuracy: true, timeout: 10000 }
                      )
                    }}
                    icon={LocateFixed}
                  >
                    {locatingGps ? 'Detecting GPS...' : 'Use My Current Location'}
                  </Button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Input
                    label="Latitude"
                    type="number"
                    step="any"
                    value={formData.latitude}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, latitude: e.target.value }))
                    }
                    placeholder="e.g. 26.912434"
                  />
                  <Input
                    label="Longitude"
                    type="number"
                    step="any"
                    value={formData.longitude}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, longitude: e.target.value }))
                    }
                    placeholder="e.g. 75.787271"
                  />
                  <Input
                    label="Allowed Radius (m)"
                    type="number"
                    min={30}
                    max={1000}
                    value={formData.allowedRadiusMeters}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        allowedRadiusMeters: e.target.value,
                      }))
                    }
                    placeholder="150"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  {[100, 150, 200].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({ ...prev, allowedRadiusMeters: m }))
                      }
                      className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                        Number(formData.allowedRadiusMeters) === m
                          ? 'bg-orange-500 text-white border-orange-500'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {m}m
                    </button>
                  ))}
                </div>
              </Card>

              {/* ── Email Receipt Status ── */}
              <Card className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-sky-600" />
                    <h3 className="text-sm font-bold text-slate-900">
                      Digital Email Receipts
                    </h3>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      readOnlyInfo.emailServiceReady
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}
                  >
                    {readOnlyInfo.emailServiceReady ? 'Active' : 'Needs SMTP / Resend'}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Guests can request a full digital receipt to their email right from the Bill Screen.{' '}
                  {!readOnlyInfo.emailServiceReady &&
                    'Configure RESEND_API_KEY or SMTP_HOST/SMTP_USER/SMTP_PASS on the server to enable sending.'}
                </p>
              </Card>
            </div>
          )}
        </form>
      )}

      {/* ── Tab: Staff & Roles (rendered outside Settings form so Add/Edit/Remove never trigger settings submit) ── */}
      {!loading && activeTab === 'staff' && (
        <div className="space-y-4">
          <AdminStaffPage />
        </div>
      )}

      {/* Floating Save & Reset Bar (always visible right above mobile bottom nav when dirty!) */}
      {isDirty && (
        <div className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] left-3 right-3 z-40 md:sticky md:bottom-3 md:left-auto md:right-auto bg-white/95 backdrop-blur-md border border-orange-300 rounded-2xl p-3 sm:p-3.5 shadow-2xl shadow-slate-900/20">
          <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-4">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-orange-500 animate-pulse shrink-0" />
              <span className="text-xs font-bold text-slate-800 truncate">
                Unsaved changes
              </span>
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <Button
                variant="secondary"
                size="sm"
                icon={RotateCcw}
                onClick={handleReset}
                disabled={saving}
              >
                Reset
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={Save}
                loading={saving}
                onClick={handleSubmit}
              >
                Save Changes
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
