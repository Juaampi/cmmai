import { getPrisma } from '@/lib/prisma'
import { hashPassword, verifyPassword } from '@/lib/password'
import { sendCampusCredentials, sendExistingAccountNotice } from '@/lib/email'
import { notifyOwnerOfApprovedPurchase } from '@/lib/admin-notifications'

export function initialCampusPassword(issuedAt: Date) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/Argentina/Buenos_Aires', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(issuedAt)
  const value = Object.fromEntries(parts.map(part => [part.type, part.value]))
  return `cma${value.year}${value.month}${value.day}${value.hour}${value.minute}${value.second}`
}

export async function provisionPaidEnrollment(enrollmentId: string) {
  const prisma = getPrisma()
  const enrollment = await prisma.enrollment.findUnique({ where: { id: enrollmentId } })
  if (!enrollment || enrollment.paymentStatus !== 'approved') throw new Error('Enrollment payment is not approved')

  const issuedAt = enrollment.paidAt || enrollment.createdAt
  const generatedPassword = initialCampusPassword(issuedAt)
  let student = await prisma.student.findUnique({ where: { email: enrollment.email } })
  let passwordForEmail: string | null = null

  if (!student) {
    try {
      const passwordHash = await hashPassword(generatedPassword)
      student = await prisma.student.create({ data: { email: enrollment.email, passwordHash, passwordIssuedAt: issuedAt } })
    } catch (error) {
      // A webhook and the buyer's return can provision the same email concurrently.
      student = await prisma.student.findUnique({ where: { email: enrollment.email } })
      if (!student) throw error
    }
  }
  if (!student.passwordIssuedAt || issuedAt >= student.passwordIssuedAt) {
    const passwordHash = await hashPassword(generatedPassword)
    student = await prisma.student.update({ where: { id: student.id }, data: { passwordHash, passwordIssuedAt: issuedAt } })
    passwordForEmail = generatedPassword
  } else {
    const currentGeneratedPassword = initialCampusPassword(student.passwordIssuedAt)
    if (await verifyPassword(currentGeneratedPassword, student.passwordHash)) passwordForEmail = currentGeneratedPassword
  }

  await prisma.enrollment.update({
    where: { id: enrollment.id },
    data: { studentId: student.id, paidAt: enrollment.paidAt || issuedAt, trackingStatus: enrollment.trackingStatus === 'awaiting_payment' || enrollment.trackingStatus === 'checkout_error' || enrollment.trackingStatus === 'payment_failed' ? 'awaiting_registration' : enrollment.trackingStatus },
  })

  await notifyOwnerOfApprovedPurchase(enrollment.id).catch(error => {
    console.error('[cm mail] owner purchase notice could not be processed', error)
  })

  const latest = await prisma.enrollment.findUnique({ where: { id: enrollment.id }, select: { credentialsEmailStatus: true } })
  if (latest?.credentialsEmailStatus === 'sent') return { student, emailSent: true }
  try {
    if (passwordForEmail) await sendCampusCredentials(enrollment.email, passwordForEmail)
    else await sendExistingAccountNotice(enrollment.email)
    await prisma.enrollment.update({ where: { id: enrollment.id }, data: { credentialsEmailStatus: 'sent', credentialsSentAt: new Date() } })
    return { student, emailSent: true }
  } catch (error) {
    console.error('[cm mail] campus credentials could not be sent', error)
    const status = process.env.SMTP_HOST ? 'failed' : 'not_configured'
    await prisma.enrollment.update({ where: { id: enrollment.id }, data: { credentialsEmailStatus: status } })
    return { student, emailSent: false }
  }
}
