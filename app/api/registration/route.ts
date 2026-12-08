import { NextResponse } from 'next/server'
import { getPrisma } from '@/lib/prisma'
import { getSignedInStudentId } from '@/lib/student-auth'

export async function POST(request: Request) {
  const studentId = await getSignedInStudentId()
  if (!studentId) return NextResponse.json({ message: 'Iniciá sesión desde el enlace de confirmación del pago y volvé a intentar.' }, { status: 401 })
  const body = await request.formData().catch(() => null)
  if (!body) return NextResponse.json({ message: 'No se pudo leer el formulario.' }, { status: 400 })
  const text = (key: string) => { const value = body.get(key); return typeof value === 'string' ? value.trim() : '' }
  const id = text('enrollmentId')
  const email = text('email').toLowerCase()
  const fullName = text('fullName')
  const dni = text('dni')
  const cuit = text('cuit')
  const phone = text('phone')
  const address = text('address')
  const occupation = text('occupation')
  const workplace = text('workplace')
  const dniFile = body.get('dniPdf')
  const photoFile = body.get('photoJpg')
  if (!id || !email || !fullName || !dni || !phone || !address || !occupation || !workplace) {
    return NextResponse.json({ message: 'Completá todos los datos obligatorios.' }, { status: 400 })
  }
  if (!(dniFile instanceof File) || dniFile.type !== 'application/pdf' || dniFile.size === 0 || dniFile.size > 2 * 1024 * 1024) {
    return NextResponse.json({ message: 'Adjuntá el DNI frente y dorso unificado en PDF (máximo 2 MB).' }, { status: 400 })
  }
  if (!(photoFile instanceof File) || photoFile.type !== 'image/jpeg' || photoFile.size === 0 || photoFile.size > 2 * 1024 * 1024) {
    return NextResponse.json({ message: 'Adjuntá una foto carnet en JPG (máximo 2 MB).' }, { status: 400 })
  }
  const dniPdf = new Uint8Array(await dniFile.arrayBuffer())
  const photoJpg = new Uint8Array(await photoFile.arrayBuffer())
  if (new TextDecoder().decode(dniPdf.slice(0, 5)) !== '%PDF-' || photoJpg[0] !== 0xff || photoJpg[1] !== 0xd8 || photoJpg[2] !== 0xff) {
    return NextResponse.json({ message: 'Revisá que los archivos sean un PDF y una imagen JPG válidos.' }, { status: 400 })
  }

  try {
    const enrollment = await getPrisma().enrollment.findUnique({ where: { id } })
    if (!enrollment || enrollment.email !== email) return NextResponse.json({ message: 'No encontramos una inscripción con ese email.' }, { status: 404 })
    if (enrollment.paymentStatus !== 'approved') return NextResponse.json({ message: 'Todavía estamos confirmando el pago. Probá de nuevo en unos minutos.' }, { status: 409 })
    const prisma = getPrisma()
    const student = await prisma.student.findUnique({ where: { id: studentId } })
    if (!student || student.email !== email || enrollment.studentId !== student.id) {
      return NextResponse.json({ message: 'Esta inscripción no pertenece a la cuenta activa.' }, { status: 403 })
    }
    await prisma.$transaction(async transaction => {
      await transaction.student.update({ where: { id: student.id }, data: { fullName, dni, cuit: cuit || null, phone, address, occupation, workplace } })
      await transaction.enrollment.update({
        where: { id },
        data: {
          studentId: student.id, fullName, dni, cuit: cuit || null, phone, address, occupation, workplace,
          dniPdf, dniPdfName: dniFile.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120),
          photoJpg, photoJpgName: photoFile.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120),
          trackingStatus: 'registered',
        },
      })
    })
    return NextResponse.json({ ok: true, email: student.email })
  } catch (error) {
    console.error('[cm registration] could not save student details', error)
    return NextResponse.json({ message: 'No se pudieron guardar los datos. Intentá de nuevo.' }, { status: 503 })
  }
}
