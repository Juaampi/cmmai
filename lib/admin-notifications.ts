import { getPrisma } from '@/lib/prisma'
import { sendOwnerExamApprovalNotice, sendOwnerPurchaseNotice } from '@/lib/email'

const staleSendingMinutes = 10

export async function notifyOwnerOfApprovedPurchase(enrollmentId: string) {
  const prisma = getPrisma()
  const staleBefore = new Date(Date.now() - staleSendingMinutes * 60_000)
  const claim = await prisma.enrollment.updateMany({
    where: {
      id: enrollmentId,
      paymentStatus: 'approved',
      OR: [
        { purchaseNoticeStatus: { in: ['pending', 'failed'] } },
        { purchaseNoticeStatus: 'sending', purchaseNoticeAttemptedAt: { lt: staleBefore } },
      ],
    },
    data: { purchaseNoticeStatus: 'sending', purchaseNoticeAttemptedAt: new Date() },
  })
  if (!claim.count) return

  try {
    const enrollment = await prisma.enrollment.findUniqueOrThrow({
      where: { id: enrollmentId },
      select: { email: true, courseName: true, amount: true, currency: true, paymentId: true, paidAt: true },
    })
    await sendOwnerPurchaseNotice(enrollment)
    await prisma.enrollment.update({ where: { id: enrollmentId }, data: { purchaseNoticeStatus: 'sent', purchaseNoticeSentAt: new Date() } })
  } catch (error) {
    console.error('[cm mail] owner purchase notice failed', error)
    await prisma.enrollment.update({ where: { id: enrollmentId }, data: { purchaseNoticeStatus: 'failed' } }).catch(() => undefined)
  }
}

export async function notifyOwnerOfExamApproval(enrollmentId: string) {
  const prisma = getPrisma()
  const staleBefore = new Date(Date.now() - staleSendingMinutes * 60_000)
  const claim = await prisma.enrollment.updateMany({
    where: {
      id: enrollmentId,
      paymentStatus: 'approved',
      examPassedAt: { not: null },
      OR: [
        { examNoticeStatus: { in: ['pending', 'failed'] } },
        { examNoticeStatus: 'sending', examNoticeAttemptedAt: { lt: staleBefore } },
      ],
    },
    data: { examNoticeStatus: 'sending', examNoticeAttemptedAt: new Date() },
  })
  if (!claim.count) return

  try {
    const enrollment = await prisma.enrollment.findUniqueOrThrow({
      where: { id: enrollmentId },
      select: {
        email: true, courseName: true, fullName: true, dni: true, cuit: true, phone: true,
        address: true, occupation: true, workplace: true, examScore: true, examPassedAt: true,
      },
    })
    const { fullName, dni, cuit, phone, address, occupation, workplace, examScore } = enrollment
    if (!fullName || !dni || !cuit || !phone || !address || !occupation || !workplace || examScore === null) {
      throw new Error('Student profile is incomplete for exam approval notice')
    }
    await sendOwnerExamApprovalNotice({
      email: enrollment.email, courseName: enrollment.courseName, fullName, dni, cuit, phone,
      address, occupation, workplace, examScore, examPassedAt: enrollment.examPassedAt,
    })
    await prisma.enrollment.update({ where: { id: enrollmentId }, data: { examNoticeStatus: 'sent', examNoticeSentAt: new Date() } })
  } catch (error) {
    console.error('[cm mail] owner exam notice failed', error)
    await prisma.enrollment.update({ where: { id: enrollmentId }, data: { examNoticeStatus: 'failed' } }).catch(() => undefined)
  }
}
