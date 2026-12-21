import React, { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Eye, EyeOff, Utensils, QrCode, Sparkles, AlertTriangle } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import api from '../../services/api'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'

export default function AdminLoginPage() {
  const [email, setEmail] = useState(() => (import.meta.env.DEV ? 'owner@democafe.in' : ''))
  const [password, setPassword] = useState(() => (import.meta.env.DEV ? 'Demo1234' : ''))
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState(null)

  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!email.trim() || !password) {
      setErrorMessage('Please enter both email and password.')
      return
    }

    setLoading(true)
    setErrorMessage(null)

    try {
      const res = await api.post('/api/auth/login', {
        email: email.trim().toLowerCase(),
        password,
      })

      const { token, user } = res.data
      login(token, user)

      // Redirect by role (Owner & Manager landing page is /admin/home)
      const role = user.role
      const from = location.state?.from?.pathname

      if (from && from !== '/admin/login') {
        navigate(from, { replace: true })
      } else if (role === 'staff') {
        navigate('/admin/service', { replace: true })
      } else if (role === 'reception') {
        navigate('/admin/orders', { replace: true })
      } else if (role === 'superadmin') {
        navigate('/superadmin', { replace: true })
      } else {
        // owner, manager
        navigate('/admin/home', { replace: true })
      }
    } catch (err) {
      setLoading(false)
      if (err.status === 401) {
        setErrorMessage('Incorrect email or password. Please try again.')
      } else if (err.status === 403) {
        setErrorMessage('Your account is deactivated. Please contact your restaurant owner.')
      } else if (err.status === 429) {
        setErrorMessage('Too many login attempts. Please wait 15 minutes before trying again.')
      } else {
        setErrorMessage(err.message || 'Login failed. Please check your network connection.')
      }
    }
  }

  const fillQuick = (demoEmail) => {
    setEmail(demoEmail)
    setPassword(import.meta.env.DEV ? 'Demo1234' : '')
    setErrorMessage(null)
  }

  return (
    <div className="min-h-screen bg-[#F7F7F5] flex flex-col lg:flex-row antialiased">
      {/* Left Brand Panel (Compact bar on mobile so Sign In sits above the fold!) */}
      <div className="lg:w-1/2 bg-gradient-to-br from-orange-600 via-orange-700 to-orange-900 text-white p-5 sm:p-8 lg:p-16 flex flex-col justify-between relative overflow-hidden shrink-0">
        {/* Subtle decorative circles */}
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-white/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-black/20 rounded-full blur-3xl pointer-events-none" />

        {/* Top Logo */}
        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 lg:w-10 lg:h-10 rounded-xl lg:rounded-2xl bg-white text-orange-600 font-black text-lg lg:text-xl flex items-center justify-center shadow-lg">
              T
            </div>
            <span className="text-xl lg:text-2xl font-black tracking-tight text-white">TableTap</span>
          </div>
          <span className="lg:hidden text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white/15 text-orange-100 border border-white/20">
            Admin Portal
          </span>
        </div>

        {/* Center Value Props (Desktop only so mobile goes straight to Login form) */}
        <div className="hidden lg:block relative z-10 my-0 space-y-6 max-w-md">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/15 text-orange-100 backdrop-blur-sm border border-white/20">
            <Sparkles className="w-3.5 h-3.5" />
            Restaurant Operating System
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
            Seamless dine-in ordering, kitchen dispatch & billing.
          </h2>
          <p className="text-orange-100/90 text-sm sm:text-base leading-relaxed">
            Guests scan QR to order from their phones. Kitchen receives live tickets in real-time. Waiters and reception settle tables with zero delay.
          </p>

          <div className="pt-4 grid grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10">
              <QrCode className="w-6 h-6 text-orange-200 mb-2" />
              <h4 className="text-sm font-bold">Fast QR Orders</h4>
              <p className="text-xs text-orange-100/80 mt-1">No guest app download needed</p>
            </div>
            <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10">
              <Utensils className="w-6 h-6 text-orange-200 mb-2" />
              <h4 className="text-sm font-bold">Live Kitchen KDS</h4>
              <p className="text-xs text-orange-100/80 mt-1">Instant sound chime & status sync</p>
            </div>
          </div>
        </div>

        {/* Bottom footer credit */}
        <div className="hidden lg:block relative z-10 text-xs text-orange-200/70">
          &copy; {new Date().getFullYear()} TableTap Inc. All rights reserved.
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="flex-1 lg:w-1/2 flex items-center justify-center p-4 sm:p-10 lg:p-16">
        <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-10 border border-slate-200/80 shadow-card">
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Staff Sign In</h1>
            <p className="text-sm text-slate-500 mt-1.5">
              Enter your credentials to access your restaurant station
            </p>
          </div>

          {/* Error Banner */}
          {errorMessage && (
            <div
              className="mb-6 p-4 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-800 flex items-start gap-3 animate-fade-in"
              role="alert"
            >
              <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <p className="flex-1 font-medium leading-relaxed">{errorMessage}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" autoComplete={import.meta.env.DEV ? 'off' : 'on'}>
            <div>
              <Input
                label="Email Address"
                id="login-email"
                type="email"
                required
                autoComplete={import.meta.env.DEV ? 'off' : 'username email'}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (errorMessage) setErrorMessage(null)
                }}
                placeholder="e.g. staff@restaurant.com"
              />
            </div>

            <div>
              <div className="relative">
                <Input
                  label="Password"
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete={import.meta.env.DEV ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    if (errorMessage) setErrorMessage(null)
                  }}
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-[34px] text-slate-400 hover:text-slate-600 transition p-1"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-xs text-slate-400 mt-2">
                Forgot your password? Ask your restaurant owner.
              </p>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={loading}
              className="w-full mt-2 font-bold shadow-sm"
            >
              Sign In to Station
            </Button>
          </form>

          {/* Demo Quick Select Buttons - rendered ONLY in development mode */}
          {import.meta.env.DEV && (
            <div className="mt-8 pt-6 border-t border-slate-100">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider text-center mb-3">
                Dev Mode Quick Fill
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => fillQuick('owner@democafe.in')}
                  className="p-2.5 bg-slate-50 hover:bg-orange-50 hover:border-orange-200 border border-slate-200 rounded-xl text-slate-700 transition text-left"
                >
                  <span className="font-bold text-slate-800 block">Owner</span>
                  <span className="text-[10px] text-slate-400 block truncate">owner@democafe.in</span>
                </button>
                <button
                  type="button"
                  onClick={() => fillQuick('manager@democafe.in')}
                  className="p-2.5 bg-slate-50 hover:bg-orange-50 hover:border-orange-200 border border-slate-200 rounded-xl text-slate-700 transition text-left"
                >
                  <span className="font-bold text-slate-800 block">Manager</span>
                  <span className="text-[10px] text-slate-400 block truncate">manager@democafe.in</span>
                </button>
                <button
                  type="button"
                  onClick={() => fillQuick('reception@democafe.in')}
                  className="p-2.5 bg-slate-50 hover:bg-orange-50 hover:border-orange-200 border border-slate-200 rounded-xl text-slate-700 transition text-left"
                >
                  <span className="font-bold text-slate-800 block">Reception</span>
                  <span className="text-[10px] text-slate-400 block truncate">reception@democafe.in</span>
                </button>
                <button
                  type="button"
                  onClick={() => fillQuick('waiter@democafe.in')}
                  className="p-2.5 bg-slate-50 hover:bg-orange-50 hover:border-orange-200 border border-slate-200 rounded-xl text-slate-700 transition text-left"
                >
                  <span className="font-bold text-slate-800 block">Waiter</span>
                  <span className="text-[10px] text-slate-400 block truncate">waiter@democafe.in</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
