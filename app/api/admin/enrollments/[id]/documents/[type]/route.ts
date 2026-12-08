import { NextResponse } from 'next/server'
import { hasAdminSession } from '@/lib/admin-auth'
import { getPrisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function GET(_request: Request, { params }: { params: Promise<{ id: string; type: string }> }) {
  if (!await hasAdminSession()) return NextResponse.json({ message: 'No autorizado.' }, { status: 401 })
  const { id, type } = await params
  if (type !== 'dni' && type !== 'photo') return NextResponse.json({ message: 'Documento no encontrado.' }, { status: 404 })
  try {
    const enrollment = await getPrisma().enrollment.findUnique({ where: { id }, select: { dniPdf: true, dniPdfName: true, photoJpg: true, photoJpgName: true } })
    const bytes = type === 'dni' ? enrollment?.dniPdf : enrollment?.photoJpg
    const filename = type === 'dni' ? enrollment?.dniPdfName : enrollment?.photoJpgName
    if (!bytes || !filename) return NextResponse.json({ message: 'Documento no encontrado.' }, { status: 404 })
    const contentType = type === 'dni' ? 'application/pdf' : 'image/jpeg'
    return new NextResponse(Buffer.from(bytes), {
      headers: { 'Content-Type': contentType, 'Content-Disposition': `attachment; filename="${filename}"`, 'Cache-Control': 'private, no-store' },
    })
  } catch (error) {
    console.error('[cm admin] document download failed', error)
    return NextResponse.json({ message: 'No se pudo descargar el documento.' }, { status: 503 })
  }
}
