import { NextResponse } from 'next/server'
import { getPrisma } from '@/lib/prisma'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const courseSlug = typeof body?.courseId === 'string' ? body.courseId : ''
  if (!courseSlug) return NextResponse.json({ message: 'Seleccioná una capacitación válida.' }, { status: 400 })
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

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin
  try {
    const response = await fetch('https://api.mercadopago.com/checkout/preferences', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [{ id: course.id, title: `Curso CMA · ${course.name}`, quantity: 1, currency_id: course.currency, unit_price: course.price }],
        back_urls: { success: `${siteUrl}/pago?status=success`, pending: `${siteUrl}/pago?status=pending`, failure: `${siteUrl}/pago?status=failure` },
        auto_return: 'approved',
        metadata: { course_id: course.id, course_slug: course.slug },
      }),
    })
    const preference = await response.json().catch(() => null)
    if (!response.ok || !preference?.init_point) {
      console.error('[cma checkout] preference creation failed', response.status)
      return NextResponse.json({ message: 'Mercado Pago no pudo iniciar el pago. Intentá de nuevo o escribinos.' }, { status: 502 })
    }
    return NextResponse.json({ initPoint: preference.init_point })
  } catch (error) {
    console.error('[cma checkout] Mercado Pago request failed', error)
    return NextResponse.json({ message: 'No pudimos conectar con Mercado Pago. Intentá de nuevo.' }, { status: 502 })
  }
}
