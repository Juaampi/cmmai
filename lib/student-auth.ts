import { createHmac, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'

export const studentCookieName = 'cm_student_session'

function sign(payload: string) {
  const secret = process.env.SESSION_SECRET
  if (!secret) throw new Error('SESSION_SECRET is not configured')
  return createHmac('sha256', secret).update(`student:${payload}`).digest('base64url')
}

export function createStudentSession(studentId: string) {
  const expiresAt = Date.now() + 60 * 60 * 24 * 30 * 1000
  const payload = `${studentId}.${expiresAt}`
  return `${payload}.${sign(payload)}`
}

export function getStudentIdFromSession(value?: string) {
  if (!value) return null
  const [studentId, expiration, suppliedSignature] = value.split('.')
  if (!studentId || !expiration || !suppliedSignature || !/^\d+$/.test(expiration) || Number(expiration) < Date.now()) return null
  const payload = `${studentId}.${expiration}`
  try {
    const expected = Buffer.from(sign(payload))
    const supplied = Buffer.from(suppliedSignature)
    return supplied.length === expected.length && timingSafeEqual(supplied, expected) ? studentId : null
  } catch {
    return null
  }
}

export async function getSignedInStudentId() {
  const cookieStore = await cookies()
  return getStudentIdFromSession(cookieStore.get(studentCookieName)?.value)
}
