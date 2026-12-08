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
    text: `Tu compra fue confirmada.\n\nIngresá al campus: ${siteUrl}/campus\nUsuario: ${email}\nContraseña: ${password}\n\nPor seguridad, guardá estos datos y no los compartas. Al comenzar recibirás un certificado de inicio de curso. El carnet se habilitará después de aprobar el examen y completar la validación.`,
    html: `<p>Tu compra fue confirmada.</p><p><a href="${siteUrl}/campus">Ingresá al campus CM</a></p><p><b>Usuario:</b> ${escapeHtml(email)}<br/><b>Contraseña:</b> ${escapeHtml(password)}</p><p>Guardá estos datos y no los compartas. Al comenzar recibirás un certificado de inicio de curso. El carnet se habilitará después de aprobar el examen y completar la validación.</p>`,
  })
}

export async function sendExistingAccountNotice(email: string) {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/+$/, '')
  if (!siteUrl) throw new Error('NEXT_PUBLIC_SITE_URL is not configured')
  await mailTransport().sendMail({
    from: process.env.MAIL_FROM,
    to: email,
    subject: 'Tu compra ya está vinculada a tu cuenta CM',
    text: `Tu compra fue confirmada y quedó vinculada a tu cuenta existente. Ingresá con tu contraseña actual: ${siteUrl}/campus`,
    html: `<p>Tu compra fue confirmada y quedó vinculada a tu cuenta existente.</p><p><a href="${siteUrl}/campus">Ingresá al campus CM</a> con tu contraseña actual.</p>`,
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

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] || char)
}
