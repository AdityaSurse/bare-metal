import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  prismaUrl: string | undefined;
};

export function getPrisma(): PrismaClient {
  const currentUrl = process.env.DATABASE_URL;
  if (!globalForPrisma.prisma || globalForPrisma.prismaUrl !== currentUrl) {
    if (globalForPrisma.prisma) {
      void globalForPrisma.prisma.$disconnect();
    }
    globalForPrisma.prisma = new PrismaClient();
    globalForPrisma.prismaUrl = currentUrl;
  }
  return globalForPrisma.prisma;
}
