import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()
const courses = [
  {
    slug: 'manipulacion-alimentos',
    name: 'Manipulación segura de alimentos',
    shortDescription: 'Capacitación online con material, foro de consultas y evaluación.',
    price: 39900,
    currency: 'ARS',
    isPublished: true,
    isFeatured: true,
    sortOrder: 1,
    contentPath: '/campus/manipulacion-alimentos',
  },
  {
    slug: 'inocuidad-bpm',
    name: 'Inocuidad y buenas prácticas',
    shortDescription: 'Curso de prueba para conocer la experiencia de capacitación CMA.',
    price: 44900,
    currency: 'ARS',
    isPublished: true,
    isFeatured: false,
    sortOrder: 2,
    contentPath: '/campus/inocuidad-bpm',
  },
]

try {
  for (const course of courses) {
    await prisma.course.upsert({ where: { slug: course.slug }, create: course, update: {} })
  }
  console.info(`CMA: ${courses.length} cursos de prueba listos.`)
} finally {
  await prisma.$disconnect()
}
