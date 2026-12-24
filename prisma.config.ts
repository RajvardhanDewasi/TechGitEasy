import env from "@next/env";
import { defineConfig } from "prisma/config";
env.loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  ...(process.env.DIRECT_URL ? { datasource: { url: process.env.DIRECT_URL } } : {}),
});
