'use client'

import { useState, type FormEvent } from 'react'

export function BuyButton({ courseId, children = 'Obtener mi carnet' }: { courseId: string; children?: string }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [email, setEmail] = useState('')

  async function startCheckout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ courseId, email }) })
      const data = await response.json()
      if (!response.ok || !data.initPoint) throw new Error(data.message || 'No pudimos iniciar el pago. Escribinos por WhatsApp.')
      window.location.assign(data.initPoint)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No pudimos iniciar el pago.')
    } finally {
      setBusy(false)
    }
  }

  return <form onSubmit={startCheckout} className="buy-form"><label htmlFor={`checkout-email-${courseId}`}>Email para asociar tu pago e inscripción</label><input id={`checkout-email-${courseId}`} type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder="tunombre@email.com"/><button className="btn" disabled={busy}>{busy ? 'Conectando con Mercado Pago…' : children}</button>{error ? <p role="alert" className="buy-error">{error}</p> : <small>Después del pago, completás tus datos para iniciar el curso.</small>}</form>
}
