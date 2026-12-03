import { useState } from 'react'
import { api } from '../api.js'

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const { token } = await api.login(email, password)
      onLogin(token)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={submit}>
        <img src={`${import.meta.env.BASE_URL}logo.webp`} alt="SM Foods" width="86" height="86" />
        <span className="eyebrow">Restaurant admin</span>
        <h1>Welcome back</h1>
        <p>Sign in to manage orders, the menu and payments.</p>

        <label className="field">
          <span>Email</span>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            autoComplete="username"
            placeholder="admin@smfoods.in"
          />
        </label>
        <label className="field">
          <span>Password</span>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            autoComplete="current-password"
            placeholder="••••••••"
          />
        </label>

        {error && <div className="form-error" role="alert">{error}</div>}

        <button className="btn block" type="submit" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
        <p className="login-hint">
          Default local credentials: <code>admin@smfoods.in</code> / <code>smfoods@2026</code>.
          Set ADMIN_EMAIL and ADMIN_PASSWORD in .env to change them.
        </p>
      </form>
    </div>
  )
}
