import React, { useState, useEffect, useCallback } from 'react'
import {
  Users,
  Plus,
  KeyRound,
  Copy,
  Check,
  Eye,
  EyeOff,
  RefreshCw,
  Sparkles,
  ShieldCheck,
  AlertCircle,
  Pencil,
  Trash2,
} from 'lucide-react'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/ui/Toast'
import Button from '../../components/ui/Button'
import IconButton from '../../components/ui/IconButton'
import Input from '../../components/ui/Input'
import Select from '../../components/ui/Select'
import Switch from '../../components/ui/Switch'
import Modal from '../../components/ui/Modal'
import Card from '../../components/ui/Card'
import Skeleton from '../../components/ui/Skeleton'
import Badge from '../../components/ui/StatusPill'
import EmptyState from '../../components/ui/EmptyState'

export default function AdminStaffPage() {
  const { user } = useAuth()
  const { success: toastSuccess, error: toastError } = useToast()

  const [staffList, setStaffList] = useState(
    () => api.getCached('/api/staff')?.data?.data || []
  )
  const [loading, setLoading] = useState(() => !api.getCached('/api/staff'))
  const [error, setError] = useState(null)

  // Modals state
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [addFormData, setAddFormData] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'staff',
    password: '',
  })
  const [showAddPassword, setShowAddPassword] = useState(false)
  const [copiedGeneratedPass, setCopiedGeneratedPass] = useState(false)
  const [addSubmitting, setAddSubmitting] = useState(false)
  const [addError, setAddError] = useState(null)

  const [resetModalOpen, setResetModalOpen] = useState(false)
  const [resetTargetUser, setResetTargetUser] = useState(null)
  const [resetPassword, setResetPassword] = useState('')
  const [showResetPassword, setShowResetPassword] = useState(false)
  const [resetSubmitting, setResetSubmitting] = useState(false)
  const [resetError, setResetError] = useState(null)

  const [editModalOpen, setEditModalOpen] = useState(false)
  const [editTarget, setEditTarget] = useState(null)
  const [editForm, setEditForm] = useState({ name: '', phone: '', role: 'staff' })
  const [editSubmitting, setEditSubmitting] = useState(false)
  const [editError, setEditError] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  const fetchStaff = useCallback(async ({ silent = false } = {}) => {
    const hasCached = Boolean(api.getCached('/api/staff'))
    try {
      if (!silent && !hasCached) setLoading(true)
      setError(null)
      const res = await api.get('/api/staff')
      setStaffList(res.data?.data || [])
      setLoading(false)
    } catch (err) {
      console.error('Failed to load staff list:', err)
      if (!hasCached && !silent) {
        setError(err.message || 'Unable to load staff')
      }
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchStaff({ silent: Boolean(api.getCached('/api/staff')) })
  }, [fetchStaff])

  // Strong password generator helper
  const generateStrongPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*'
    let pwd = ''
    for (let i = 0; i < 14; i++) {
      pwd += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    return pwd
  }

  const openEdit = (member) => {
    setEditTarget(member)
    setEditForm({
      name: member.name || '',
      phone: member.phone || '',
      role: member.role || 'staff',
    })
    setEditError(null)
    setEditModalOpen(true)
  }

  const handleSaveEdit = async (e) => {
    e.preventDefault()
    if (!editTarget) return
    setEditSubmitting(true)
    setEditError(null)
    try {
      const id = editTarget.id || editTarget._id
      await api.patch(`/api/staff/${id}`, {
        name: editForm.name.trim(),
        phone: editForm.phone.trim(),
        role: editForm.role,
      })
      api.clearCache(['/api/staff'])
      toastSuccess('Staff member updated')
      setEditModalOpen(false)
      setEditTarget(null)
      await fetchStaff({ silent: true })
    } catch (err) {
      setEditError(err.response?.data?.message || err.message || 'Failed to update staff member')
    } finally {
      setEditSubmitting(false)
    }
  }

  const handleRemoveStaff = async (member) => {
    const id = member.id || member._id
    const ok = window.confirm(`Remove "${member.name}" permanently from your staff list?`)
    if (!ok) return
    setDeletingId(id)
    try {
      await api.delete(`/api/staff/${id}`)
      api.clearCache(['/api/staff'])
      toastSuccess(`${member.name} removed`)
      await fetchStaff({ silent: true })
    } catch (err) {
      toastError(err.response?.data?.message || err.message || 'Failed to remove staff member')
    } finally {
      setDeletingId(null)
    }
  }

  const handleGenerateAddPassword = () => {
    const pwd = generateStrongPassword()
    setAddFormData((prev) => ({ ...prev, password: pwd }))
    setShowAddPassword(true)
    navigator.clipboard?.writeText(pwd)
    setCopiedGeneratedPass(true)
    setTimeout(() => setCopiedGeneratedPass(false), 3000)
  }

  const handleGenerateResetPassword = () => {
    const pwd = generateStrongPassword()
    setResetPassword(pwd)
    setShowResetPassword(true)
    navigator.clipboard?.writeText(pwd)
    setCopiedGeneratedPass(true)
    setTimeout(() => setCopiedGeneratedPass(false), 3000)
  }

  // Add staff submission
  const handleAddStaff = async (e) => {
    e.preventDefault()
    if (!addFormData.name.trim() || !addFormData.email.trim() || !addFormData.password) {
      setAddError('Please fill all required fields')
      return
    }
    if (addFormData.password.length < 10) {
      setAddError('Password must be at least 10 characters long')
      return
    }

    try {
      setAddSubmitting(true)
      setAddError(null)

      await api.post('/api/staff', {
        name: addFormData.name.trim(),
        email: addFormData.email.trim().toLowerCase(),
        phone: addFormData.phone.trim(),
        role: addFormData.role,
        password: addFormData.password,
      })

      toastSuccess(`Staff member "${addFormData.name.trim()}" created successfully`)
      setAddModalOpen(false)
      setAddFormData({ name: '', email: '', phone: '', role: 'staff', password: '' })
      fetchStaff()
    } catch (err) {
      setAddError(err.message || 'Failed to create staff member')
    } finally {
      setAddSubmitting(false)
    }
  }

  // Toggle staff active status
  const handleToggleActive = async (member) => {
    if (member.role === 'owner') return
    const nextActive = !member.isActive

    try {
      await api.patch(`/api/staff/${member.id || member._id}`, { isActive: nextActive })
      setStaffList((prev) =>
        prev.map((s) => ((s.id || s._id) === (member.id || member._id) ? { ...s, isActive: nextActive } : s))
      )
      toastSuccess(`${member.name} has been ${nextActive ? 'activated' : 'deactivated'}`)
    } catch (err) {
      toastError(err.message || 'Failed to update staff status')
    }
  }

  // Open reset password modal
  const openReset = (member) => {
    setResetTargetUser(member)
    setResetPassword('')
    setShowResetPassword(false)
    setResetError(null)
    setResetModalOpen(true)
  }

  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault()
    if (!resetPassword || resetPassword.length < 10) {
      setResetError('Password must be at least 10 characters long')
      return
    }

    try {
      setResetSubmitting(true)
      setResetError(null)
      await api.patch(`/api/staff/${resetTargetUser.id || resetTargetUser._id}`, {
        password: resetPassword,
      })
      toastSuccess(`Password reset for ${resetTargetUser.name}. Active sessions invalidated.`)
      setResetModalOpen(false)
    } catch (err) {
      setResetError(err.message || 'Failed to reset password')
    } finally {
      setResetSubmitting(false)
    }
  }

  const rolePillVariants = {
    owner: 'brand',
    manager: 'info',
    reception: 'warning',
    staff: 'neutral',
  }

  return (
    <div className="space-y-6 pb-12 max-w-5xl mx-auto">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-card">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">Staff & Roles</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage manager, reception and floor waiter accounts for your restaurant
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button variant="secondary" size="sm" icon={RefreshCw} onClick={fetchStaff}>
            Refresh
          </Button>
          <Button variant="primary" size="sm" icon={Plus} onClick={() => setAddModalOpen(true)}>
            Add Staff Member
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-2xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Staff List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-20 rounded-2xl" />
          ))}
        </div>
      ) : staffList.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 shadow-card">
          <EmptyState
            icon={Users}
            title="No staff members yet"
            description="Add managers, receptionists, and floor waiters to grant secure access to their stations."
            actionLabel="Add Staff Member"
            onAction={() => setAddModalOpen(true)}
          />
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden divide-y divide-slate-100">
          {staffList.map((member) => {
            const isOwner = member.role === 'owner'
            const initials = member.name
              ? member.name
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .substring(0, 2)
                  .toUpperCase()
              : 'U'

            return (
              <div
                key={member.id || member._id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/60 transition"
              >
                {/* Left: Avatar & Info */}
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-xs uppercase shrink-0 shadow-xs ${
                      isOwner
                        ? 'bg-orange-600 text-white'
                        : 'bg-slate-100 text-slate-700 border border-slate-200'
                    }`}
                  >
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-slate-900 truncate">{member.name}</h4>
                      <Badge variant={rolePillVariants[member.role] || 'neutral'} size="sm">
                        {member.role}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500 truncate mt-0.5">{member.email}</p>
                    {member.phone && (
                      <p className="text-[11px] text-slate-400 tabular-nums">{member.phone}</p>
                    )}
                  </div>
                </div>

                {/* Right: Status Switch, Edit, Password Reset & Remove */}
                <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 w-full sm:w-auto pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                  {!isOwner ? (
                    <>
                      <div className="flex items-center gap-2 mr-1">
                        <span className="text-xs text-slate-500 font-medium">
                          {member.isActive ? 'Active' : 'Inactive'}
                        </span>
                        <Switch
                          checked={member.isActive}
                          onChange={() => handleToggleActive(member)}
                          aria-label={`Toggle active for ${member.name}`}
                        />
                      </div>

                      <Button
                        variant="secondary"
                        size="sm"
                        icon={Pencil}
                        onClick={() => openEdit(member)}
                      >
                        Edit
                      </Button>

                      <Button
                        variant="secondary"
                        size="sm"
                        icon={KeyRound}
                        onClick={() => openReset(member)}
                      >
                        Password
                      </Button>

                      <Button
                        variant="danger"
                        size="sm"
                        icon={Trash2}
                        loading={deletingId === (member.id || member._id)}
                        onClick={() => handleRemoveStaff(member)}
                      >
                        Remove
                      </Button>
                    </>
                  ) : (
                    <span className="text-xs font-semibold text-slate-400 italic px-3 py-1 bg-slate-50 rounded-lg">
                      Primary Account
                    </span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ── Add Staff Modal ── */}
      <Modal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add Staff Member"
        description="Create credentials for floor waiters, reception, or assistant managers."
        size="md"
      >
        <form onSubmit={handleAddStaff} className="space-y-4">
          {addError && (
            <div className="p-3 bg-rose-50 text-rose-700 text-xs rounded-xl border border-rose-200">
              {addError}
            </div>
          )}

          <Input
            label="Full Name"
            required
            autoComplete="name"
            value={addFormData.name}
            onChange={(e) => setAddFormData({ ...addFormData, name: e.target.value })}
            placeholder="e.g. Ramesh Kumar"
          />

          <Input
            label="Email Address (Login Username)"
            type="email"
            required
            autoComplete="username email"
            value={addFormData.email}
            onChange={(e) => setAddFormData({ ...addFormData, email: e.target.value })}
            placeholder="e.g. ramesh@restaurant.com"
          />

          <Input
            label="Phone Number"
            type="tel"
            autoComplete="tel"
            value={addFormData.phone}
            onChange={(e) => setAddFormData({ ...addFormData, phone: e.target.value })}
            placeholder="10-digit mobile"
          />

          <Select
            label="Assigned Station Role"
            value={addFormData.role}
            onChange={(e) => setAddFormData({ ...addFormData, role: e.target.value })}
            options={[
              { label: 'Staff (Floor Waiter - Kitchen view)', value: 'staff' },
              { label: 'Reception (Orders counter & billing)', value: 'reception' },
              { label: 'Manager (Menu, orders & tables)', value: 'manager' },
            ]}
          />

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Initial Password *
              </label>
              <button
                type="button"
                onClick={handleGenerateAddPassword}
                className="text-xs font-bold text-orange-600 hover:text-orange-700 flex items-center gap-1"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Generate Strong</span>
              </button>
            </div>
            <div className="relative">
              <Input
                type={showAddPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={addFormData.password}
                onChange={(e) => setAddFormData({ ...addFormData, password: e.target.value })}
                placeholder="Minimum 10 characters"
              />
              <button
                type="button"
                onClick={() => setShowAddPassword(!showAddPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                aria-label={showAddPassword ? 'Hide password' : 'Show password'}
              >
                {showAddPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {copiedGeneratedPass && (
              <p className="text-[11px] text-emerald-600 mt-1 font-medium flex items-center gap-1">
                <Check className="w-3.5 h-3.5" /> Password generated & copied to clipboard!
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
            <Button
              variant="secondary"
              size="md"
              onClick={() => setAddModalOpen(false)}
              disabled={addSubmitting}
            >
              Cancel
            </Button>
            <Button variant="primary" size="md" type="submit" loading={addSubmitting}>
              Create Staff Account
            </Button>
          </div>
        </form>
      </Modal>

      {/* ── Reset Password Modal ── */}
      <Modal
        isOpen={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        title={`Reset Password for ${resetTargetUser?.name}`}
        description="Setting a new password will immediately disconnect any active sessions for this account."
        size="sm"
      >
        <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
          {resetError && (
            <div className="p-3 bg-rose-50 text-rose-700 text-xs rounded-xl border border-rose-200">
              {resetError}
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                New Password *
              </label>
              <button
                type="button"
                onClick={handleGenerateResetPassword}
                className="text-xs font-bold text-orange-600 hover:text-orange-700 flex items-center gap-1"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Generate</span>
              </button>
            </div>
            <div className="relative">
              <Input
                type={showResetPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={resetPassword}
                onChange={(e) => setResetPassword(e.target.value)}
                placeholder="Min 10 characters"
              />
              <button
                type="button"
                onClick={() => setShowResetPassword(!showResetPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                aria-label={showResetPassword ? 'Hide password' : 'Show password'}
              >
                {showResetPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {copiedGeneratedPass && (
              <p className="text-[11px] text-emerald-600 mt-1 font-medium flex items-center gap-1">
                <Check className="w-3.5 h-3.5" /> Password generated & copied!
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
            <Button
              variant="secondary"
              size="md"
              onClick={() => setResetModalOpen(false)}
              disabled={resetSubmitting}
            >
              Cancel
            </Button>
            <Button variant="danger" size="md" type="submit" loading={resetSubmitting}>
              Reset & Invalidate Sessions
            </Button>
          </div>
        </form>
      </Modal>

      {/* ── Edit Staff Modal ── */}
      <Modal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title="Edit Staff Member"
        description={editTarget ? `Update details for ${editTarget.email}` : ''}
        size="md"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          {editError && (
            <div className="p-3 bg-rose-50 text-rose-700 text-xs rounded-xl border border-rose-200">
              {editError}
            </div>
          )}

          <Input
            label="Full Name"
            required
            value={editForm.name}
            onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
            placeholder="e.g. Ramesh Kumar"
          />

          <Input
            label="Phone"
            type="tel"
            value={editForm.phone}
            onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
            placeholder="10-digit mobile"
          />

          <Select
            label="Role"
            value={editForm.role}
            onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
            options={[
              { value: 'staff', label: 'Waiter / Floor Staff' },
              { value: 'reception', label: 'Reception / Billing Counter' },
              { value: 'manager', label: 'Manager' },
            ]}
          />

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
            <Button
              variant="secondary"
              size="md"
              onClick={() => setEditModalOpen(false)}
              disabled={editSubmitting}
            >
              Cancel
            </Button>
            <Button variant="primary" size="md" type="submit" loading={editSubmitting}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
