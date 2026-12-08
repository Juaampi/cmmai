import { NextResponse } from 'next/server'
import { createHash, randomBytes } from 'node:crypto'
import { getPrisma } from '@/lib/prisma'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const courseSlug = typeof body?.courseId === 'string' ? body.courseId : ''
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (!courseSlug) return NextResponse.json({ message: 'Seleccioná una capacitación válida.' }, { status: 400 })
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ message: 'Ingresá un email válido para asociar tu inscripción y el pago.' }, { status: 400 })
  const token = process.env.MERCADOPAGO_ACCESS_TOKEN
  if (!token) return NextResponse.json({ message: 'Mercado Pago todavía no está configurado. Escribinos por WhatsApp para consultar.' }, { status: 503 })

  let course
  try {
    course = await getPrisma().course.findFirst({ where: { slug: courseSlug, isPublished: true } })
  } catch (error) {
    console.error('[cma checkout] catalog lookup failed', error)
    return NextResponse.json({ message: 'El catálogo todavía no está conectado a Neon.' }, { status: 503 })
  }
  if (!course || course.price <= 0) return NextResponse.json({ message: 'Esta capacitación no está disponible para la compra.' }, { status: 404 })

  const activationToken = randomBytes(32).toString('base64url')
  const cookie = (name: string) => {
    const value = request.headers.get('cookie')?.split(';').map(part => part.trim()).find(part => part.startsWith(`${name}=`))?.slice(name.length + 1)
    if (!value) return null
    try { return decodeURIComponent(value).slice(0, 500) } catch { return value.slice(0, 500) }
  }
  const forwardedFor = request.headers.get('x-nf-client-connection-ip') || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  const enrollment = await getPrisma().enrollment.create({
    data: {
      email, courseId: course.id, courseName: course.name, amount: course.price, currency: course.currency,
      metaFbp: cookie('_fbp'), metaFbc: cookie('_fbc'),
      metaClientIpAddress: forwardedFor?.slice(0, 100) || null,
      metaClientUserAgent: request.headers.get('user-agent')?.slice(0, 1000) || null,
      activationTokenHash: createHash('sha256').update(activationToken).digest('hex'),
      activationTokenExpiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
    },
  })
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin).replace(/\/+$/, '')
  try {
    const response = await fetch('https://api.mercadopago.com/checkout/preferences', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [{ id: course.id, title: `Curso CM · ${course.name}`, quantity: 1, currency_id: course.currency, unit_price: course.price }],
        payer: { email },
        external_reference: enrollment.id,
        notification_url: `${siteUrl}/api/mercadopago/webhook`,
        back_urls: { success: `${siteUrl}/pago?status=success&inscripcion=${enrollment.id}&acceso=${activationToken}`, pending: `${siteUrl}/pago?status=pending&inscripcion=${enrollment.id}`, failure: `${siteUrl}/pago?status=failure&inscripcion=${enrollment.id}` },
        auto_return: 'approved',
        metadata: { course_id: course.id, course_slug: course.slug, enrollment_id: enrollment.id },
      }),
    })
    const preference = await response.json().catch(() => null)
    if (!response.ok || !preference?.init_point) {
      console.error('[cma checkout] preference creation failed', response.status)
      await getPrisma().enrollment.update({ where: { id: enrollment.id }, data: { trackingStatus: 'checkout_error' } })
      return NextResponse.json({ message: 'Mercado Pago no pudo iniciar el pago. Intentá de nuevo o escribinos.' }, { status: 502 })
    }
    await getPrisma().enrollment.update({ where: { id: enrollment.id }, data: { preferenceId: preference.id } })
    return NextResponse.json({ initPoint: preference.init_point })
  } catch (error) {
    await getPrisma().enrollment.update({ where: { id: enrollment.id }, data: { trackingStatus: 'checkout_error' } }).catch(() => undefined)
    console.error('[cma checkout] Mercado Pago request failed', error)
    return NextResponse.json({ message: 'No pudimos conectar con Mercado Pago. Intentá de nuevo.' }, { status: 502 })
  }
}
