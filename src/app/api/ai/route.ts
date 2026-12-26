import type { NextRequest } from "next/server";
import { handle } from "@/server/api";
export const runtime = "nodejs";
export function POST(req: NextRequest) {
  return handle(req, "ai");
}
