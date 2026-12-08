'use client'

import { useEffect, useState, type FormEvent } from 'react'

type StudentProfile = {
  email: string
  fullName: string
  dni: string
  cuit: string
  phone: string
  address: string
  occupation: string
  workplace: string
}

export function RegistrationForm({ enrollmentId, returnToExam = true }: { enrollmentId: string; returnToExam?: boolean }) {
  const [profile, setProfile] = useState<StudentProfile | null>(null)
  const [dniPdfName, setDniPdfName] = useState<string | null>(null)
  const [photoJpgName, setPhotoJpgName] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true
    fetch('/api/registration?inscripcion=' + encodeURIComponent(enrollmentId), { cache: 'no-store' })
      .then(async response => {
        const data = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(data.message || 'No se pudieron cargar tus datos.')
        if (active) {
          setProfile(data.profile)
          setDniPdfName(data.dniPdfName)
          setPhotoJpgName(data.photoJpgName)
        }
      })
      .catch(cause => { if (active) setLoadError(cause instanceof Error ? cause.message : 'No se pudieron cargar tus datos.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [enrollmentId])

  function update(field: keyof StudentProfile, value: string) {
    setProfile(current => current ? { ...current, [field]: value } : current)
  }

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
      else {
        setSaved(true)
        window.setTimeout(() => window.location.assign('/campus' + (returnToExam ? '#mod-7' : '')), 900)
      }
    } catch {
      setError('No hubo conexión. Revisá tu conexión e intentá de nuevo.')
    }
    setBusy(false)
  }

  if (loading) return <p className="registration-note" role="status">Cargando tus datos…</p>
  if (loadError) return <div className="registration-error" role="alert">{loadError} <button className="textlink" onClick={() => window.location.reload()}>Reintentar</button></div>
  if (!profile) return null
  if (saved) return <div className="registration-success"><h2>Datos guardados</h2><p>Tu inscripción quedó actualizada. Te estamos llevando al campus.</p><a className="btn dark" href={'/campus' + (returnToExam ? '#mod-7' : '')}>Continuar</a></div>

  return <form onSubmit={submit} className="registration-form">
    <label>Email de la compra<input required type="email" name="email" autoComplete="email" value={profile.email} readOnly/></label>
    <label>Nombre completo<input required name="fullName" autoComplete="name" value={profile.fullName} onChange={event => update('fullName', event.target.value)}/></label>
    <label>DNI<input required name="dni" inputMode="numeric" value={profile.dni} onChange={event => update('dni', event.target.value)}/></label>
    <label>CUIT / CUIL<input required name="cuit" inputMode="numeric" value={profile.cuit} onChange={event => update('cuit', event.target.value)}/></label>
    <label>Teléfono<input required type="tel" name="phone" autoComplete="tel" value={profile.phone} onChange={event => update('phone', event.target.value)}/></label>
    <label className="registration-wide">Domicilio completo<input required name="address" autoComplete="street-address" value={profile.address} onChange={event => update('address', event.target.value)}/></label>
    <label>Ocupación o puesto<input required name="occupation" value={profile.occupation} onChange={event => update('occupation', event.target.value)}/></label>
    <label>Lugar de trabajo<input required name="workplace" value={profile.workplace} onChange={event => update('workplace', event.target.value)}/></label>
    <label>DNI frente y dorso unificado en PDF (máx. 2 MB){dniPdfName ? <small>Archivo actual: {dniPdfName}. Adjuntá otro solo si querés reemplazarlo.</small> : null}<input required={!dniPdfName} type="file" name="dniPdf" accept="application/pdf"/></label>
    <label>Foto carnet en JPG (máx. 2 MB){photoJpgName ? <small>Archivo actual: {photoJpgName}. Adjuntá otra solo si querés reemplazarla.</small> : null}<input required={!photoJpgName} type="file" name="photoJpg" accept="image/jpeg,.jpg,.jpeg"/></label>
    <p className="registration-wide registration-note">Revisá estos datos antes de rendir. Son necesarios para validar tu inscripción y gestionar el carnet después de aprobar el examen.</p>
    <button className="btn dark registration-wide" disabled={busy}>{busy ? 'Guardando…' : 'Guardar y continuar'}</button>
    {error ? <p className="registration-error registration-wide" role="alert">{error}</p> : null}
  </form>
}
