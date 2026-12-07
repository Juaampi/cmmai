import { PrismaClient } from '@prisma/client'

const prismaGlobal = globalThis as unknown as { cmaPrisma?: PrismaClient }

export function getPrisma() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL no está configurada.')
  if (!prismaGlobal.cmaPrisma) prismaGlobal.cmaPrisma = new PrismaClient({ log: ['error'] })
  return prismaGlobal.cmaPrisma
}
