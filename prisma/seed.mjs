import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()
const course = {
    slug: 'manipulacion-alimentos',
    name: 'Manipulación segura de alimentos',
    shortDescription: 'Capacitación online con material, foro de consultas y evaluación.',
    price: 39900,
    currency: 'ARS',
    isPublished: true,
    isFeatured: true,
    sortOrder: 1,
    contentPath: '/campus/manipulacion-alimentos',
}

try {
  await prisma.course.upsert({ where: { slug: course.slug }, create: course, update: {} })
  // Oculta el producto secundario del catálogo anterior, si ya existe en la base.
  await prisma.course.updateMany({ where: { slug: 'inocuidad-bpm' }, data: { isPublished: false } })
  console.info('CMA: curso de Manipulación de Alimentos listo.')
} finally {
  await prisma.$disconnect()
}
