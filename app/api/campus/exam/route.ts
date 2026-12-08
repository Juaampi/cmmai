import { NextResponse } from 'next/server'
import { getPrisma } from '@/lib/prisma'
import { getSignedInStudentId } from '@/lib/student-auth'
import { notifyOwnerOfExamApproval } from '@/lib/admin-notifications'

const answerKey = ['V', 'F', 'F', 'V', 'F', 'V', 'F', 'F', 'F', 'V', 'V', 'V', 'F', 'V', 'F', 'V', 'V', 'F', 'V', 'F']
const passingScore = 12

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const answers = body?.answers
  if (!Array.isArray(answers) || answers.length !== answerKey.length || answers.some(answer => answer !== 'V' && answer !== 'F')) {
    return NextResponse.json({ message: 'Respondé las 20 afirmaciones seleccionando V o F.' }, { status: 400 })
  }

  const score = answerKey.reduce((total, answer, index) => total + (answers[index] === answer ? 1 : 0), 0)
  const passed = score >= passingScore
  const studentId = await getSignedInStudentId()
  const enrollmentId = typeof body?.enrollmentId === 'string' ? body.enrollmentId : ''
  if (!studentId || !enrollmentId) return NextResponse.json({ message: 'Iniciá sesión para guardar tu evaluación.' }, { status: 401 })

  try {
    const prisma = getPrisma()
    const enrollment = await prisma.enrollment.findFirst({ where: { id: enrollmentId, studentId, paymentStatus: 'approved' } })
    if (!enrollment) return NextResponse.json({ message: 'No encontramos una inscripción aprobada para esta cuenta.' }, { status: 404 })
    if (!enrollment.fullName || !enrollment.dni || !enrollment.cuit || !enrollment.phone || !enrollment.address || !enrollment.occupation || !enrollment.workplace || !enrollment.dniPdfName || !enrollment.photoJpgName) {
      return NextResponse.json({ message: 'Completá todos tus datos personales y documentos de inscripción antes de rendir.' }, { status: 409 })
    }
    if (enrollment.examPassedAt) {
      return NextResponse.json({ score: enrollment.examScore ?? passingScore, total: answerKey.length, passed: true, alreadyPassed: true })
    }

    // A passing result is permanent. Guard the write so a simultaneous lower
    // score cannot overwrite a pass that was saved by another request.
    const saved = await prisma.enrollment.updateMany({
      where: { id: enrollment.id, examPassedAt: null },
      data: {
        examScore: score,
        examSubmittedAt: new Date(),
        ...(passed ? { examPassedAt: new Date(), trackingStatus: 'exam_passed' } : {}),
      },
    })
    const updated = await prisma.enrollment.findUniqueOrThrow({
      where: { id: enrollment.id },
      select: { examScore: true, examPassedAt: true, trackingStatus: true },
    })
    if (passed && saved.count > 0) {
      await notifyOwnerOfExamApproval(enrollment.id).catch(error => {
        console.error('[cm mail] owner exam notice could not be processed', error)
      })
    }
    return NextResponse.json({ score: updated.examScore, total: answerKey.length, passed: Boolean(updated.examPassedAt), examPassedAt: updated.examPassedAt, trackingStatus: updated.trackingStatus })
  } catch (error) {
    console.error('[cm campus] exam could not be saved', error)
    return NextResponse.json({ message: 'No se pudo guardar la evaluación. Intentá de nuevo.' }, { status: 503 })
  }
}
