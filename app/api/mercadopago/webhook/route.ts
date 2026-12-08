import { NextResponse } from 'next/server'
import { getPrisma } from '@/lib/prisma'
import { provisionPaidEnrollment } from '@/lib/student-provisioning'
import { sendMetaPurchaseEvent } from '@/lib/meta-conversions'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const url = new URL(request.url)
  const notification = await request.json().catch(() => null)
  const bodyPaymentId = typeof notification?.data?.id === 'string' || typeof notification?.data?.id === 'number' ? String(notification.data.id) : ''
  const paymentId = url.searchParams.get('data.id') || url.searchParams.get('id') || bodyPaymentId
  if (!paymentId || !/^\d+$/.test(paymentId)) return NextResponse.json({ received: true })

  const token = process.env.MERCADOPAGO_ACCESS_TOKEN
  if (!token) return NextResponse.json({ message: 'Payment provider is not configured.' }, { status: 503 })

  try {
    const response = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    })
    if (!response.ok) return NextResponse.json({ message: 'Could not verify payment.' }, { status: 502 })
    const payment = await response.json()
    const enrollmentId = typeof payment.external_reference === 'string' ? payment.external_reference : ''
    if (!enrollmentId) return NextResponse.json({ received: true })

    const enrollment = await getPrisma().enrollment.findUnique({ where: { id: enrollmentId } })
    if (!enrollment) return NextResponse.json({ received: true })
    if (Number(payment.transaction_amount) !== enrollment.amount || payment.currency_id !== enrollment.currency) {
      console.error('[cm webhook] payment amount/currency mismatch', paymentId, enrollmentId)
      return NextResponse.json({ message: 'Payment does not match enrollment.' }, { status: 409 })
    }

    const paymentStatus = String(payment.status || 'pending')
    const updatedEnrollment = await getPrisma().enrollment.update({
      where: { id: enrollment.id },
      data: {
        paymentId: String(payment.id),
        paymentStatus,
        ...(paymentStatus === 'approved' ? {
          ...(['awaiting_payment', 'checkout_error', 'payment_failed'].includes(enrollment.trackingStatus) ? { trackingStatus: 'awaiting_registration' } : {}),
          paidAt: enrollment.paidAt || new Date(payment.date_approved || Date.now()),
          activationTokenExpiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
        } : ['rejected', 'cancelled'].includes(paymentStatus) && enrollment.trackingStatus === 'awaiting_payment' ? { trackingStatus: 'payment_failed' } : {}),
      },
    })
    if (paymentStatus === 'approved') {
      await provisionPaidEnrollment(enrollment.id)
      await sendMetaPurchaseEvent(updatedEnrollment)
    }
    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('[cm webhook] payment notification failed', error)
    return NextResponse.json({ message: 'Could not process payment notification.' }, { status: 500 })
  }
}
