import { timingSafeEqual } from 'node:crypto'
import { NextResponse } from 'next/server'
import { adminCookieName, createAdminSession } from '@/lib/admin-auth'

export async function POST(request: Request) {
  const configuredPassword = process.env.ADMIN_PASSWORD
  const secret = process.env.SESSION_SECRET
  if (!configuredPassword || !secret) return NextResponse.json({ message: 'El acceso admin no está configurado.' }, { status: 503 })

  const body = await request.json().catch(() => null)
  const password = typeof body?.password === 'string' ? body.password : ''
  const expected = Buffer.from(configuredPassword)
  const supplied = Buffer.from(password)
  if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) {
    return NextResponse.json({ message: 'Contraseña incorrecta.' }, { status: 401 })
  }

  const response = NextResponse.json({ ok: true })
  response.cookies.set(adminCookieName, createAdminSession(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: 60 * 60 * 12,
  })
  return response
}
