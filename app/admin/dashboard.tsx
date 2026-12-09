'use client'

import { useEffect, useState, type FormEvent } from 'react'

type Enrollment = {
  id: string; email: string; courseName: string; amount: number; currency: string
  paymentStatus: string; trackingStatus: string; paymentId: string | null
  credentialsEmailStatus: string; credentialsSentAt: string | null
  purchaseNoticeStatus: string; purchaseNoticeSentAt: string | null
  examNoticeStatus: string; examNoticeSentAt: string | null
  examScore: number | null; examSubmittedAt: string | null; examPassedAt: string | null
  carnetUrl: string | null
  fullName: string | null; dni: string | null; cuit: string | null; phone: string | null
  address: string | null; occupation: string | null; workplace: string | null
  dniPdfName: string | null; photoJpgName: string | null
  paidAt: string | null; createdAt: string
}

const trackingLabels: Record<string, string> = {
  awaiting_payment: 'Esperando pago', checkout_error: 'Error al iniciar checkout', payment_failed: 'Pago rechazado', awaiting_registration: 'Pago aprobado · falta inscripción',
  registered: 'Datos completos', contacted: 'Contactado', course_started: 'Curso iniciado',
  exam_passed: 'Examen aprobado', carnet_issued: 'Carnet emitido', cancelled: 'Cancelado',
}

