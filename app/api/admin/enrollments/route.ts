import { NextResponse } from 'next/server'
import { hasAdminSession } from '@/lib/admin-auth'
import { getPrisma } from '@/lib/prisma'
import { provisionPaidEnrollment } from '@/lib/student-provisioning'
import { notifyOwnerOfApprovedPurchase, notifyOwnerOfExamApproval } from '@/lib/admin-notifications'

export const dynamic = 'force-dynamic'

export async function GET() {
  if (!await hasAdminSession()) return NextResponse.json({ message: 'No autorizado.' }, { status: 401 })
  try {
    const enrollments = await getPrisma().enrollment.findMany({
      orderBy: { createdAt: 'desc' }, take: 500,
      select: { id: true, email: true, courseName: true, amount: true, currency: true, paymentStatus: true, trackingStatus: true, credentialsEmailStatus: true, credentialsSentAt: true, purchaseNoticeStatus: true, purchaseNoticeSentAt: true, examNoticeStatus: true, examNoticeSentAt: true, examScore: true, examSubmittedAt: true, examPassedAt: true, carnetUrl: true, paymentId: true, fullName: true, dni: true, cuit: true, phone: true, address: true, occupation: true, workplace: true, dniPdfName: true, photoJpgName: true, paidAt: true, createdAt: true },
    })
    return NextResponse.json({ enrollments })
  } catch (error) {
    console.error('[cm admin] could not load enrollments', error)
    return NextResponse.json({ message: 'No se pudieron cargar las inscripciones.' }, { status: 503 })
  }
}

