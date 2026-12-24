import "server-only";
import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
const runtime = globalThis as typeof globalThis & { techGitDb?: PrismaClient };
export function database() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Database unavailable");
  return (runtime.techGitDb ??= new PrismaClient({
    adapter: new PrismaPg({
      connectionString,
      max: 3,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 6000,
      statement_timeout: 8000,
    }),
    log: [],
  }));
}
