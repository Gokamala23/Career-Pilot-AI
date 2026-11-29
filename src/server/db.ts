import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { careerPilotDb?: PrismaClient };

export const db = globalForPrisma.careerPilotDb ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.careerPilotDb = db;
