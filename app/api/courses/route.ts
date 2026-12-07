import { NextResponse } from 'next/server'
import { getPrisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const courses = await getPrisma().course.findMany({
      where: { isPublished: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      select: { id: true, slug: true, name: true, shortDescription: true, price: true, currency: true },
    })
    return NextResponse.json({ courses }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('[cma courses] catalog query failed', error)
    return NextResponse.json({ message: 'No se pudo cargar el catálogo.' }, { status: 503 })
  }
}
