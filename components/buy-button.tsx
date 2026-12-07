'use client'

import { useState } from 'react'

export function BuyButton({ courseId, children = 'Obtener mi carnet' }: { courseId: string; children?: string }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function startCheckout() {
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ courseId }) })
      const data = await response.json()
      if (!response.ok || !data.initPoint) throw new Error(data.message || 'No pudimos iniciar el pago. Escribinos por WhatsApp.')
      window.location.assign(data.initPoint)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No pudimos iniciar el pago.')
    } finally {
      setBusy(false)
    }
  }

  return <div><button className="btn" disabled={busy} onClick={startCheckout}>{busy ? 'Conectando con Mercado Pago…' : children}</button>{error ? <p role="alert" className="buy-error">{error}</p> : null}</div>
}
