import { useState } from 'react'
import { api, setToken } from '../api.js'

export default function Auth({ mode = 'login', navigate, onAuth }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const isSignup = mode === 'signup'
  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }))

  async function submit(event) {
    event.preventDefault()
    setError('')
    if (isSignup && form.password !== form.confirm) {
      setError('Passwords do not match.')
      return
    }
    setBusy(true)
    try {
      const result = isSignup
        ? await api.register({ name: form.name, email: form.email, phone: form.phone, password: form.password })
        : await api.login(form.email, form.password)
      setToken(result.token)
      onAuth(result.user)
      navigate('/account')
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <img src="/logo.webp" alt="SM Foods" width="52" height="52" />
          <span className="eyebrow">SM Foods</span>
        </div>
        <h1 className="serif">{isSignup ? 'Create your account' : 'Welcome back'}</h1>
        <p className="muted small">
          {isSignup ? 'Save addresses, track orders and collect coupons.' : 'Sign in to reorder your favourites in two taps.'}
        </p>

        <form onSubmit={submit}>
          {isSignup && (
            <label className="field">
              <span>Full name</span>
              <input value={form.name} onChange={update('name')} required minLength={2} autoComplete="name" placeholder="Ramesh Kumar" />
            </label>
          )}
          <label className="field">
            <span>Email</span>
            <input type="email" value={form.email} onChange={update('email')} required autoComplete="email" placeholder="you@example.com" />
          </label>
          {isSignup && (
            <label className="field">
              <span>Mobile number</span>
              <input value={form.phone} onChange={update('phone')} required inputMode="tel" autoComplete="tel" placeholder="98765 43210" />
            </label>
          )}
          <label className="field">
            <span>Password</span>
            <input type="password" value={form.password} onChange={update('password')} required minLength={6} autoComplete={isSignup ? 'new-password' : 'current-password'} placeholder="At least 6 characters" />
          </label>
          {isSignup && (
            <label className="field">
              <span>Confirm password</span>
              <input type="password" value={form.confirm} onChange={update('confirm')} required minLength={6} autoComplete="new-password" />
            </label>
          )}

          {error && <div className="form-error" role="alert">{error}</div>}

          <button className="btn block" type="submit" disabled={busy}>
            {busy ? 'Please wait…' : isSignup ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <p className="auth-switch">
          {isSignup ? 'Already have an account?' : 'New to SM Foods?'}{' '}
          <button type="button" className="link-button" onClick={() => navigate(isSignup ? '/login' : '/signup')}>
            {isSignup ? 'Sign in' : 'Create an account'}
          </button>
        </p>
        <p className="field-note">
          Demo accounts: create one in seconds. Forgot your password? Call the kitchen and we will reset it.
        </p>
      </div>
    </div>
  )
}
