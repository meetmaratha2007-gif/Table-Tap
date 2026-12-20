import React, { useState, useEffect } from 'react'
import { BellRing, Check, Copy, Eye, EyeOff, Wifi } from 'lucide-react'
import BottomSheet from '../ui/BottomSheet'
import api from '../../services/api'

export default function ServiceScreenSheet({
  isOpen = false,
  onClose,
  restaurantSlug,
  restaurant,
  tableNumber,
  lang = 'en',
}) {
  const [calling, setCalling] = useState(false)
  const [calledSuccess, setCalledSuccess] = useState(false)
  const [callError, setCallError] = useState(null)
  const [cooldownSec, setCooldownSec] = useState(0)

  const [showWifiPass, setShowWifiPass] = useState(false)
  const [copied, setCopied] = useState(false)

  const wifiName = restaurant?.wifiName || ''
  const wifiPassword = restaurant?.wifiPassword || ''

  useEffect(() => {
    if (cooldownSec <= 0) return
    const timer = setInterval(() => {
      setCooldownSec((s) => (s <= 1 ? 0 : s - 1))
    }, 1000)
    return () => clearInterval(timer)
  }, [cooldownSec])

  const handleRequestWaiter = async () => {
    if (calling || cooldownSec > 0) return
    setCallError(null)
    setCalling(true)

    try {
      await api.post(`/api/public/${encodeURIComponent(restaurantSlug)}/waiter-request`, {
        tableNumber: tableNumber || '1',
      })
      setCalledSuccess(true)
      setCooldownSec(15)
    } catch (err) {
      setCallError(
        err.message ||
          (lang === 'hi'
            ? 'वेटर को कॉल नहीं भेजा जा सका। कृपया पुनः प्रयास करें।'
            : 'Could not notify waiter. Please try again.')
      )
    } finally {
      setCalling(false)
    }
  }

  const handleCopyPassword = async () => {
    if (!wifiPassword) return
    try {
      await navigator.clipboard.writeText(wifiPassword)
    } catch {
      const textarea = document.createElement('textarea')
      textarea.value = wifiPassword
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      try {
        document.execCommand('copy')
      } catch {}
      document.body.removeChild(textarea)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)
  }

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title={lang === 'hi' ? 'सर्विस स्क्रीन' : 'Service Screen'}
      subtitle={
        tableNumber
          ? lang === 'hi'
            ? `टेबल ${tableNumber} सहायता`
            : `Table ${tableNumber} Assistance`
          : restaurant?.name || undefined
      }
      maxHeight="max-h-[88vh]"
    >
      <div className="space-y-5 pb-4">
        {/* ── Section 1: Need a waiter? ── */}
        <section className="rounded-2xl border border-stone-200 bg-white p-5 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
              <BellRing className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-base font-bold text-slate-900 leading-tight">
                {lang === 'hi' ? 'क्या वेटर चाहिए?' : 'Need a waiter?'}
              </h4>
              <p className="text-xs text-slate-500 mt-1">
                {lang === 'hi' ? 'बुलाने के लिए एक टैप करें' : 'One tap to call'}
              </p>
            </div>
          </div>

          {callError && (
            <p className="text-xs text-rose-600 font-medium">{callError}</p>
          )}

          {calledSuccess && cooldownSec > 0 ? (
            <div className="w-full min-h-[46px] rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold text-xs flex items-center justify-center gap-2 px-4">
              <Check className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'hi'
                  ? `टेबल ${tableNumber || ''} के लिए वेटर को सूचित किया गया (${cooldownSec}s)`
                  : `Waiter notified for Table ${tableNumber || ''} (${cooldownSec}s)`}
              </span>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleRequestWaiter}
              disabled={calling}
              className="w-full min-h-[46px] bg-orange-600 hover:bg-orange-700 active:scale-[0.99] disabled:opacity-60 text-white font-bold rounded-xl text-sm transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              {calling ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>{lang === 'hi' ? 'बुलाया जा रहा है...' : 'Notifying waiter...'}</span>
                </>
              ) : (
                <>
                  <BellRing className="w-4 h-4" />
                  <span>{lang === 'hi' ? 'वेटर बुलाएं' : 'Request waiter'}</span>
                </>
              )}
            </button>
          )}
        </section>

        {/* ── Section 2: Wifi Password ── */}
        <section className="rounded-2xl border border-stone-200 bg-white p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                <Wifi className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-base font-bold text-slate-900 leading-tight">
                  {lang === 'hi' ? 'वाई-फ़ाई पासवर्ड' : 'Wifi Password'}
                </h4>
                {wifiName && (
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {lang === 'hi' ? 'नेटवर्क: ' : 'Network: '}
                    <span className="font-semibold text-slate-700">{wifiName}</span>
                  </p>
                )}
              </div>
            </div>
          </div>

          {wifiPassword ? (
            <>
              {/* Masked / Revealable Password Box with inline Copy icon */}
              <div className="flex items-center justify-between gap-2 min-h-[46px] px-3.5 rounded-xl border border-stone-200 bg-stone-50">
                <span className="font-mono text-sm font-semibold text-slate-900 tracking-wider select-all truncate">
                  {showWifiPass ? wifiPassword : '•'.repeat(Math.min(12, Math.max(6, wifiPassword.length)))}
                </span>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowWifiPass((v) => !v)}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-white transition-colors cursor-pointer"
                    aria-label={showWifiPass ? 'Hide WiFi password' : 'Show WiFi password'}
                    title={showWifiPass ? 'Hide password' : 'Show password'}
                  >
                    {showWifiPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyPassword}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-orange-600 hover:bg-white transition-colors cursor-pointer"
                    aria-label="Copy WiFi password"
                    title="Copy password"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCopyPassword}
                className="w-full min-h-[42px] rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-slate-700 font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700">
                      {lang === 'hi' ? 'क्लिपबोर्ड पर कॉपी हो गया!' : 'Copied to clipboard!'}
                    </span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-500" />
                    <span>{lang === 'hi' ? 'क्लिपबोर्ड पर कॉपी करें' : 'Copy to clipboard'}</span>
                  </>
                )}
              </button>
            </>
          ) : (
            <p className="text-xs text-slate-500 py-2">
              {lang === 'hi'
                ? 'वाई-फ़ाई पासवर्ड के लिए कृपया स्टाफ से पूछें।'
                : 'Please ask our staff for the WiFi password.'}
            </p>
          )}
        </section>
      </div>
    </BottomSheet>
  )
}
