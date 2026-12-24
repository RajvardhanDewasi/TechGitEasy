import type { NextRequest } from "next/server";
import { configuration, identify } from "@/server/identity";
import { database } from "@/server/db";
import { json } from "@/server/http";
export const runtime = "nodejs";
export async function GET(req: NextRequest) {
  const config = configuration();
  if (!config) return json({ state: "unavailable" });
  try {
    return json(await identify(req, config, database()));
  } catch {
    console.error(JSON.stringify({ event: "session_unavailable" }));
    return json({ state: "error" });
  }
}
