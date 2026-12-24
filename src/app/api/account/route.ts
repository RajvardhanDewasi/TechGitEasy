import type { NextRequest } from "next/server";
import { handle } from "@/server/api";
export const runtime = "nodejs";
export async function DELETE(req: NextRequest) {
  return handle(req, "account");
}
