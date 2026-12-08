import { NextResponse } from 'next/server'
import { getPrisma } from '@/lib/prisma'
import { getSignedInStudentId } from '@/lib/student-auth'

export async function GET() {
  const studentId = await getSignedInStudentId()
  if (!studentId) return NextResponse.json({ authenticated: false })
  try {
    const prisma = getPrisma()
    const student = await prisma.student.findUnique({ where: { id: studentId }, select: { fullName: true, email: true } })
    if (!student) return NextResponse.json({ authenticated: false })
    const enrollments = await prisma.enrollment.findMany({
      where: { studentId, paymentStatus: 'approved' },
      select: { id: true, courseName: true, trackingStatus: true, carnetUrl: true, fullName: true, dniPdfName: true, photoJpgName: true, examScore: true, examSubmittedAt: true, examPassedAt: true },
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json({
      authenticated: true,
      student,
      enrollments: enrollments.map(enrollment => ({
        id: enrollment.id,
        courseName: enrollment.courseName,
        trackingStatus: enrollment.trackingStatus,
        carnetUrl: enrollment.trackingStatus === 'carnet_issued' ? enrollment.carnetUrl : null,
        profileComplete: Boolean(enrollment.fullName && enrollment.dniPdfName && enrollment.photoJpgName),
        examScore: enrollment.examScore,
        examSubmittedAt: enrollment.examSubmittedAt,
        examPassedAt: enrollment.examPassedAt,
      })),
    })
  } catch {
    return NextResponse.json({ authenticated: false })
  }
}
