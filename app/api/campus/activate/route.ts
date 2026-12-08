import { createHash, timingSafeEqual } from 'node:crypto'
import { NextResponse } from 'next/server'
import { getPrisma } from '@/lib/prisma'
import { createStudentSession, studentCookieName } from '@/lib/student-auth'
import { provisionPaidEnrollment } from '@/lib/student-provisioning'

export const dynamic = 'force-dynamic'

function redirect(request: Request, path: string) {
  return NextResponse.redirect(new URL(path, request.url))
}

export async function GET(request: Request) {
  if (!process.env.SESSION_SECRET) return redirect(request, '/pago?status=failure')
  const url = new URL(request.url)
  const enrollmentId = url.searchParams.get('inscripcion') || ''
  const token = url.searchParams.get('acceso') || ''
  if (!enrollmentId || !token) return redirect(request, '/pago?status=failure')
  try {
    const prisma = getPrisma()
    const enrollment = await prisma.enrollment.findUnique({ where: { id: enrollmentId } })
    if (!enrollment || enrollment.paymentStatus !== 'approved' || !enrollment.activationTokenHash || !enrollment.activationTokenExpiresAt || enrollment.activationTokenUsedAt || enrollment.activationTokenExpiresAt < new Date()) {
      return redirect(request, '/pago?status=failure')
    }
    const expected = Buffer.from(enrollment.activationTokenHash, 'hex')
    const supplied = Buffer.from(createHash('sha256').update(token).digest('hex'), 'hex')
    if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) return redirect(request, '/pago?status=failure')

    const { student, emailSent } = await provisionPaidEnrollment(enrollment.id)
    const claim = await prisma.enrollment.updateMany({
      where: { id: enrollment.id, activationTokenUsedAt: null, activationTokenExpiresAt: { gt: new Date() } },
      data: { activationTokenUsedAt: new Date() },
    })
    if (!claim.count) return redirect(request, '/pago?status=failure')

    const response = redirect(request, `/campus?access_email=${emailSent ? 'sent' : 'not_sent'}`)
    response.cookies.set(studentCookieName, createStudentSession(student.id), {
      httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 30,
    })
    return response
  } catch (error) {
    console.error('[cm campus] account activation failed', error)
    return redirect(request, '/pago?status=failure')
  }
}
