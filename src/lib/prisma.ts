import { PrismaClient } from '@prisma/client'

const prismaClientSingleton = () => {
  return new PrismaClient()
}

declare const globalThis: {
  prismaGlobal: ReturnType<typeof prismaClientSingleton>;
} & typeof global;

const prisma = globalThis.prismaGlobal ?? prismaClientSingleton()

// Reuse the client across warm serverless invocations too (not just dev) to avoid
// creating a new PrismaClient (and its connection pool) on every request.
if (!globalThis.prismaGlobal) globalThis.prismaGlobal = prisma

export default prisma
