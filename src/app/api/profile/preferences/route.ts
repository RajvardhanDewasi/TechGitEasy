import type { NextRequest } from "next/server";
import { handle } from "@/server/api";
export const runtime = "nodejs";
export async function PATCH(req: NextRequest) {
  return handle(req, "preferences");
}
