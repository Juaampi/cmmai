import { NextResponse } from 'next/server'
import { getPrisma } from '@/lib/prisma'
import { verifyPassword } from '@/lib/password'
import { createStudentSession, studentCookieName } from '@/lib/student-auth'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body?.password === 'string' ? body.password : ''
  if (!email || !password) return NextResponse.json({ message: 'Ingresá tu email y contraseña.' }, { status: 400 })
  try {
    const student = await getPrisma().student.findUnique({ where: { email } })
    if (!student || !await verifyPassword(password, student.passwordHash)) return NextResponse.json({ message: 'Email o contraseña incorrectos.' }, { status: 401 })
    const enrollments = await getPrisma().enrollment.findMany({
      where: { studentId: student.id, paymentStatus: 'approved' },
      select: { id: true, courseName: true, trackingStatus: true, carnetUrl: true, fullName: true, dni: true, cuit: true, phone: true, address: true, occupation: true, workplace: true, dniPdfName: true, photoJpgName: true, examScore: true, examSubmittedAt: true, examPassedAt: true },
      orderBy: { createdAt: 'desc' },
    })
    const response = NextResponse.json({
      ok: true,
      fullName: student.fullName,
      enrollments: enrollments.map(enrollment => ({
        id: enrollment.id,
        courseName: enrollment.courseName,
        trackingStatus: enrollment.trackingStatus,
        carnetUrl: enrollment.trackingStatus === 'carnet_issued' ? enrollment.carnetUrl : null,
        profileComplete: Boolean(enrollment.fullName && enrollment.dni && enrollment.cuit && enrollment.phone && enrollment.address && enrollment.occupation && enrollment.workplace && enrollment.dniPdfName && enrollment.photoJpgName),
        examScore: enrollment.examScore,
        examSubmittedAt: enrollment.examSubmittedAt,
        examPassedAt: enrollment.examPassedAt,
      })),
    })
    response.cookies.set(studentCookieName, createStudentSession(student.id), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 30 })
    return response
  } catch (error) {
    console.error('[cm campus] login failed', error)
    return NextResponse.json({ message: 'No se pudo iniciar sesión. Intentá de nuevo.' }, { status: 503 })
  }
}
