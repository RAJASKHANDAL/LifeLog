import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const make = () =>
  new PrismaClient({
    adapter: new PrismaPg({
      // same certificate checks as today's "require", spelled out so pg doesn't warn
      connectionString: process.env.DATABASE_URL?.replace("sslmode=require", "sslmode=verify-full"),
    }),
  });

// keep one client across hot reloads in development
const store = globalThis as unknown as { prisma?: ReturnType<typeof make> };
export const db = store.prisma ?? make();
if (process.env.NODE_ENV !== "production") store.prisma = db;
