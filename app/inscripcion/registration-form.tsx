'use client'

import { useState, type FormEvent } from 'react'

export function RegistrationForm({ enrollmentId }: { enrollmentId: string }) {
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const form = new FormData(event.currentTarget)
    form.set('enrollmentId', enrollmentId)
    try {
      const response = await fetch('/api/registration', { method: 'POST', body: form })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) setError(data.message || 'No se pudieron guardar los datos.')
      else { setSaved(true); window.setTimeout(() => window.location.assign('/campus'), 900) }
    } catch {
      setError('No hubo conexión. Revisá tu conexión e intentá de nuevo.')
    }
    setBusy(false)
  }

  if (saved) return <div className="registration-success"><h2>Datos guardados</h2><p>Te estamos llevando al campus. Tu cuenta ya está activa y las credenciales se envían al email de tu compra. Al inicio recibirás un certificado de inicio de curso; el carnet se habilita después de aprobar el examen y validar la información.</p><a className="btn dark" href="/campus">Entrar al campus</a></div>

  return <form onSubmit={submit} className="registration-form">
    <label>El mismo email usado antes del pago<input required type="email" name="email" autoComplete="email"/></label>
    <label>Nombre completo<input required name="fullName" autoComplete="name"/></label><label>DNI<input required name="dni" inputMode="numeric"/></label>
    <label>CUIT / CUIL<input name="cuit" inputMode="numeric"/></label><label>Teléfono<input required type="tel" name="phone" autoComplete="tel"/></label>
    <label className="registration-wide">Domicilio completo<input required name="address" autoComplete="street-address"/></label>
    <label>Ocupación o puesto<input required name="occupation"/></label><label>Lugar de trabajo<input required name="workplace"/></label>
    <label>DNI frente y dorso unificado en PDF (máx. 2 MB)<input required type="file" name="dniPdf" accept="application/pdf"/></label><label>Foto carnet en JPG (máx. 2 MB)<input required type="file" name="photoJpg" accept="image/jpeg,.jpg,.jpeg"/></label>
    <p className="registration-wide registration-note">El carnet se emite luego de aprobar el examen y validar tus datos. Al comenzar recibirás un certificado de inicio de curso. Tus datos y archivos quedan disponibles solo para administración de CM para gestionar tu inscripción.</p>
    <button className="btn dark registration-wide" disabled={busy}>{busy ? 'Guardando…' : 'Completar inscripción'}</button>
    {error ? <p className="registration-error registration-wide" role="alert">{error}</p> : null}
  </form>
}
