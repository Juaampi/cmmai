import { createHmac, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'

export const adminCookieName = 'cm_admin_session'
const sessionDurationSeconds = 60 * 60 * 12

function signature(payload: string) {
  const secret = process.env.SESSION_SECRET
  if (!secret) throw new Error('SESSION_SECRET is not configured')
  return createHmac('sha256', secret).update(payload).digest('base64url')
}

export function createAdminSession() {
  const payload = String(Date.now() + sessionDurationSeconds * 1000)
  return `${payload}.${signature(payload)}`
}

export function isValidAdminSession(value?: string) {
  if (!value) return false
  const [payload, suppliedSignature] = value.split('.')
  if (!payload || !suppliedSignature || !/^\d+$/.test(payload) || Number(payload) < Date.now()) return false
  try {
    const expected = Buffer.from(signature(payload))
    const supplied = Buffer.from(suppliedSignature)
    return supplied.length === expected.length && timingSafeEqual(supplied, expected)
  } catch {
    return false
  }
}

export async function hasAdminSession() {
  const cookieStore = await cookies()
  return isValidAdminSession(cookieStore.get(adminCookieName)?.value)
}
