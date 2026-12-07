import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()
const course = {
    slug: 'manipulacion-alimentos',
    name: 'Manipulación segura de alimentos',
    shortDescription: 'Capacitación online con material, foro de consultas y evaluación.',
    price: 29900,
    currency: 'ARS',
    isPublished: true,
    isFeatured: true,
    sortOrder: 1,
    contentPath: '/campus/manipulacion-alimentos',
}

try {
  await prisma.course.upsert({ where: { slug: course.slug }, create: course, update: {} })
  // Migra el precio anterior solo si sigue intacto; conserva cualquier precio editado en Neon.
  await prisma.course.updateMany({
    where: { slug: course.slug, price: 39900 },
    data: { price: course.price },
  })
  // Oculta el producto secundario del catálogo anterior, si ya existe en la base.
  await prisma.course.updateMany({ where: { slug: 'inocuidad-bpm' }, data: { isPublished: false } })
  console.info('CM: curso de Manipulación de Alimentos listo.')
} finally {
  await prisma.$disconnect()
}
