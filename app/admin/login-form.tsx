'use client'

import { useState, type FormEvent } from 'react'

export function AdminLoginForm() {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const password = new FormData(event.currentTarget).get('password')
    try {
      const response = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(data.message || 'No se pudo iniciar sesión.')
        setBusy(false)
        return
      }
      window.location.assign('/admin')
    } catch {
      setError('No hubo conexión. Intentá de nuevo.')
      setBusy(false)
    }
  }

  return <form onSubmit={submit} className="admin-login-form"><label htmlFor="admin-password">Contraseña de administración</label><input id="admin-password" name="password" type="password" autoComplete="current-password" required/><button className="btn dark" disabled={busy}>{busy ? 'Ingresando…' : 'Entrar'}</button>{error ? <p role="alert">{error}</p> : null}</form>
}
