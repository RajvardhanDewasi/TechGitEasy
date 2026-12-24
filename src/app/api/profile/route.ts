import type { NextRequest } from "next/server";
import { handle } from "@/server/api";
export const runtime = "nodejs";
export async function GET(req: NextRequest) {
  return handle(req, "profile");
}
