import React, { useState, useMemo } from 'react'
import {
  User,
  ShieldCheck,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Building,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/ui/Toast'
import api from '../../services/api'
import Card from '../../components/ui/Card'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import Badge from '../../components/ui/StatusPill'

export default function AdminAccountPage() {
  const { user, login } = useAuth()
  const { success: toastSuccess, error: toastError } = useToast()

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPasswords, setShowPasswords] = useState(false)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const roleLabels = {
    owner: 'Restaurant Owner',
    manager: 'Floor Manager',
    reception: 'Front Desk & Cashier',
    staff: 'Floor Waiter',
    superadmin: 'Super Admin',
  }

  // Client-side password strength calculator
  const passwordStrength = useMemo(() => {
    if (!newPassword) return { score: 0, label: '', color: 'bg-slate-200' }
    let score = 0
    if (newPassword.length >= 10) score += 1
    if (newPassword.length >= 14) score += 1
    if (/[A-Z]/.test(newPassword) && /[a-z]/.test(newPassword)) score += 1
    if (/\d/.test(newPassword)) score += 1
    if (/[^A-Za-z0-9]/.test(newPassword)) score += 1

    if (score <= 1) return { score: 1, label: 'Weak', color: 'bg-rose-500' }
    if (score === 2) return { score: 2, label: 'Fair', color: 'bg-amber-500' }
    if (score === 3 || score === 4) return { score: 3, label: 'Good', color: 'bg-sky-500' }
    return { score: 4, label: 'Strong', color: 'bg-emerald-500' }
  }, [newPassword])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)

    if (!currentPassword) {
      setError('Please enter your current password.')
      return
    }

    if (!newPassword || newPassword.length < 10) {
      setError('New password must be at least 10 characters long.')
      return
    }

    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.')
      return
    }

    if (currentPassword === newPassword) {
      setError('New password must be different from your current password.')
      return
    }

    setLoading(true)
    try {
      const res = await api.patch('/api/auth/change-password', {
        currentPassword,
        newPassword,
      })

      if (res.data?.success) {
        login(res.data.token, res.data.user)
        toastSuccess('Password changed successfully! Your active session is secure.')
        setCurrentPassword('')
        setNewPassword('')
        setConfirmPassword('')
      } else {
        setError(res.data?.message || 'Failed to update password')
      }
    } catch (err) {
      console.error('Failed to change password:', err)
      const msg =
        err.response?.data?.message ||
        err.message ||
        'Failed to change password. Please check your current password.'
      setError(msg)
      toastError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6 pb-12 max-w-4xl mx-auto">
      {/* ── Section 1: Profile Information ── */}
      <Card className="p-6 space-y-5">
        <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
          <User className="w-5 h-5 text-orange-600" />
          <div>
            <h3 className="text-base font-bold text-slate-900 tracking-tight">
              Profile Information
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Personal credentials and assigned restaurant station
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/80">
            <span className="text-[11px] font-bold text-slate-400 block uppercase tracking-wider">
              Full Name
            </span>
            <span className="font-bold text-slate-900 text-sm mt-1 block truncate">
              {user?.name || '—'}
            </span>
          </div>

          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/80">
            <span className="text-[11px] font-bold text-slate-400 block uppercase tracking-wider">
              Email Address
            </span>
            <span className="font-bold text-slate-900 text-sm mt-1 block truncate">
              {user?.email || '—'}
            </span>
          </div>

          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/80">
            <span className="text-[11px] font-bold text-slate-400 block uppercase tracking-wider">
              Assigned Role
            </span>
            <div className="mt-1">
              <Badge variant="brand" size="md">
                {roleLabels[user?.role] || user?.role || 'Staff'}
              </Badge>
            </div>
          </div>
        </div>
      </Card>

      {/* ── Section 2: Change Password ── */}
      <Card className="p-6 space-y-5">
        <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
          <ShieldCheck className="w-5 h-5 text-orange-600" />
          <div>
            <h3 className="text-base font-bold text-slate-900 tracking-tight">
              Security & Password
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Updating your password immediately invalidates any other active session tokens
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 max-w-lg">
          <div className="relative">
            <Input
              label="Current Password"
              type={showPasswords ? 'text' : 'password'}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              required
            />
          </div>

          <div>
            <div className="relative">
              <Input
                label="New Password (min 10 characters)"
                type={showPasswords ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                minLength={10}
                autoComplete="new-password"
                required
              />
            </div>

            {/* Client-side Password Strength Hint */}
            {newPassword && (
              <div className="mt-2 space-y-1.5 animate-fade-in">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">Password strength:</span>
                  <span className="font-bold text-slate-700">{passwordStrength.label}</span>
                </div>
                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden flex gap-1">
                  {[1, 2, 3, 4].map((step) => (
                    <div
                      key={step}
                      className={`h-full flex-1 rounded-full transition-colors ${
                        passwordStrength.score >= step ? passwordStrength.color : 'bg-slate-200'
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          <div>
            <Input
              label="Confirm New Password"
              type={showPasswords ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              minLength={10}
              autoComplete="new-password"
              required
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="showPasswordsToggle"
              checked={showPasswords}
              onChange={(e) => setShowPasswords(e.target.checked)}
              className="w-4 h-4 rounded text-orange-600 focus:ring-orange-500 border-slate-300 cursor-pointer"
            />
            <label
              htmlFor="showPasswordsToggle"
              className="text-xs font-medium text-slate-600 select-none cursor-pointer"
            >
              Show password text
            </label>
          </div>

          <div className="pt-2">
            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={loading}
              icon={Lock}
            >
              Update Password
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