export function AdminDashboard() {
  const [rows, setRows] = useState<Enrollment[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [testEmail, setTestEmail] = useState('juanp.garcia1993@gmail.com')
  const [testEmailBusy, setTestEmailBusy] = useState(false)
  const [testEmailMessage, setTestEmailMessage] = useState('')
  const [credentialsBusyId, setCredentialsBusyId] = useState<string | null>(null)

  async function load() {
    const response = await fetch('/api/admin/enrollments', { cache: 'no-store' })
    if (response.status === 401) { window.location.assign('/admin?login=1'); return }
    const data = await response.json()
    if (!response.ok) throw new Error(data.message || 'No se pudieron cargar los alumnos.')
    setRows(data.enrollments)
  }

  useEffect(() => { load().catch(cause => setError(cause.message)).finally(() => setLoading(false)) }, [])

  async function changeStatus(id: string, trackingStatus: string) {
    setError('')
    const response = await fetch('/api/admin/enrollments', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, trackingStatus }) })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) { setError(data.message || 'No se pudo guardar el estado.'); return }
    setRows(current => current.map(row => row.id === id ? data.enrollment : row))
  }

  function editCarnetUrl(id: string, carnetUrl: string) {
    setRows(current => current.map(row => row.id === id ? { ...row, carnetUrl } : row))
  }

  async function saveCarnetUrl(row: Enrollment) {
    setError('')
    const response = await fetch('/api/admin/enrollments', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: row.id, carnetUrl: row.carnetUrl || '' }) })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) { setError(data.message || 'No se pudo guardar el enlace del carnet.'); return }
    setRows(current => current.map(item => item.id === row.id ? data.enrollment : item))
  }

  async function resendCredentials(id: string) {
    setCredentialsBusyId(id)
    setError('')
    try {
      const response = await fetch('/api/admin/enrollments', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, resendCredentials: true }) })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) { setError(data.message || 'No se pudieron enviar las credenciales.'); return }
      setRows(current => current.map(row => row.id === id ? data.enrollment : row))
      if (!data.emailSent) setError('No se pudo enviar el acceso a ' + (data.enrollment?.email || 'este alumno') + '. Revisá SMTP en Netlify y luego volvé a intentar.')
    } catch {
      setError('No hubo conexión al intentar enviar las credenciales.')
    } finally {
      setCredentialsBusyId(null)
    }
  }

  async function retryNotice(id: string, retryNotice: 'purchase' | 'exam') {
    setError('')
    const response = await fetch('/api/admin/enrollments', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, retryNotice }) })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) { setError(data.message || 'No se pudo enviar el aviso.'); return }
    setRows(current => current.map(row => row.id === id ? data.enrollment : row))
    if (retryNotice === 'purchase' && data.enrollment.purchaseNoticeStatus !== 'sent' || retryNotice === 'exam' && data.enrollment.examNoticeStatus !== 'sent') {
      setError('El aviso no se pudo enviar. Revisá Resend y el remitente configurado en Netlify.')
    }
  }

  async function sendTestEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setTestEmailBusy(true)
    setTestEmailMessage('')
    const response = await fetch('/api/admin/test-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail }),
    }).catch(() => null)
    const data = await response?.json().catch(() => ({}))
    setTestEmailMessage(response?.ok ? data.message : data?.message || 'No hubo conexión con el servidor.')
    setTestEmailBusy(false)
  }

  async function logout() {
    await fetch('/api/admin/logout', { method: 'POST' })
    window.location.assign('/admin')
  }

  return <>
    <header className="admin-header"><div><span className="eyebrow">CM · administración</span><h1>Alumnos e inscripciones</h1><p>Revisá pagos, datos y estado de seguimiento.</p></div><button className="btn light" onClick={logout}>Cerrar sesión</button></header>
    <section className="admin-summary"><b>{rows.length}</b><span>inscripciones registradas</span><button className="btn light" onClick={() => load().catch(cause => setError(cause.message))}>Actualizar</button></section>
    <form className="admin-test-email" onSubmit={sendTestEmail}><div><b>Probar envío de correo</b><small>Envía un mensaje de prueba por SMTP, sin crear una compra.</small></div><label htmlFor="admin-test-email-to">Destinatario</label><input id="admin-test-email-to" type="email" required value={testEmail} onChange={event => setTestEmail(event.target.value)}/><button className="btn dark" disabled={testEmailBusy}>{testEmailBusy ? 'Enviando…' : 'Enviar prueba'}</button>{testEmailMessage ? <p role="status" className="admin-test-email-message">{testEmailMessage}</p> : null}</form>
    {error ? <p className="admin-error" role="alert">{error}</p> : null}
    {loading ? <p>Cargando inscripciones…</p> : rows.length === 0 ? <div className="admin-empty">Todavía no hay compras. Cuando una persona ingrese su email y comience el pago, su inscripción aparecerá acá.</div> : <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Alumno / contacto</th><th>Curso</th><th>Pago</th><th>Seguimiento</th><th>Inscripción</th></tr></thead><tbody>{rows.map(row => <tr key={row.id}>
      <td><b>{row.fullName || 'Inscripción sin completar'}</b><a href={`mailto:${row.email}`}>{row.email}</a>{row.phone ? <a href={`tel:${row.phone}`}>{row.phone}</a> : null}{row.dni ? <small>DNI {row.dni}{row.cuit ? ` · CUIT/CUIL ${row.cuit}` : ''}</small> : null}{row.address ? <small>{row.address}</small> : null}{row.occupation || row.workplace ? <small>{[row.occupation, row.workplace].filter(Boolean).join(' · ')}</small> : null}{row.dniPdfName ? <a href={`/api/admin/enrollments/${row.id}/documents/dni`}>Descargar DNI PDF</a> : null}{row.photoJpgName ? <a href={`/api/admin/enrollments/${row.id}/documents/photo`}>Descargar foto JPG</a> : null}</td>
      <td>{row.courseName}</td><td><b>{new Intl.NumberFormat('es-AR', { style: 'currency', currency: row.currency, maximumFractionDigits: 0 }).format(row.amount)}</b><small className={`payment-pill ${row.paymentStatus === 'approved' ? 'is-paid' : ''}`}>{row.paymentStatus === 'approved' ? 'Aprobado' : row.paymentStatus}</small>{row.paymentId ? <small>MP #{row.paymentId}</small> : null}<small>Credenciales alumno: {row.credentialsEmailStatus === 'sent' ? 'enviadas' : row.credentialsEmailStatus === 'not_configured' ? 'falta configurar SMTP' : row.credentialsEmailStatus === 'failed' ? 'error al enviar' : 'pendientes'}</small>{row.credentialsSentAt ? <small>{new Date(row.credentialsSentAt).toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires' })}</small> : null}{row.paymentStatus === 'approved' && row.credentialsEmailStatus !== 'sent' ? <button type="button" className="btn light admin-resend" disabled={credentialsBusyId === row.id} onClick={() => resendCredentials(row.id)}>{credentialsBusyId === row.id ? 'Enviando…' : 'Enviar manualmente'}</button> : null}<small>Aviso de compra a Maira: {row.purchaseNoticeStatus === 'sent' ? 'enviado' : row.purchaseNoticeStatus === 'failed' ? 'falló' : row.purchaseNoticeStatus === 'sending' ? 'enviando' : 'pendiente'}</small>{row.paymentStatus === 'approved' && row.purchaseNoticeStatus !== 'sent' ? <button className="btn light admin-resend" onClick={() => retryNotice(row.id, 'purchase')}>Enviar aviso de compra</button> : null}</td>
      <td><select aria-label={`Seguimiento de ${row.email}`} value={row.trackingStatus} onChange={event => changeStatus(row.id, event.target.value)}>{Object.entries(trackingLabels).map(([value, label]) => <option key={value} value={value} disabled={value === 'exam_passed' || value === 'carnet_issued' && (!row.carnetUrl || !row.examPassedAt)}>{label}</option>)}</select>{row.examScore !== null ? <small>Evaluación: {row.examScore}/20 · {row.examPassedAt ? 'aprobada' : 'no aprobada'}</small> : null}{row.examPassedAt ? <><small>Aviso de aprobación a Maira: {row.examNoticeStatus === 'sent' ? 'enviado' : row.examNoticeStatus === 'failed' ? 'falló' : row.examNoticeStatus === 'sending' ? 'enviando' : 'pendiente'}</small>{row.examNoticeStatus !== 'sent' ? <button className="btn light admin-resend" onClick={() => retryNotice(row.id, 'exam')}>Enviar aviso de examen</button> : null}</> : null}{row.paymentStatus === 'approved' && row.examPassedAt ? <div className="admin-carnet-link"><label>Enlace del carnet (Google Drive/Docs)<input type="url" value={row.carnetUrl || ''} onChange={event => editCarnetUrl(row.id, event.target.value)} placeholder="https://drive.google.com/..."/></label><button className="btn light" onClick={() => saveCarnetUrl(row)}>Guardar enlace</button><small>Al guardarlo, se habilita en el campus. Verificá que el enlace permita el acceso al alumno.</small></div> : null}</td>
      <td><small>{new Date(row.createdAt).toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires' })}</small>{row.paidAt ? <small>Pago: {new Date(row.paidAt).toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires' })}</small> : null}</td>
    </tr>)}</tbody></table></div>}
  </>
}
