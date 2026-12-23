import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import {
  Plus,
  Search,
  Upload,
  Image as ImageIcon,
  Trash2,
  Edit2,
  ChevronUp,
  ChevronDown,
  AlertCircle,
  Check,
  X,
  Camera,
  Layers,
  Sparkles,
  Eye,
  Pencil,
  Flame,
  ShieldAlert,
  Tag,
} from 'lucide-react'

const SPICE_OPTION_CHOICES = ['mild', 'medium', 'spicy', 'extra hot']
const COMMON_ALLERGEN_TAGS = ['Nuts', 'Dairy', 'Gluten', 'Soy', 'Egg', 'Shellfish', 'Sesame']
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { useSocket } from '../../context/SocketContext'
import { useToast } from '../../components/ui/Toast'
import Button from '../../components/ui/Button'
import IconButton from '../../components/ui/IconButton'
import Input from '../../components/ui/Input'
import Select from '../../components/ui/Select'
import Textarea from '../../components/ui/Textarea'
import Switch from '../../components/ui/Switch'
import Drawer from '../../components/ui/Drawer'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import { FoodMark } from '../../components/ui/StatusPill'
import Skeleton, { DishCardSkeleton } from '../../components/ui/Skeleton'
import EmptyState from '../../components/ui/EmptyState'
import GuestMenuPreviewDrawer from '../../components/admin/GuestMenuPreviewDrawer'
import { resolveImageUrl as resolveAssetUrl } from '../../utils/imageUrl'

// Helper to resolve image URL via Vite proxy / backend host
const resolveImageUrl = (imgObj, fallbackUrl) => {
  const url = imgObj?.thumbUrl || imgObj?.url || fallbackUrl
  if (!url) return null
  return resolveAssetUrl(url)
}

function InlineQuickCategory({ hasCategories, onCreated, toastError }) {
  const [open, setOpen] = useState(!hasCategories)
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!hasCategories) {
      setOpen(true)
    }
  }, [hasCategories])

  const handleQuickCreate = async () => {
    const trimmed = name.trim()
    if (!trimmed || saving) return
    setSaving(true)
    try {
      const res = await api.post('/api/categories', { name: trimmed, isActive: true })
      const created = res.data?.category || res.data?.data
      if (created?._id) {
        onCreated(created)
        setName('')
        setOpen(false)
      }
    } catch (err) {
      toastError?.(err.message || 'Failed to create category')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-slate-500">
          {!hasCategories
            ? 'No categories found — create your first category below:'
            : 'Need another section for this dish?'}
        </span>
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="text-xs font-bold text-orange-600 hover:text-orange-700 inline-flex items-center gap-1 cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{open ? 'Hide' : 'New Category'}</span>
        </button>
      </div>

      {open && (
        <div className="p-2.5 rounded-xl bg-orange-50/70 border border-orange-200/80 flex items-center gap-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleQuickCreate()
              }
            }}
            placeholder="e.g. Beverages, Starters, Pizza"
            disabled={saving}
            className="flex-1 min-w-0 h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-500"
          />
          <button
            type="button"
            onClick={handleQuickCreate}
            disabled={saving || !name.trim()}
            className="h-9 px-3.5 rounded-lg bg-orange-500 hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold transition cursor-pointer shrink-0"
          >
            {saving ? 'Adding...' : 'Add'}
          </button>
        </div>
      )}
    </div>
  )
}

