import { getPrisma } from '@/lib/prisma'

export const sampleCourses = [
  { id: 'manipulacion-alimentos', slug: 'manipulacion-alimentos', name: 'Manipulación segura de alimentos', shortDescription: 'Capacitación online con material, foro de consultas y evaluación.', price: 39900, currency: 'ARS', isPublished: true, isFeatured: true, sortOrder: 1, contentPath: '/campus/manipulacion-alimentos' },
  { id: 'inocuidad-bpm', slug: 'inocuidad-bpm', name: 'Inocuidad y buenas prácticas', shortDescription: 'Curso de prueba para conocer la experiencia de capacitación CMA.', price: 44900, currency: 'ARS', isPublished: true, isFeatured: false, sortOrder: 2, contentPath: '/campus/inocuidad-bpm' },
]

export async function getPublishedCourses() {
  if (!process.env.DATABASE_URL) return { courses: sampleCourses, usingSamples: true }
  try {
    const courses = await getPrisma().course.findMany({ where: { isPublished: true }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] })
    return { courses, usingSamples: false }
  } catch (error) {
    console.error('[cma courses] could not load catalog from Neon', error)
    return { courses: sampleCourses, usingSamples: true }
  }
}
