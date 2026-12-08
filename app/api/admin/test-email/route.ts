import { NextResponse } from 'next/server'
import { hasAdminSession } from '@/lib/admin-auth'
import { sendTestEmail } from '@/lib/email'

export async function POST(request: Request) {
  if (!await hasAdminSession()) return NextResponse.json({ message: 'No autorizado.' }, { status: 401 })

  const body = await request.json().catch(() => null)
  const email = typeof body?.email === 'string' ? body.email.trim() : ''
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ message: 'Ingresá una dirección de correo válida.' }, { status: 400 })
  }

  try {
    await sendTestEmail(email)
    return NextResponse.json({ message: `Correo de prueba enviado a ${email}.` })
  } catch (error) {
    console.error('[cm admin] test email failed', error)
    return NextResponse.json({ message: 'No se pudo enviar. Revisá Email Sending, el token SMTP y el remitente en Netlify.' }, { status: 503 })
  }
}
