'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import AtlasLogo from '@/components/AtlasLogo'

const EyeOff = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94"/>
    <path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19"/>
    <line x1="1" y1="1" x2="23" y2="23"/>
  </svg>
)
const EyeOn = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
    <circle cx="12" cy="12" r="3"/>
  </svg>
)

export default function ResetPasswordPage() {
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  async function handleUpdate() {
    if (password.length < 8) {
      setError('Password must be at least 8 characters')
      return
    }
    setLoading(true)
    setError('')

    const { error } = await supabase.auth.updateUser({ password })

    if (error) {
      setError(error.message)
      setLoading(false)
    } else {
      setDone(true)
      setTimeout(() => router.push('/dashboard'), 1500)
    }
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: '#0a0a14', padding: '20px', position: 'relative', overflow: 'hidden'
    }}>
      <style>{`
        @keyframes auth-glow-pulse { 0%,100% { opacity:0.55; transform:translateX(-50%) scale(1); } 50% { opacity:0.85; transform:translateX(-50%) scale(1.08); } }
        @keyframes auth-card-in    { from { opacity:0; transform:translateY(20px) scale(0.97); } to { opacity:1; transform:translateY(0) scale(1); } }
        @keyframes auth-spin       { to { transform: rotate(360deg); } }
        .auth-input:focus { border-color: rgba(139,92,246,0.65) !important; box-shadow: 0 0 0 3px rgba(139,92,246,0.12) !important; outline: none !important; }
        .auth-btn-primary { transition: all 0.15s !important; }
        .auth-btn-primary:not(:disabled):hover { transform: translateY(-1px) !important; box-shadow: 0 6px 20px rgba(0,0,0,0.4) !important; }
        .auth-btn-primary:not(:disabled):active { transform: scale(0.97) !important; }
      `}</style>

      <div style={{
        position: 'fixed', top: '5%', left: '50%',
        width: '700px', height: '500px', pointerEvents: 'none',
        background: 'radial-gradient(ellipse at 50% 40%, rgba(100,40,220,0.32) 0%, transparent 65%)',
        animation: 'auth-glow-pulse 4s ease-in-out infinite'
      }} />

      <div style={{
        background: '#18181f', border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: '18px', padding: '40px 36px', width: '100%', maxWidth: '400px',
        position: 'relative', zIndex: 1,
        animation: 'auth-card-in 0.4s cubic-bezier(0.4,0,0.2,1) both'
      }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '28px' }}>
          <AtlasLogo size={24} textSize={17} />
        </div>

        {done ? (
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>✅</div>
            <h2 style={{ fontSize: '22px', fontWeight: '700', marginBottom: '8px', color: '#fff' }}>
              Password updated!
            </h2>
            <p style={{ color: 'rgba(255,255,255,0.45)', fontSize: '14px' }}>
              Redirecting you to your dashboard…
            </p>
          </div>
        ) : (
          <>
            <h1 style={{ fontSize: '28px', fontWeight: '700', textAlign: 'center', marginBottom: '6px', color: '#fff' }}>
              Set a new password
            </h1>
            <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '14px', textAlign: 'center', marginBottom: '28px' }}>
              Choose a strong password for your account
            </p>

            {error && (
              <div style={{
                background: 'rgba(220,38,38,0.12)', border: '1px solid rgba(220,38,38,0.3)',
                borderRadius: '8px', padding: '10px 14px',
                color: '#fca5a5', fontSize: '13px', marginBottom: '16px'
              }}>
                {error}
              </div>
            )}

            <div style={{ marginBottom: '22px' }}>
              <label style={{ fontSize: '13px', fontWeight: '500', color: 'rgba(255,255,255,0.65)', display: 'block', marginBottom: '6px' }}>
                New password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  className="auth-input"
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleUpdate()}
                  placeholder="••••••••"
                  style={{
                    width: '100%', padding: '11px 44px 11px 14px', fontSize: '14px',
                    background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '8px', outline: 'none', color: '#fff', boxSizing: 'border-box',
                    transition: 'border-color 0.15s, box-shadow 0.15s'
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(p => !p)}
                  onMouseDown={e => e.preventDefault()}
                  title={showPw ? 'Hide password' : 'Show password'}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', color: showPw ? '#a78bfa' : 'rgba(255,255,255,0.4)',
                    cursor: 'pointer', padding: '6px', borderRadius: '6px', display: 'flex',
                    alignItems: 'center', justifyContent: 'center'
                  }}
                >
                  {showPw ? <EyeOff /> : <EyeOn />}
                </button>
              </div>
              <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.28)', marginTop: '4px' }}>
                Must be at least 8 characters
              </p>
            </div>

            <button
              onClick={handleUpdate}
              disabled={loading}
              className="auth-btn-primary"
              style={{
                width: '100%', background: loading ? 'rgba(255,255,255,0.2)' : '#fff',
                color: '#000', border: 'none', padding: '12px',
                fontSize: '15px', fontWeight: '700', borderRadius: '9px',
                cursor: loading ? 'not-allowed' : 'pointer', marginBottom: '18px',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'
              }}
            >
              {loading && <svg style={{ animation: 'auth-spin 0.8s linear infinite' }} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="2.5"><path d="M21 12a9 9 0 11-6.219-8.56" strokeLinecap="round"/></svg>}
              {loading ? 'Updating…' : 'Update password →'}
            </button>

            <p style={{ textAlign: 'center', fontSize: '13px', color: 'rgba(255,255,255,0.35)' }}>
              <Link href="/login" style={{ color: 'rgba(255,255,255,0.5)', textDecoration: 'none' }}>
                ← Back to login
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  )
}
