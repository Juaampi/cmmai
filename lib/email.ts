import nodemailer from 'nodemailer'

function mailTransport() {
  const host = process.env.SMTP_HOST
  const user = process.env.SMTP_USER
  const pass = process.env.SMTP_PASSWORD
  if (!host || !user || !pass || !process.env.MAIL_FROM) throw new Error('SMTP mail settings are not configured')
  const port = Number(process.env.SMTP_PORT || 587)
  const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : port === 465
  return nodemailer.createTransport({ host, port, secure, auth: { user, pass }, connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 10_000 })
}

export async function sendCampusCredentials(email: string, password: string) {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/+$/, '')
  if (!siteUrl) throw new Error('NEXT_PUBLIC_SITE_URL is not configured')
  await mailTransport().sendMail({
    from: process.env.MAIL_FROM,
    to: email,
    subject: 'Tu acceso al campus de CM',
      text: `Tu compra fue confirmada.\n\nIngresá al campus: ${siteUrl}/campus\nUsuario: ${email}\nContraseña: ${password}\n\nPor seguridad, guardá estos datos y no los compartas. Al iniciar sesión, completá tus datos personales y adjuntá la documentación solicitada para acceder a los contenidos. Antes de rendir podrás volver a revisar y corregir tus datos. El carnet se habilitará después de aprobar el examen y completar la validación.`,
      html: `<p>Tu compra fue confirmada.</p><p><a href="${siteUrl}/campus">Ingresá al campus CM</a></p><p><b>Usuario:</b> ${escapeHtml(email)}<br/><b>Contraseña:</b> ${escapeHtml(password)}</p><p>Guardá estos datos y no los compartas. Al iniciar sesión, completá tus datos personales y adjuntá la documentación solicitada para acceder a los contenidos. Antes de rendir podrás volver a revisar y corregir tus datos. El carnet se habilitará después de aprobar el examen y completar la validación.</p>`,
  })
}

export async function sendExistingAccountNotice(email: string) {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/+$/, '')
  if (!siteUrl) throw new Error('NEXT_PUBLIC_SITE_URL is not configured')
  await mailTransport().sendMail({
    from: process.env.MAIL_FROM,
    to: email,
    subject: 'Tu compra ya está vinculada a tu cuenta CM',
      text: `Tu compra fue confirmada y quedó vinculada a tu cuenta existente. Ingresá con tu contraseña actual: ${siteUrl}/campus\n\nAl iniciar sesión, completá tus datos personales y adjuntá la documentación para acceder a los contenidos. Antes de rendir podrás volver a revisar y corregir tus datos.`,
      html: `<p>Tu compra fue confirmada y quedó vinculada a tu cuenta existente.</p><p><a href="${siteUrl}/campus">Ingresá al campus CM</a> con tu contraseña actual.</p><p>Al iniciar sesión, completá tus datos personales y adjuntá la documentación para acceder a los contenidos. Antes de rendir podrás volver a revisar y corregir tus datos.</p>`,
  })
}

export async function sendTestEmail(email: string) {
  await mailTransport().sendMail({
    from: process.env.MAIL_FROM,
    to: email,
    subject: 'Prueba de correo · CM Nutrición y Alimentos',
    text: 'Este es un correo de prueba del sistema de CM Nutrición y Alimentos. No se inició ninguna compra.',
    html: '<p>Este es un correo de prueba del sistema de CM Nutrición y Alimentos.</p><p>No se inició ninguna compra.</p>',
  })
}

type PurchaseNotice = {
  email: string; courseName: string; amount: number; currency: string
  paymentId: string | null; paidAt: Date | null
}

export async function sendOwnerPurchaseNotice(enrollment: PurchaseNotice) {
  const amount = new Intl.NumberFormat('es-AR', { style: 'currency', currency: enrollment.currency, maximumFractionDigits: 0 }).format(enrollment.amount)
  const paidAt = enrollment.paidAt ? enrollment.paidAt.toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires' }) : 'No informado'
  const adminUrl = `${(process.env.NEXT_PUBLIC_SITE_URL || 'https://cmnutricionyalimentos.com').replace(/\/+$/, '')}/admin`
  const to = process.env.ADMIN_NOTIFICATION_EMAIL || 'maicalvo@hotmail.es'
  await mailTransport().sendMail({
    from: process.env.MAIL_FROM, to,
    subject: `Nueva compra aprobada · ${enrollment.courseName}`,
    text: `Se aprobó una compra del curso.\n\nCurso: ${enrollment.courseName}\nImporte: ${amount}\nEmail del alumno: ${enrollment.email}\nPago Mercado Pago: ${enrollment.paymentId || 'No informado'}\nFecha: ${paidAt}\n\nVer inscripción: ${adminUrl}`,
    html: `<p>Se aprobó una compra del curso.</p><ul><li><b>Curso:</b> ${escapeHtml(enrollment.courseName)}</li><li><b>Importe:</b> ${escapeHtml(amount)}</li><li><b>Email del alumno:</b> ${escapeHtml(enrollment.email)}</li><li><b>Pago Mercado Pago:</b> ${escapeHtml(enrollment.paymentId || 'No informado')}</li><li><b>Fecha:</b> ${escapeHtml(paidAt)}</li></ul><p><a href="${adminUrl}">Ver inscripción en administración</a></p>`,
  })
}

type ExamApprovalNotice = {
  email: string; courseName: string; fullName: string; dni: string; cuit: string
  phone: string; address: string; occupation: string; workplace: string; examScore: number
  examPassedAt: Date | null
}

export async function sendOwnerExamApprovalNotice(enrollment: ExamApprovalNotice) {
  const approvedAt = enrollment.examPassedAt ? enrollment.examPassedAt.toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires' }) : 'No informado'
  const adminUrl = `${(process.env.NEXT_PUBLIC_SITE_URL || 'https://cmnutricionyalimentos.com').replace(/\/+$/, '')}/admin`
  const to = process.env.ADMIN_NOTIFICATION_EMAIL || 'maicalvo@hotmail.es'
  const details = [
    ['Alumno', enrollment.fullName], ['DNI', enrollment.dni], ['CUIT/CUIL', enrollment.cuit],
    ['Email', enrollment.email], ['Teléfono', enrollment.phone], ['Domicilio', enrollment.address],
    ['Ocupación o puesto', enrollment.occupation], ['Lugar de trabajo', enrollment.workplace],
    ['Curso', enrollment.courseName], ['Puntaje', `${enrollment.examScore}/20`], ['Aprobado', approvedAt],
  ] as const
  const listText = details.map(([label, value]) => `${label}: ${value}`).join('\n')
  const listHtml = details.map(([label, value]) => `<li><b>${escapeHtml(label)}:</b> ${escapeHtml(value)}</li>`).join('')
  await mailTransport().sendMail({
    from: process.env.MAIL_FROM, to,
    subject: `Examen aprobado · ${enrollment.fullName}`,
    text: `Un alumno aprobó la evaluación final.\n\n${listText}\n\nVer inscripción y documentos: ${adminUrl}`,
    html: `<p>Un alumno aprobó la evaluación final.</p><ul>${listHtml}</ul><p><a href="${adminUrl}">Ver inscripción y documentos en administración</a></p>`,
  })
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] || char)
}
