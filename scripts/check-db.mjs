import process from "node:process";
import console from "node:console";
import env from "@next/env";
import pg from "pg";
env.loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL missing. Guest mode remains available.");
  process.exitCode = 1;
} else {
  const client = new pg.Client({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 8000,
    query_timeout: 8000,
  });
  try {
    await client.connect();
    await client.query(
      'SELECT 1 FROM "User", "Account", "Session", "UserPreferences", "Repository", "RepositorySnapshot", "AnalysisSummary", "AiRequest", "AiUsage" LIMIT 0',
    );
    console.log("Connected. All nine tables are readable.");
  } catch {
    console.error(
      "Connection or schema check failed. Check pooled URL, TLS, grants and migration status.",
    );
    process.exitCode = 1;
  } finally {
    await client.end().catch(() => {});
  }
}
