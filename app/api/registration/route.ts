import { NextResponse } from 'next/server'
import { getPrisma } from '@/lib/prisma'
import { getSignedInStudentId } from '@/lib/student-auth'

export async function GET(request: Request) {
  const studentId = await getSignedInStudentId()
  if (!studentId) return NextResponse.json({ message: 'Iniciá sesión para completar tus datos.' }, { status: 401 })
  const enrollmentId = new URL(request.url).searchParams.get('inscripcion') || ''
  if (!enrollmentId) return NextResponse.json({ message: 'No encontramos la inscripción.' }, { status: 400 })

  try {
    const enrollment = await getPrisma().enrollment.findFirst({
      where: { id: enrollmentId, studentId, paymentStatus: 'approved' },
      select: {
        id: true, email: true, fullName: true, dni: true, cuit: true, phone: true,
        address: true, occupation: true, workplace: true, dniPdfName: true, photoJpgName: true,
      },
    })
    if (!enrollment) return NextResponse.json({ message: 'No encontramos una inscripción aprobada para esta cuenta.' }, { status: 404 })
    return NextResponse.json({
      profile: {
        email: enrollment.email,
        fullName: enrollment.fullName || '',
        dni: enrollment.dni || '',
        cuit: enrollment.cuit || '',
        phone: enrollment.phone || '',
        address: enrollment.address || '',
        occupation: enrollment.occupation || '',
        workplace: enrollment.workplace || '',
      },
      dniPdfName: enrollment.dniPdfName,
      photoJpgName: enrollment.photoJpgName,
    })
  } catch (error) {
    console.error('[cm registration] could not load student details', error)
    return NextResponse.json({ message: 'No se pudieron cargar tus datos. Intentá de nuevo.' }, { status: 503 })
  }
}

export async function POST(request: Request) {
  const studentId = await getSignedInStudentId()
  if (!studentId) return NextResponse.json({ message: 'Iniciá sesión desde el enlace del email y volvé a intentar.' }, { status: 401 })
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
  const dniValue = body.get('dniPdf')
  const photoValue = body.get('photoJpg')
  const dniFile = dniValue instanceof File && dniValue.size > 0 ? dniValue : null
  const photoFile = photoValue instanceof File && photoValue.size > 0 ? photoValue : null
  if (!id || !email || !fullName || !dni || !cuit || !phone || !address || !occupation || !workplace) {
    return NextResponse.json({ message: 'Completá todos los datos obligatorios, incluido CUIT/CUIL.' }, { status: 400 })
  }
  const normalizedDni = dni.replace(/\D/g, '')
  const normalizedCuit = cuit.replace(/\D/g, '')
  if (!/^\d{7,8}$/.test(normalizedDni)) return NextResponse.json({ message: 'Ingresá un DNI válido de 7 u 8 dígitos.' }, { status: 400 })
  if (!/^\d{11}$/.test(normalizedCuit)) return NextResponse.json({ message: 'Ingresá un CUIT/CUIL válido de 11 dígitos.' }, { status: 400 })

  try {
    const prisma = getPrisma()
    const enrollment = await prisma.enrollment.findFirst({
      where: { id, studentId, paymentStatus: 'approved', email },
      select: { id: true, email: true, dniPdfName: true, photoJpgName: true },
    })
    if (!enrollment) return NextResponse.json({ message: 'No encontramos una inscripción aprobada para esta cuenta.' }, { status: 404 })

    if (dniFile && (dniFile.type !== 'application/pdf' || dniFile.size > 2 * 1024 * 1024)) {
      return NextResponse.json({ message: 'El DNI debe ser un PDF de hasta 2 MB.' }, { status: 400 })
    }
    if (photoFile && (photoFile.type !== 'image/jpeg' || photoFile.size > 2 * 1024 * 1024)) {
      return NextResponse.json({ message: 'La foto carnet debe ser JPG de hasta 2 MB.' }, { status: 400 })
    }
    if (!dniFile && !enrollment.dniPdfName) return NextResponse.json({ message: 'Adjuntá el DNI frente y dorso unificado en PDF (máximo 2 MB).' }, { status: 400 })
    if (!photoFile && !enrollment.photoJpgName) return NextResponse.json({ message: 'Adjuntá una foto carnet en JPG (máximo 2 MB).' }, { status: 400 })

    const dniPdf = dniFile ? new Uint8Array(await dniFile.arrayBuffer()) : undefined
    const photoJpg = photoFile ? new Uint8Array(await photoFile.arrayBuffer()) : undefined
    if (dniPdf && new TextDecoder().decode(dniPdf.slice(0, 5)) !== '%PDF-') {
      return NextResponse.json({ message: 'Revisá que el archivo de DNI sea un PDF válido.' }, { status: 400 })
    }
    if (photoJpg && (photoJpg[0] !== 0xff || photoJpg[1] !== 0xd8 || photoJpg[2] !== 0xff)) {
      return NextResponse.json({ message: 'Revisá que la foto sea una imagen JPG válida.' }, { status: 400 })
    }

    const student = await prisma.student.findUnique({ where: { id: studentId }, select: { id: true, email: true } })
    if (!student || student.email !== email) return NextResponse.json({ message: 'Esta inscripción no pertenece a la cuenta activa.' }, { status: 403 })
    await prisma.$transaction(async transaction => {
      await transaction.student.update({ where: { id: student.id }, data: { fullName, dni: normalizedDni, cuit: normalizedCuit, phone, address, occupation, workplace } })
      await transaction.enrollment.update({
        where: { id },
        data: {
          fullName, dni: normalizedDni, cuit: normalizedCuit, phone, address, occupation, workplace,
          ...(dniPdf ? { dniPdf, dniPdfName: dniFile!.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) } : {}),
          ...(photoJpg ? { photoJpg, photoJpgName: photoFile!.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) } : {}),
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