export async function PATCH(request: Request) {
  if (!await hasAdminSession()) return NextResponse.json({ message: 'No autorizado.' }, { status: 401 })
  const body = await request.json().catch(() => null)
  const id = typeof body?.id === 'string' ? body.id : ''
  const trackingStatus = typeof body?.trackingStatus === 'string' ? body.trackingStatus : ''
  const carnetUrlInput = typeof body?.carnetUrl === 'string' ? body.carnetUrl.trim() : undefined
  const resendCredentials = body?.resendCredentials === true
  const retryNotice = body?.retryNotice === 'purchase' || body?.retryNotice === 'exam' ? body.retryNotice : ''
  const allowed = ['awaiting_payment', 'checkout_error', 'payment_failed', 'awaiting_registration', 'registered', 'contacted', 'course_started', 'exam_passed', 'carnet_issued', 'cancelled']
  if (!id || (!resendCredentials && !retryNotice && carnetUrlInput === undefined && !allowed.includes(trackingStatus))) return NextResponse.json({ message: 'Estado o inscripción inválidos.' }, { status: 400 })
  try {
    const prisma = getPrisma()
    if (retryNotice) {
      const currentEnrollment = await prisma.enrollment.findUnique({ where: { id }, select: { paymentStatus: true, examPassedAt: true } })
      if (!currentEnrollment || currentEnrollment.paymentStatus !== 'approved') return NextResponse.json({ message: 'Solo se pueden enviar avisos para una compra aprobada.' }, { status: 409 })
      if (retryNotice === 'exam' && !currentEnrollment.examPassedAt) return NextResponse.json({ message: 'El alumno todavía no aprobó el examen.' }, { status: 409 })
      if (retryNotice === 'purchase') await notifyOwnerOfApprovedPurchase(id)
      else await notifyOwnerOfExamApproval(id)
      const enrollment = await prisma.enrollment.findUnique({
        where: { id },
        select: { id: true, email: true, courseName: true, amount: true, currency: true, paymentStatus: true, trackingStatus: true, credentialsEmailStatus: true, credentialsSentAt: true, purchaseNoticeStatus: true, purchaseNoticeSentAt: true, examNoticeStatus: true, examNoticeSentAt: true, examScore: true, examSubmittedAt: true, examPassedAt: true, carnetUrl: true, paymentId: true, fullName: true, dni: true, cuit: true, phone: true, address: true, occupation: true, workplace: true, dniPdfName: true, photoJpgName: true, paidAt: true, createdAt: true },
      })
      return NextResponse.json({ enrollment })
    }
    if (resendCredentials) {
      const currentEnrollment = await prisma.enrollment.findUnique({ where: { id }, select: { paymentStatus: true } })
      if (!currentEnrollment || currentEnrollment.paymentStatus !== 'approved') return NextResponse.json({ message: 'Solo se pueden enviar credenciales para una compra aprobada.' }, { status: 409 })
      const result = await provisionPaidEnrollment(id)
      const enrollment = await prisma.enrollment.findUnique({
        where: { id },
        select: { id: true, email: true, courseName: true, amount: true, currency: true, paymentStatus: true, trackingStatus: true, credentialsEmailStatus: true, credentialsSentAt: true, purchaseNoticeStatus: true, purchaseNoticeSentAt: true, examNoticeStatus: true, examNoticeSentAt: true, examScore: true, examSubmittedAt: true, examPassedAt: true, carnetUrl: true, paymentId: true, fullName: true, dni: true, cuit: true, phone: true, address: true, occupation: true, workplace: true, dniPdfName: true, photoJpgName: true, paidAt: true, createdAt: true },
      })
      return NextResponse.json({ enrollment, emailSent: result.emailSent })
    }
    const current = await prisma.enrollment.findUnique({ where: { id }, select: { trackingStatus: true, paymentStatus: true, examPassedAt: true, carnetUrl: true } })
    if (!current) return NextResponse.json({ message: 'No encontramos esa inscripción.' }, { status: 404 })
    let data: { trackingStatus?: string; carnetUrl?: string | null } = {}
    if (carnetUrlInput !== undefined) {
      if (carnetUrlInput) {
        let parsed: URL
        try { parsed = new URL(carnetUrlInput) } catch { return NextResponse.json({ message: 'Pegá un enlace válido de Google Drive o Docs.' }, { status: 400 }) }
        if (parsed.protocol !== 'https:' || !['drive.google.com', 'docs.google.com'].includes(parsed.hostname)) {
          return NextResponse.json({ message: 'El carnet debe tener un enlace HTTPS de Google Drive o Docs.' }, { status: 400 })
        }
        if (current.paymentStatus !== 'approved' || !current.examPassedAt) {
          return NextResponse.json({ message: 'Necesitás un pago aprobado y marcar el examen como aprobado para cargar el carnet.' }, { status: 409 })
        }
        data = { carnetUrl: parsed.toString(), trackingStatus: 'carnet_issued' }
      } else {
        data = { carnetUrl: null, ...(current.trackingStatus === 'carnet_issued' ? { trackingStatus: 'exam_passed' } : {}) }
      }
    } else {
      if (['exam_passed', 'carnet_issued'].includes(trackingStatus) && current.paymentStatus !== 'approved') {
        return NextResponse.json({ message: 'Solo podés registrar un examen para una inscripción con pago aprobado.' }, { status: 409 })
      }
      if (trackingStatus === 'exam_passed' && !current.examPassedAt) {
        return NextResponse.json({ message: 'El estado aprobado se actualiza al superar la evaluación autocorregible.' }, { status: 409 })
      }
      if (trackingStatus === 'carnet_issued' && !current.examPassedAt) {
        return NextResponse.json({ message: 'El alumno todavía no aprobó la evaluación.' }, { status: 409 })
      }
      if (trackingStatus === 'carnet_issued' && !current.carnetUrl) {
        return NextResponse.json({ message: 'Cargá primero el enlace del carnet para marcarlo como emitido.' }, { status: 409 })
      }
      data = { trackingStatus }
    }
    const enrollment = await prisma.enrollment.update({
      where: { id }, data,
      select: { id: true, email: true, courseName: true, amount: true, currency: true, paymentStatus: true, trackingStatus: true, credentialsEmailStatus: true, credentialsSentAt: true, purchaseNoticeStatus: true, purchaseNoticeSentAt: true, examNoticeStatus: true, examNoticeSentAt: true, examScore: true, examSubmittedAt: true, examPassedAt: true, carnetUrl: true, paymentId: true, fullName: true, dni: true, cuit: true, phone: true, address: true, occupation: true, workplace: true, dniPdfName: true, photoJpgName: true, paidAt: true, createdAt: true },
    })
    return NextResponse.json({ enrollment })
  } catch (error) {
    console.error('[cm admin] could not update enrollment', error)
    return NextResponse.json({ message: 'No se pudo actualizar el seguimiento.' }, { status: 404 })
  }
}
