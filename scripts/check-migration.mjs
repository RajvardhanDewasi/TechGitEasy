import process from "node:process";
import console from "node:console";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

// Use an ephemeral loopback port. Never use an application connection string here.
const engine = await PGlite.create();
const server = new PGLiteSocketServer({
  db: engine,
  host: "127.0.0.1",
  port: 0,
  maxConnections: 4,
});
await server.start();
try {
  const address = server.getServerConn();
  if (!/^127\.0\.0\.1:\d+$/.test(address)) throw new Error("Expected loopback");
  const connection = "postgresql://postgres@" + address + "/postgres";
  const env = { ...process.env, DATABASE_URL: connection, DIRECT_URL: connection };
  const cli = ["node_modules/prisma/build/index.js", "migrate"];
  for (const args of [[...cli, "deploy"], ["scripts/check-db.mjs"], [...cli, "status"]]) {
    try {
      await promisify(execFile)(process.execPath, args, {
        env,
        timeout: 30000,
        windowsHide: true,
      });
      console.log("Isolated check passed", args.at(-1));
    } catch {
      console.error("Isolated check failed", args.at(-1));
      process.exitCode = 1;
      break;
    }
  }
} finally {
  await server.stop();
  await engine.close();
}
