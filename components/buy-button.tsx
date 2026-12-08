'use client'

import { useState, type FormEvent } from 'react'

export function BuyButton({ courseId, price, currency, children = 'Continuar con Mercado Pago' }: { courseId: string; price: number; currency: string; children?: string }) {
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

  const formattedPrice = new Intl.NumberFormat('es-AR', { style: 'currency', currency, maximumFractionDigits: 0 }).format(price)

  return <form onSubmit={startCheckout} className="buy-form">
    <div className="checkout-mini">
      <div className="checkout-mini-heading"><span>Checkout seguro</span><strong><span aria-hidden="true">●</span> Mercado Pago</strong></div>
      <div className="checkout-total"><span>Curso de Manipulación de Alimentos</span><b>{formattedPrice}</b></div>
      <div className="payment-options" aria-label="Medios de pago disponibles en Mercado Pago">
        <div className="payment-option"><span className="payment-symbol" aria-hidden="true">▤</span><span><b>Tarjeta de crédito</b><small>Cuotas y promociones según tarjeta y banco</small></span></div>
        <div className="payment-option"><span className="payment-symbol" aria-hidden="true">▣</span><span><b>Tarjeta de débito</b><small>Medios habilitados en tu checkout</small></span></div>
        <div className="payment-option"><span className="payment-symbol" aria-hidden="true">◉</span><span><b>Dinero en cuenta Mercado Pago</b><small>Pagá con saldo disponible en tu cuenta</small></span></div>
        <div className="payment-option"><span className="payment-symbol" aria-hidden="true">↗</span><span><b>Transferencia, efectivo o Mercado Crédito</b><small>Si están disponibles para tu operación</small></span></div>
      </div>
      <p className="checkout-promo-note">Las cuotas, promociones y medios disponibles dependen de tu tarjeta, banco, cuenta y las opciones que Mercado Pago te muestre al pagar.</p>
    </div>
    <label htmlFor={`checkout-email-${courseId}`}>Tu email para enviarte el acceso al campus</label>
    <input id={`checkout-email-${courseId}`} type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder="tunombre@email.com"/>
    <button className="btn checkout-submit" disabled={busy}>{busy ? 'Conectando con Mercado Pago…' : children}</button>
    {error ? <p role="alert" className="buy-error">{error}</p> : <small>Después del pago, ingresás al campus y completás tus datos para iniciar el curso.</small>}
  </form>
}