export default function AdminMenuPage() {
  const { user } = useAuth()
  const { subscribe } = useSocket()
  const { success: toastSuccess, error: toastError, info: toastInfo } = useToast()

  // Data state
  const [categories, setCategories] = useState(
    () => api.getCached('/api/categories')?.data?.data || []
  )
  const [items, setItems] = useState(
    () => api.getCached('/api/menu-items')?.data?.data || []
  )
  const [restaurant, setRestaurant] = useState(
    () => api.getCached('/api/restaurant/me')?.data?.restaurant || null
  )
  const [tables, setTables] = useState(
    () => api.getCached('/api/tables')?.data?.tables || []
  )
  const [previewOpen, setPreviewOpen] = useState(false)
  const [loading, setLoading] = useState(
    () =>
      !api.getCached('/api/restaurant/me') ||
      !api.getCached('/api/categories') ||
      !api.getCached('/api/menu-items')
  )
  const [error, setError] = useState(null)

  // Selection & filter (default null = All Items)
  const [selectedCategoryId, setSelectedCategoryId] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')

  // Category Modal State
  const [categoryModalOpen, setCategoryModalOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState(null)
  const [categoryFormData, setCategoryFormData] = useState({ name: '', nameHi: '', isActive: true })
  const [categorySubmitting, setCategorySubmitting] = useState(false)
  const [categoryError, setCategoryError] = useState(null)

  // Dish Drawer State
  const [itemDrawerOpen, setItemDrawerOpen] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [itemFormData, setItemFormData] = useState({
    name: '',
    nameHi: '',
    description: '',
    categoryId: '',
    price: '',
    isVeg: true,
    isAvailable: true,
    hasSpiceLevel: false,
    spiceLevels: ['mild', 'medium', 'spicy'],
    sizes: [],
    allergens: [],
    allowAllergyNote: false,
    extras: [],
    deals: [],
  })
  const [customAllergenInput, setCustomAllergenInput] = useState('')
  const [isDirty, setIsDirty] = useState(false)
  const [itemSubmitting, setItemSubmitting] = useState(false)
  const [itemError, setItemError] = useState(null)

  // Photo upload state in Drawer
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)
  const [photoUploading, setPhotoUploading] = useState(false)
  const [photoError, setPhotoError] = useState(null)
  const fileInputRef = useRef(null)

  // Confirm dialogs
  const [confirmDialog, setConfirmDialog] = useState(null)
  const [unsavedConfirmOpen, setUnsavedConfirmOpen] = useState(false)

  // Fetch all menu data
  const fetchData = useCallback(async ({ silent = false } = {}) => {
    const hasCached = Boolean(
      api.getCached('/api/restaurant/me') &&
        api.getCached('/api/categories') &&
        api.getCached('/api/menu-items')
    )
    try {
      if (!silent && !hasCached) {
        setLoading(true)
      }
      setError(null)
      const [restRes, catRes, itemsRes, tablesRes] = await Promise.all([
        api.get('/api/restaurant/me'),
        api.get('/api/categories'),
        api.get('/api/menu-items'),
        api.get('/api/tables').catch(() => ({ data: { tables: [] } })),
      ])

      setRestaurant(restRes.data?.restaurant || null)
      const fetchedCats = catRes.data?.data || []
      setCategories(fetchedCats)
      setItems(itemsRes.data?.data || [])
      if (tablesRes?.data?.tables) setTables(tablesRes.data.tables)

      setLoading(false)
    } catch (err) {
      console.error('Failed to load menu data:', err)
      if (!hasCached && !silent) {
        setError(err.message || 'Unable to load menu data. Please refresh.')
      }
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const hasCached = Boolean(
      api.getCached('/api/restaurant/me') &&
        api.getCached('/api/categories') &&
        api.getCached('/api/menu-items')
    )
    fetchData({ silent: hasCached })
  }, [fetchData])

  // Live socket updates for item availability
  useEffect(() => {
    const unsub = subscribe('menu:availability', (payload) => {
      setItems((prev) =>
        prev.map((it) => (it._id === payload.itemId ? { ...it, isAvailable: payload.isAvailable } : it))
      )
    })
    return () => unsub?.()
  }, [subscribe])

  // Category counts & name lookup
  const categoryNameMap = useMemo(() => {
    const map = {}
    for (const c of categories) {
      map[c._id] = c.name
    }
    return map
  }, [categories])

  const itemCountByCat = useMemo(() => {
    const map = {}
    for (const it of items) {
      const catId = it.categoryId?._id || it.categoryId
      if (catId) {
        map[catId] = (map[catId] || 0) + 1
      }
    }
    return map
  }, [items])

  // Count dishes without photo
  const dishesWithoutPhotoCount = useMemo(() => {
    return items.filter((it) => !it.image?.url && !it.imageUrl).length
  }, [items])

  // Filter items by category and search
  const filteredItems = useMemo(() => {
    let result = items
    if (selectedCategoryId) {
      result = result.filter((it) => {
        const catId = it.categoryId?._id || it.categoryId
        return String(catId) === String(selectedCategoryId)
      })
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim()
      result = result.filter(
        (it) =>
          it.name?.toLowerCase().includes(q) ||
          it.nameHi?.toLowerCase().includes(q) ||
          it.description?.toLowerCase().includes(q)
      )
    }

    return result
  }, [items, selectedCategoryId, searchQuery])

  // ── Category Handlers ──
  const openAddCategory = () => {
    setEditingCategory(null)
    setCategoryFormData({ name: '', nameHi: '', isActive: true })
    setCategoryError(null)
    setCategoryModalOpen(true)
  }

  const openEditCategory = (cat, e) => {
    e.stopPropagation()
    setEditingCategory(cat)
    setCategoryFormData({
      name: cat.name || '',
      nameHi: cat.nameHi || '',
      isActive: cat.isActive !== false,
    })
    setCategoryError(null)
    setCategoryModalOpen(true)
  }

  const handleSaveCategory = async (e) => {
    e.preventDefault()
    if (!categoryFormData.name.trim()) {
      setCategoryError('Category name is required')
      return
    }

    setCategorySubmitting(true)
    setCategoryError(null)

    try {
      if (editingCategory) {
        const res = await api.patch(`/api/categories/${editingCategory._id}`, categoryFormData)
        setCategories((prev) =>
          prev.map((c) => (c._id === editingCategory._id ? res.data?.category || c : c))
        )
        toastSuccess(`Category "${categoryFormData.name}" updated`)
      } else {
        const res = await api.post('/api/categories', categoryFormData)
        const newCat = res.data?.category
        setCategories((prev) => [...prev, newCat])
        if (!selectedCategoryId) setSelectedCategoryId(newCat._id)
        toastSuccess(`Category "${categoryFormData.name}" created`)
      }
      setCategoryModalOpen(false)
    } catch (err) {
      setCategoryError(err.message || 'Failed to save category')
    } finally {
      setCategorySubmitting(false)
    }
  }

  const handleDeleteCategory = (cat, e) => {
    e.stopPropagation()
    const count = itemCountByCat[cat._id] || 0
    if (count > 0) {
      toastError(`Cannot delete category with ${count} dishes. Move or delete dishes first.`)
      return
    }

    setConfirmDialog({
      title: 'Delete Category',
      message: `Are you sure you want to delete category "${cat.name}"? This cannot be undone.`,
      onConfirm: async () => {
        try {
          await api.delete(`/api/categories/${cat._id}`)
          setCategories((prev) => prev.filter((c) => c._id !== cat._id))
          if (selectedCategoryId === cat._id) {
            const remaining = categories.filter((c) => c._id !== cat._id)
            setSelectedCategoryId(remaining.length > 0 ? remaining[0]._id : null)
          }
          toastSuccess(`Category "${cat.name}" deleted`)
          setConfirmDialog(null)
        } catch (err) {
          toastError(err.message || 'Failed to delete category')
          setConfirmDialog(null)
        }
      },
    })
  }

  // ── Dish Item Handlers ──
  const openAddItem = () => {
    setEditingItem(null)
    setItemFormData({
      name: '',
      nameHi: '',
      description: '',
      categoryId: selectedCategoryId || (categories[0]?._id || ''),
      price: '',
      isVeg: true,
      isAvailable: true,
      hasSpiceLevel: false,
      spiceLevels: ['mild', 'medium', 'spicy'],
      sizes: [],
      allergens: [],
      allowAllergyNote: false,
      extras: [],
      deals: [],
    })
    setCustomAllergenInput('')
    setPhotoFile(null)
    setPhotoPreview(null)
    setPhotoError(null)
    setItemError(null)
    setIsDirty(false)
    setItemDrawerOpen(true)
  }

  const openEditItem = (item) => {
    setEditingItem(item)
    const catId = item.categoryId?._id || item.categoryId
    setItemFormData({
      name: item.name || '',
      nameHi: item.nameHi || '',
      description: item.description || '',
      categoryId: catId || '',
      price: item.price !== undefined ? String(item.price) : '',
      isVeg: item.isVeg !== false,
      isAvailable: item.isAvailable !== false,
      hasSpiceLevel: Boolean(item.hasSpiceLevel),
      spiceLevels: item.spiceLevels?.length ? item.spiceLevels : ['mild', 'medium', 'spicy'],
      sizes: (item.sizes || []).map((s) => ({ name: s.name, price: String(s.price ?? 0) })),
      allergens: Array.isArray(item.allergens) ? item.allergens : [],
      allowAllergyNote: Boolean(item.allowAllergyNote),
      extras: (item.extras || []).map((ex) => ({ name: ex.name, price: String(ex.price) })),
      deals: (item.deals || []).map((dl) => ({
        title: dl.title,
        description: dl.description || '',
        price: String(dl.price ?? 0),
        pairedItemId: dl.pairedItemId || '',
        pairedItemName: dl.pairedItemName || '',
        pairedItemImage: dl.pairedItemImage || '',
      })),
    })
    setCustomAllergenInput('')
    setPhotoFile(null)
    setPhotoPreview(resolveImageUrl(item.image, item.imageUrl))
    setPhotoError(null)
    setItemError(null)
    setIsDirty(false)
    setItemDrawerOpen(true)
  }

  const handleCloseDrawer = () => {
    if (isDirty) {
      setUnsavedConfirmOpen(true)
    } else {
      setItemDrawerOpen(false)
    }
  }

  // File selection & Dropzone validation
  const handleFileSelect = (file) => {
    if (!file) return
    setPhotoError(null)

    // Size check (max 5 MB)
    if (file.size > 5 * 1024 * 1024) {
      setPhotoError('Image must be under 5 MB')
      return
    }

    // Type check (JPEG, PNG, WebP)
    const validTypes = ['image/jpeg', 'image/png', 'image/webp']
    if (!validTypes.includes(file.type)) {
      setPhotoError('Only JPEG, PNG, and WebP images are allowed')
      return
    }

    setPhotoFile(file)
    setPhotoPreview(URL.createObjectURL(file))
    setIsDirty(true)
  }

  const handleRemovePhoto = async () => {
    if (editingItem && editingItem.image?.url) {
      try {
        setPhotoUploading(true)
        await api.delete(`/api/menu-items/${editingItem._id}/image`)
        setEditingItem((prev) => ({ ...prev, image: null, imageUrl: '' }))
        setItems((prev) =>
          prev.map((it) => (it._id === editingItem._id ? { ...it, image: null, imageUrl: '' } : it))
        )
        setPhotoFile(null)
        setPhotoPreview(null)
        toastSuccess('Dish photo removed')
      } catch (err) {
        setPhotoError(err.message || 'Failed to remove image')
      } finally {
        setPhotoUploading(false)
      }
    } else {
      setPhotoFile(null)
      setPhotoPreview(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleSaveItem = async (e) => {
    e?.preventDefault?.()

    // Form Validation
    if (!itemFormData.name.trim()) {
      const msg = 'Dish name is required'
      setItemError(msg)
      toastError(msg)
      return
    }
    const parsedPrice = parseFloat(itemFormData.price)
    if (isNaN(parsedPrice) || parsedPrice < 0) {
      const msg = 'Please enter a valid price'
      setItemError(msg)
      toastError(msg)
      return
    }
    if (!itemFormData.categoryId) {
      const msg = 'Please select a category'
      setItemError(msg)
      toastError(msg)
      return
    }

    setItemSubmitting(true)
    setItemError(null)

    try {
      const payload = {
        name: itemFormData.name.trim(),
        nameHi: itemFormData.nameHi.trim(),
        description: itemFormData.description.trim(),
        categoryId: itemFormData.categoryId,
        price: parsedPrice,
        isVeg: itemFormData.isVeg,
        isAvailable: itemFormData.isAvailable,
        hasSpiceLevel: itemFormData.hasSpiceLevel,
        spiceLevels: itemFormData.hasSpiceLevel ? itemFormData.spiceLevels : [],
        sizes: itemFormData.sizes
          .filter((s) => s.name?.trim())
          .map((s) => ({ name: s.name.trim(), price: Math.max(0, parseFloat(s.price) || 0) })),
        allergens: itemFormData.allergens,
        allowAllergyNote: itemFormData.allowAllergyNote,
        extras: itemFormData.extras
          .filter((ex) => ex.name?.trim() && !isNaN(parseFloat(ex.price)))
          .map((ex) => ({ name: ex.name.trim(), price: Math.max(0, parseFloat(ex.price)) })),
        deals: itemFormData.deals
          .filter((dl) => dl.title?.trim() || dl.pairedItemName?.trim())
          .map((dl) => ({
            title: (dl.title || `Combo with ${dl.pairedItemName || ''}`).trim(),
            description: (dl.description || '').trim(),
            price: Math.max(0, parseFloat(dl.price) || 0),
            pairedItemId: dl.pairedItemId || null,
            pairedItemName: (dl.pairedItemName || '').trim(),
            pairedItemImage: (dl.pairedItemImage || '').trim(),
          })),
      }

      let savedItem
      if (editingItem) {
        const res = await api.patch(`/api/menu-items/${editingItem._id}`, payload)
        savedItem = res.data?.menuItem || res.data?.data
        setItems((prev) => prev.map((it) => (it._id === editingItem._id ? { ...it, ...savedItem } : it)))
        toastSuccess(`Dish "${payload.name}" updated`)
      } else {
        const res = await api.post('/api/menu-items', payload)
        savedItem = res.data?.menuItem || res.data?.data
        setItems((prev) => [...prev, savedItem])
        toastSuccess(`Dish "${payload.name}" created`)
      }

      // If a new photo file was picked, upload it now
      if (photoFile && savedItem?._id) {
        try {
          setPhotoUploading(true)
          const formData = new FormData()
          formData.append('image', photoFile)
          const uploadRes = await api.post(`/api/menu-items/${savedItem._id}/image`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
          })
          const updatedImage = uploadRes.data?.image
          setItems((prev) =>
            prev.map((it) => (it._id === savedItem._id ? { ...it, image: updatedImage } : it))
          )
          api.clearCache(['/api/menu-items'])
          toastSuccess('Photo uploaded successfully')
        } catch (uploadErr) {
          toastError(uploadErr.message || 'Dish saved, but photo upload failed.')
        } finally {
          setPhotoUploading(false)
        }
      }

      setIsDirty(false)
      setItemDrawerOpen(false)
    } catch (err) {
      setItemError(err.message || 'Failed to save dish')
    } finally {
      setItemSubmitting(false)
    }
  }

  const handleToggleAvailability = async (item) => {
    const nextState = !item.isAvailable
    setItems((prev) =>
      prev.map((it) => (it._id === item._id ? { ...it, isAvailable: nextState } : it))
    )

    try {
      await api.patch(`/api/menu-items/${item._id}/availability`, { isAvailable: nextState })
      toastSuccess(`${item.name} is now ${nextState ? 'Available' : 'Unavailable'}`)
    } catch (err) {
      setItems((prev) =>
        prev.map((it) => (it._id === item._id ? { ...it, isAvailable: !nextState } : it))
      )
      toastError(err.message || 'Failed to toggle availability')
    }
  }

  const handleMoveItem = async (index, direction) => {
    const targetIndex = index + direction
    if (targetIndex < 0 || targetIndex >= filteredItems.length) return

    const newFiltered = [...filteredItems]
    const temp = newFiltered[index]
    newFiltered[index] = newFiltered[targetIndex]
    newFiltered[targetIndex] = temp

    const reorderedIds = new Set(newFiltered.map((it) => it._id))
    const unchanged = items.filter((it) => !reorderedIds.has(it._id))
    setItems([...unchanged, ...newFiltered])

    try {
      const payload = newFiltered.map((it, idx) => ({ id: it._id, sortOrder: idx }))
      await api.patch('/api/menu-items/reorder', { items: payload })
    } catch (err) {
      toastError('Could not save item order')
      fetchData()
    }
  }

  const handleDeleteItem = (item) => {
    setConfirmDialog({
      title: 'Delete Dish',
      message: `Are you sure you want to delete "${item.name}"? This cannot be undone.`,
      onConfirm: async () => {
        try {
          await api.delete(`/api/menu-items/${item._id}`)
          setItems((prev) => prev.filter((it) => it._id !== item._id))
          toastSuccess(`Dish "${item.name}" deleted`)
          setConfirmDialog(null)
        } catch (err) {
          toastError(err.message || 'Failed to delete dish')
          setConfirmDialog(null)
        }
      },
    })
  }

  return (
    <div className="space-y-5 pb-12">
      {/* ── Exact Digital Menu Header: Title + Balanced 1-Row Actions on Mobile ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <h2 className="text-xl sm:text-[22px] font-bold text-slate-900 tracking-tight">
          Digital Menu
        </h2>

        <div className="grid grid-cols-3 sm:flex sm:items-center gap-2 sm:gap-2.5 w-full sm:w-auto shrink-0">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="min-h-[40px] sm:h-9 px-2 sm:px-3.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-2xs transition cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span className="sm:hidden">Preview</span>
            <span className="hidden sm:inline">Preview Menu</span>
          </button>

          <button
            type="button"
            onClick={openAddCategory}
            className="min-h-[40px] sm:h-9 px-2 sm:px-3.5 rounded-xl bg-white hover:bg-orange-50 border border-orange-200 text-orange-600 text-xs font-bold inline-flex items-center justify-center gap-1 shadow-2xs transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">Category</span>
            <span className="hidden sm:inline">Add Category</span>
          </button>

          <button
            type="button"
            onClick={openAddItem}
            className="min-h-[40px] sm:h-9 px-2 sm:px-4 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold inline-flex items-center justify-center gap-1 shadow-xs transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>Add Item</span>
          </button>
        </div>
      </div>

      {/* ── Underline Category Tabs Row ── */}
      <div className="border-b border-slate-200 flex items-center justify-between gap-3">
        <div className="flex items-center gap-6 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button
            type="button"
            onClick={() => setSelectedCategoryId(null)}
            className={`pb-3 text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 border-b-2 transition cursor-pointer shrink-0 ${
              selectedCategoryId === null
                ? 'border-orange-500 text-orange-600 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <span>All Items</span>
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums ${
                selectedCategoryId === null
                  ? 'bg-orange-50 text-orange-600'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {items.length}
            </span>
          </button>

          {categories.map((cat) => {
            const isSelected = selectedCategoryId === cat._id
            return (
              <div
                key={cat._id}
                onClick={() => setSelectedCategoryId(cat._id)}
                className={`group pb-3 text-xs font-medium whitespace-nowrap flex items-center gap-1.5 border-b-2 transition cursor-pointer shrink-0 select-none ${
                  isSelected
                    ? 'border-orange-500 text-orange-600 font-bold'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                <span>{cat.name}</span>
                <button
                  type="button"
                  onClick={(e) => openEditCategory(cat, e)}
                  className="p-1 sm:p-0.5 rounded opacity-75 sm:opacity-0 sm:group-hover:opacity-100 text-slate-400 hover:text-slate-700 transition cursor-pointer"
                  title="Edit category"
                  aria-label={`Edit ${cat.name}`}
                >
                  <Pencil className="w-3 h-3" />
                </button>
              </div>
            )
          })}
        </div>

        <button
          type="button"
          onClick={openAddCategory}
          className="hidden sm:inline-flex pb-3 text-xs font-bold text-orange-600 hover:text-orange-700 items-center gap-1 shrink-0 cursor-pointer transition"
          title="Add Category"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Category</span>
        </button>
      </div>

      {/* ── 4-Column Exact Digital Menu Card Grid ── */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <DishCardSkeleton key={i} />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 shadow-card">
          {categories.length === 0 ? (
            <EmptyState
              icon={Layers}
              title="First, create a menu category"
              description="Categories organize your menu (e.g. Beverages, Starters, Main Course). Add a category first, then add dishes inside it."
              actionLabel="Add Category"
              onAction={openAddCategory}
            />
          ) : (
            <EmptyState
              icon={Layers}
              title="No items in this category"
              description="Create delicious menu items with photos, descriptions and customizable options."
              actionLabel="Add Item"
              onAction={openAddItem}
            />
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {filteredItems.map((dish) => {
            const resolvedImg = resolveImageUrl(dish.image, dish.imageUrl)
            const catId = dish.categoryId?._id || dish.categoryId
            const catLabel = dish.categoryId?.name || categoryNameMap[catId] || 'Menu'

            return (
              <article
                key={dish._id}
                className={`bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs hover:shadow-md transition-all flex flex-col ${
                  dish.isAvailable ? '' : 'opacity-75'
                }`}
              >
                {/* Top Full-Bleed Food Photo + Circular Edit Pencil Button */}
                <div className="relative h-36 sm:h-40 bg-slate-100 overflow-hidden group">
                  {resolvedImg ? (
                    <img
                      src={resolvedImg}
                      alt={dish.name}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none'
                      }}
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 bg-slate-50 gap-1">
                      <ImageIcon className="w-6 h-6 opacity-40" />
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        No photo
                      </span>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => openEditItem(dish)}
                    className="absolute top-2.5 right-2.5 w-9 h-9 sm:w-7 sm:h-7 rounded-full bg-white/95 hover:bg-white text-slate-700 shadow-sm border border-slate-200/60 flex items-center justify-center transition cursor-pointer"
                    title={`Edit ${dish.name}`}
                    aria-label={`Edit ${dish.name}`}
                  >
                    <Pencil className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                  </button>
                </div>

                {/* Card Details */}
                <div className="px-3.5 pt-3 pb-2.5 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <FoodMark isVeg={dish.isVeg} size="sm" />
                      <span className="text-[11px] font-medium text-slate-500 truncate">
                        {catLabel}
                      </span>
                    </div>
                    <span className="text-sm font-bold text-slate-900 tabular-nums shrink-0">
                      ₹{dish.price}
                    </span>
                  </div>

                  <h4 className="text-[13px] font-bold text-slate-900 truncate pt-0.5">
                    {dish.name}
                  </h4>
                </div>

                {/* Available Toggle Footer */}
                <div className="px-3.5 py-2.5 border-t border-slate-100 flex items-center justify-between gap-2 mt-auto">
                  <span
                    className={`text-xs font-medium ${
                      dish.isAvailable ? 'text-slate-500' : 'text-rose-600'
                    }`}
                  >
                    {dish.isAvailable ? 'Available' : 'Unavailable'}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleToggleAvailability(dish)}
                    aria-pressed={dish.isAvailable}
                    aria-label={`Toggle availability for ${dish.name}`}
                    className={`w-9 h-5 rounded-full p-0.5 flex items-center transition-colors cursor-pointer shrink-0 ${
                      dish.isAvailable
                        ? 'bg-emerald-500 justify-end'
                        : 'bg-slate-300 justify-start'
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* ── Dish Drawer (Add / Edit) with Sections ── */}
      <Drawer
        isOpen={itemDrawerOpen}
        onClose={handleCloseDrawer}
        title={editingItem ? `Edit "${editingItem.name}"` : 'Create New Dish'}
        subtitle="Manage dish details, high-res photo, pricing and options"
        width="lg"
        headerAction={
          <Button
            variant="primary"
            size="sm"
            loading={itemSubmitting || photoUploading}
            onClick={handleSaveItem}
            className="sm:hidden min-h-[36px] px-3 font-bold"
          >
            {editingItem ? 'Save' : 'Save Dish'}
          </Button>
        }
        footer={
          <div className="flex items-center justify-between gap-2 flex-wrap w-full">
            <div>
              {editingItem && (
                <Button
                  variant="danger"
                  size="sm"
                  icon={Trash2}
                  onClick={() => {
                    const target = editingItem
                    setItemDrawerOpen(false)
                    setIsDirty(false)
                    handleDeleteItem(target)
                  }}
                >
                  Delete
                </Button>
              )}
            </div>
            <div className="flex items-center gap-2 ml-auto">
              <Button variant="secondary" size="sm" onClick={handleCloseDrawer} disabled={itemSubmitting}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="md"
                loading={itemSubmitting || photoUploading}
                onClick={handleSaveItem}
                className="min-h-[42px] px-5 font-bold"
              >
                {editingItem ? 'Save Changes' : 'Create Dish'}
              </Button>
            </div>
          </div>
        }
      >
        <form onSubmit={handleSaveItem} className="space-y-6">
          {itemError && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{itemError}</span>
            </div>
          )}

          {/* Section 1: Basic Information */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              1. Basic Information
            </h3>
            <Input
              label="Dish Name (English)"
              required
              value={itemFormData.name}
              onChange={(e) => {
                setItemFormData({ ...itemFormData, name: e.target.value })
                setIsDirty(true)
              }}
              placeholder="e.g. Paneer Butter Masala"
            />
            <Input
              label="Dish Name (Hindi / Regional)"
              value={itemFormData.nameHi}
              onChange={(e) => {
                setItemFormData({ ...itemFormData, nameHi: e.target.value })
                setIsDirty(true)
              }}
              placeholder="e.g. पनीर बटर मसाला"
            />
            <div className="space-y-2">
              <Select
                label="Category"
                required
                value={itemFormData.categoryId}
                onChange={(e) => {
                  setItemFormData({ ...itemFormData, categoryId: e.target.value })
                  setItemError('')
                  setIsDirty(true)
                }}
                options={
                  categories.length > 0
                    ? [
                        { label: '-- Select Category --', value: '' },
                        ...categories.map((c) => ({ label: c.name, value: c._id })),
                      ]
                    : [{ label: 'No categories yet — create one below', value: '' }]
                }
              />

              <InlineQuickCategory
                hasCategories={categories.length > 0}
                toastError={toastError}
                onCreated={(newCat) => {
                  setCategories((prev) => [...prev, newCat])
                  setItemFormData((prev) => ({ ...prev, categoryId: newCat._id }))
                  setItemError('')
                  setIsDirty(true)
                  toastSuccess(`Category "${newCat.name}" created and selected!`)
                }}
              />
            </div>
            <Textarea
              label="Description"
              rows={3}
              value={itemFormData.description}
              onChange={(e) => {
                setItemFormData({ ...itemFormData, description: e.target.value })
                setIsDirty(true)
              }}
              placeholder="e.g. Fresh cottage cheese cubes simmered in a rich tomato and butter gravy."
            />
          </div>

          {/* Section 2: Pricing and Type */}
          <div className="space-y-4 pt-4 border-t border-slate-100">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              2. Pricing & Diet
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Price (₹)"
                type="number"
                step="0.01"
                min="0"
                required
                value={itemFormData.price}
                onChange={(e) => {
                  setItemFormData({ ...itemFormData, price: e.target.value })
                  setIsDirty(true)
                }}
                placeholder="240"
              />
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase tracking-wider">
                  Dietary Classification
                </label>
                <div className="flex items-center gap-3 pt-2">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                    <input
                      type="radio"
                      name="isVeg"
                      checked={itemFormData.isVeg}
                      onChange={() => {
                        setItemFormData({ ...itemFormData, isVeg: true })
                        setIsDirty(true)
                      }}
                      className="text-orange-600 focus:ring-orange-500"
                    />
                    <FoodMark isVeg={true} size="sm" />
                    <span>Veg</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                    <input
                      type="radio"
                      name="isVeg"
                      checked={!itemFormData.isVeg}
                      onChange={() => {
                        setItemFormData({ ...itemFormData, isVeg: false })
                        setIsDirty(true)
                      }}
                      className="text-orange-600 focus:ring-orange-500"
                    />
                    <FoodMark isVeg={false} size="sm" />
                    <span>Non-Veg</span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Dish Photo Dropzone */}
          <div className="space-y-4 pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                3. Dish Photo
              </h3>
              <span className="text-[11px] text-slate-400">JPEG, PNG or WebP • Max 5 MB</span>
            </div>

            {photoError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{photoError}</span>
              </div>
            )}

            {/* Photo Preview or Dropzone */}
            {photoPreview ? (
              <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 flex flex-col items-center p-4">
                <img
                  src={photoPreview}
                  alt="Dish preview"
                  className="w-full max-h-56 object-cover rounded-xl shadow-xs"
                />
                <div className="flex items-center gap-3 mt-4">
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={Upload}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Replace Photo
                  </Button>
                  <Button
                    variant="dangerGhost"
                    size="sm"
                    icon={Trash2}
                    onClick={handleRemovePhoto}
                    disabled={photoUploading}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            ) : (
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault()
                  if (e.dataTransfer.files?.[0]) {
                    handleFileSelect(e.dataTransfer.files[0])
                  }
                }}
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-200 hover:border-orange-400 rounded-2xl p-6 text-center cursor-pointer transition bg-slate-50/50 hover:bg-orange-50/20"
              >
                <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center mx-auto mb-3">
                  <Camera className="w-6 h-6" />
                </div>
                <p className="text-xs font-bold text-slate-800">
                  Click or drag photo here to upload
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Photos are cropped to 800x600 WebP with high-speed thumbnails
                </p>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.[0]) {
                  handleFileSelect(e.target.files[0])
                }
              }}
            />
          </div>

          {/* Section 4: Options, Sizes, Allergies, Add-ons & Deals */}
          <div className="space-y-5 pt-4 border-t border-slate-100">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              4. Spice, Size, Allergies, Add-ons &amp; Deals
            </h3>

            {/* 4a. Spice levels toggle + selectable options */}
            <div className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/60 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5 text-orange-500" />
                    <span>Spice Level Choices</span>
                  </span>
                  <span className="text-[11px] text-slate-400 block">
                    Customers can pick spice level when ordering
                  </span>
                </div>
                <Switch
                  checked={itemFormData.hasSpiceLevel}
                  onChange={(checked) => {
                    setItemFormData({ ...itemFormData, hasSpiceLevel: checked })
                    setIsDirty(true)
                  }}
                />
              </div>

              {itemFormData.hasSpiceLevel && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {SPICE_OPTION_CHOICES.map((lvl) => {
                    const active = itemFormData.spiceLevels.includes(lvl)
                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => {
                          const next = active
                            ? itemFormData.spiceLevels.filter((s) => s !== lvl)
                            : [...itemFormData.spiceLevels, lvl]
                          if (next.length === 0) return
                          setItemFormData({ ...itemFormData, spiceLevels: next })
                          setIsDirty(true)
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize border transition cursor-pointer ${
                          active
                            ? 'bg-orange-500 border-orange-500 text-white'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {lvl}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {/* 4b. Portion Sizes with Quick Presets */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-slate-800 block">Portion Sizes</span>
                  <span className="text-[11px] text-slate-400">
                    Pizza (Small / Medium / Large) or Sabzi (Half / Full Plate)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setItemFormData({
                      ...itemFormData,
                      sizes: [...itemFormData.sizes, { name: '', price: '0' }],
                    })
                    setIsDirty(true)
                  }}
                  className="text-xs font-bold text-orange-600 hover:text-orange-700 flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Custom Size
                </button>
              </div>

              {/* 1-Click Presets */}
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setItemFormData({
                      ...itemFormData,
                      sizes: [
                        { name: 'Small', price: '0' },
                        { name: 'Medium', price: '60' },
                        { name: 'Large', price: '120' },
                      ],
                    })
                    setIsDirty(true)
                  }}
                  className="px-2.5 py-1 rounded-lg bg-orange-50 hover:bg-orange-100 border border-orange-200 text-orange-700 text-[11px] font-semibold cursor-pointer"
                >
                  + Small / Medium / Large
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setItemFormData({
                      ...itemFormData,
                      sizes: [
                        { name: 'Half Plate', price: '0' },
                        { name: 'Full Plate', price: '90' },
                      ],
                    })
                    setIsDirty(true)
                  }}
                  className="px-2.5 py-1 rounded-lg bg-orange-50 hover:bg-orange-100 border border-orange-200 text-orange-700 text-[11px] font-semibold cursor-pointer"
                >
                  + Half Plate / Full Plate
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setItemFormData({
                      ...itemFormData,
                      sizes: [
                        { name: 'Regular', price: '0' },
                        { name: 'Large', price: '50' },
                      ],
                    })
                    setIsDirty(true)
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 text-[11px] font-semibold cursor-pointer"
                >
                  + Regular / Large
                </button>
              </div>

              {itemFormData.sizes.map((sz, idx) => (
                <div key={idx} className="flex items-end gap-2">
                  <div className="flex-1">
                    {idx === 0 && (
                      <span className="block text-[10px] font-semibold text-slate-500 mb-1">
                        Size Name
                      </span>
                    )}
                    <Input
                      placeholder="e.g. Medium / Half Plate"
                      value={sz.name}
                      onChange={(e) => {
                        const copy = [...itemFormData.sizes]
                        copy[idx].name = e.target.value
                        setItemFormData({ ...itemFormData, sizes: copy })
                        setIsDirty(true)
                      }}
                    />
                  </div>
                  <div className="w-28">
                    {idx === 0 && (
                      <span className="block text-[10px] font-semibold text-slate-500 mb-1">
                        +₹ Extra Price
                      </span>
                    )}
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0"
                      value={sz.price}
                      onChange={(e) => {
                        const copy = [...itemFormData.sizes]
                        copy[idx].price = e.target.value
                        setItemFormData({ ...itemFormData, sizes: copy })
                        setIsDirty(true)
                      }}
                    />
                  </div>
                  <IconButton
                    icon={Trash2}
                    size="sm"
                    variant="danger"
                    onClick={() => {
                      setItemFormData({
                        ...itemFormData,
                        sizes: itemFormData.sizes.filter((_, i) => i !== idx),
                      })
                      setIsDirty(true)
                    }}
                  />
                </div>
              ))}
            </div>

            {/* 4c. Allergies & Dietary Safety */}
            <div className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/60 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 text-rose-500" />
                    <span>Allergy Info &amp; Guest Allergy Selection</span>
                  </span>
                  <span className="text-[11px] text-slate-400 block">
                    Show allergen tags &amp; let guests mark any food allergy
                  </span>
                </div>
                <Switch
                  checked={itemFormData.allowAllergyNote}
                  onChange={(checked) => {
                    setItemFormData({ ...itemFormData, allowAllergyNote: checked })
                    setIsDirty(true)
                  }}
                />
              </div>

              <div>
                <span className="text-[11px] font-medium text-slate-500 block mb-1.5">
                  Contains / Allergy tags on this dish:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {Array.from(new Set([...COMMON_ALLERGEN_TAGS, ...itemFormData.allergens])).map(
                    (tag) => {
                      const active = itemFormData.allergens.includes(tag)
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => {
                            const next = active
                              ? itemFormData.allergens.filter((a) => a !== tag)
                              : [...itemFormData.allergens, tag]
                            setItemFormData({
                              ...itemFormData,
                              allergens: next,
                              allowAllergyNote: next.length > 0 ? true : itemFormData.allowAllergyNote,
                            })
                            setIsDirty(true)
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                            active
                              ? 'bg-rose-500 border-rose-500 text-white'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {tag}
                        </button>
                      )
                    }
                  )}
                </div>

                <div className="flex items-center gap-2 mt-2">
                  <input
                    type="text"
                    value={customAllergenInput}
                    onChange={(e) => setCustomAllergenInput(e.target.value)}
                    placeholder="Add custom allergen (e.g. Mustard)"
                    className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:border-orange-500"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = customAllergenInput.trim()
                      if (!val) return
                      if (!itemFormData.allergens.includes(val)) {
                        setItemFormData({
                          ...itemFormData,
                          allergens: [...itemFormData.allergens, val],
                          allowAllergyNote: true,
                        })
                        setIsDirty(true)
                      }
                      setCustomAllergenInput('')
                    }}
                    className="h-8 px-3 rounded-lg bg-slate-900 text-white text-[11px] font-semibold cursor-pointer"
                  >
                    Add Tag
                  </button>
                </div>
              </div>
            </div>

            {/* 4d. Add-ons & Extras */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800">Add-ons &amp; Extras</span>
                <button
                  type="button"
                  onClick={() => {
                    setItemFormData({
                      ...itemFormData,
                      extras: [...itemFormData.extras, { name: '', price: '' }],
                    })
                    setIsDirty(true)
                  }}
                  className="text-xs font-bold text-orange-600 hover:text-orange-700 flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Add-on
                </button>
              </div>

              {itemFormData.extras.map((ex, idx) => (
                <div key={idx} className="flex items-end gap-2">
                  <div className="flex-1">
                    {idx === 0 && (
                      <span className="block text-[10px] font-semibold text-slate-500 mb-1">
                        Add-on Name
                      </span>
                    )}
                    <Input
                      placeholder="Extra Cheese, Espresso Shot, etc."
                      value={ex.name}
                      onChange={(e) => {
                        const copy = [...itemFormData.extras]
                        copy[idx].name = e.target.value
                        setItemFormData({ ...itemFormData, extras: copy })
                        setIsDirty(true)
                      }}
                    />
                  </div>
                  <div className="w-28">
                    {idx === 0 && (
                      <span className="block text-[10px] font-semibold text-slate-500 mb-1">
                        Price (₹)
                      </span>
                    )}
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="40"
                      value={ex.price}
                      onChange={(e) => {
                        const copy = [...itemFormData.extras]
                        copy[idx].price = e.target.value
                        setItemFormData({ ...itemFormData, extras: copy })
                        setIsDirty(true)
                      }}
                    />
                  </div>
                  <IconButton
                    icon={Trash2}
                    size="sm"
                    variant="danger"
                    onClick={() => {
                      setItemFormData({
                        ...itemFormData,
                        extras: itemFormData.extras.filter((_, i) => i !== idx),
                      })
                      setIsDirty(true)
                    }}
                  />
                </div>
              ))}
            </div>

            {/* 4e. Deals & Combo Offers (Pair existing items or custom combo) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Deals &amp; Combo Items</span>
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Pair an existing menu item (e.g. Coffee with Food) at a combo price
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setItemFormData({
                      ...itemFormData,
                      deals: [
                        ...itemFormData.deals,
                        {
                          title: '',
                          description: '',
                          price: '',
                          pairedItemId: '',
                          pairedItemName: '',
                          pairedItemImage: '',
                        },
                      ],
                    })
                    setIsDirty(true)
                  }}
                  className="text-xs font-bold text-orange-600 hover:text-orange-700 flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Deal
                </button>
              </div>

              {itemFormData.deals.map((dl, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2"
                >
                  <div>
                    <span className="block text-[10px] font-semibold text-slate-500 mb-1">
                      Select Existing Menu Item (Optional Combo Pairing)
                    </span>
                    <select
                      value={dl.pairedItemId || ''}
                      onChange={(e) => {
                        const chosenId = e.target.value
                        const chosen = items.find((it) => it._id === chosenId)
                        const copy = [...itemFormData.deals]
                        if (chosen) {
                          const suggestedPrice = Math.max(0, Math.round((Number(chosen.price) || 0) * 0.8))
                          copy[idx] = {
                            ...copy[idx],
                            pairedItemId: chosen._id,
                            pairedItemName: chosen.name,
                            pairedItemImage: chosen.image?.thumbUrl || chosen.image?.url || chosen.imageUrl || '',
                            title: copy[idx].title || `Combo with ${chosen.name}`,
                            price: copy[idx].price || String(suggestedPrice),
                            description:
                              copy[idx].description ||
                              `Add ${chosen.name} (Reg ₹${chosen.price}) at combo price`,
                          }
                        } else {
                          copy[idx] = {
                            ...copy[idx],
                            pairedItemId: '',
                            pairedItemName: '',
                            pairedItemImage: '',
                          }
                        }
                        setItemFormData({ ...itemFormData, deals: copy })
                        setIsDirty(true)
                      }}
                      className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 font-medium focus:outline-none focus:border-orange-500"
                    >
                      <option value="">-- Custom Deal or Pick Existing Dish --</option>
                      {items
                        .filter((it) => !editingItem || it._id !== editingItem._id)
                        .map((it) => (
                          <option key={it._id} value={it._id}>
                            {it.name} (₹{it.price})
                          </option>
                        ))}
                    </select>
                  </div>

                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <span className="block text-[10px] font-semibold text-slate-500 mb-1">
                        Deal Title
                      </span>
                      <Input
                        placeholder="e.g. Combo with Classic Cold Coffee"
                        value={dl.title}
                        onChange={(e) => {
                          const copy = [...itemFormData.deals]
                          copy[idx].title = e.target.value
                          setItemFormData({ ...itemFormData, deals: copy })
                          setIsDirty(true)
                        }}
                      />
                    </div>
                    <div className="w-28">
                      <span className="block text-[10px] font-semibold text-slate-500 mb-1">
                        +₹ Deal Price
                      </span>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="99"
                        value={dl.price}
                        onChange={(e) => {
                          const copy = [...itemFormData.deals]
                          copy[idx].price = e.target.value
                          setItemFormData({ ...itemFormData, deals: copy })
                          setIsDirty(true)
                        }}
                      />
                    </div>
                    <IconButton
                      icon={Trash2}
                      size="sm"
                      variant="danger"
                      onClick={() => {
                        setItemFormData({
                          ...itemFormData,
                          deals: itemFormData.deals.filter((_, i) => i !== idx),
                        })
                        setIsDirty(true)
                      }}
                    />
                  </div>
                  <Input
                    placeholder="Short deal description (optional)"
                    value={dl.description}
                    onChange={(e) => {
                      const copy = [...itemFormData.deals]
                      copy[idx].description = e.target.value
                      setItemFormData({ ...itemFormData, deals: copy })
                      setIsDirty(true)
                    }}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Mobile inline Save bar at end of form (extra safety when scrolling with keyboard open) */}
          <div className="sm:hidden pt-4 border-t border-slate-100 space-y-2.5">
            {itemError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{itemError}</span>
              </div>
            )}
            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={itemSubmitting || photoUploading}
              className="w-full min-h-[48px] font-bold"
            >
              {editingItem ? 'Save Changes' : 'Create & Save Dish'}
            </Button>
          </div>
        </form>
      </Drawer>

      {/* ── Category Modal ── */}
      <Modal
        isOpen={categoryModalOpen}
        onClose={() => setCategoryModalOpen(false)}
        title={editingCategory ? 'Edit Category' : 'Create Category'}
        size="sm"
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          {categoryError && (
            <div className="p-3 bg-rose-50 text-rose-700 text-xs rounded-xl border border-rose-200">
              {categoryError}
            </div>
          )}
          <Input
            label="Category Name (English)"
            required
            value={categoryFormData.name}
            onChange={(e) => setCategoryFormData({ ...categoryFormData, name: e.target.value })}
            placeholder="e.g. Starters & Snacks"
          />
          <Input
            label="Category Name (Hindi)"
            value={categoryFormData.nameHi}
            onChange={(e) => setCategoryFormData({ ...categoryFormData, nameHi: e.target.value })}
            placeholder="e.g. नाश्ता और ऐपेटाइज़र"
          />
          <Switch
            label="Category Active"
            description="Active categories appear on customer menu"
            checked={categoryFormData.isActive}
            onChange={(val) => setCategoryFormData({ ...categoryFormData, isActive: val })}
          />

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
            <Button
              variant="secondary"
              size="md"
              onClick={() => setCategoryModalOpen(false)}
              disabled={categorySubmitting}
            >
              Cancel
            </Button>
            <Button variant="primary" size="md" loading={categorySubmitting} type="submit">
              {editingCategory ? 'Save Category' : 'Create Category'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ── Unsaved Changes Warning Modal ── */}
      <ConfirmDialog
        isOpen={unsavedConfirmOpen}
        onClose={() => setUnsavedConfirmOpen(false)}
        onConfirm={() => {
          setUnsavedConfirmOpen(false)
          setIsDirty(false)
          setItemDrawerOpen(false)
        }}
        title="Discard Unsaved Changes?"
        message="You have unsaved changes in this dish. If you leave now, your edits will be discarded."
        confirmLabel="Discard Changes"
        variant="warning"
      />

      {/* ── Delete Confirm Dialog ── */}
      {confirmDialog && (
        <ConfirmDialog
          isOpen={Boolean(confirmDialog)}
          onClose={() => setConfirmDialog(null)}
          onConfirm={confirmDialog.onConfirm}
          title={confirmDialog.title}
          message={confirmDialog.message}
          confirmLabel="Delete"
          variant="danger"
        />
      )}

      {/* ── Guest Menu Preview Drawer ── */}
      <GuestMenuPreviewDrawer
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        restaurant={restaurant}
        categories={categories}
        items={items}
        tables={tables}
      />
    </div>
  )
}
