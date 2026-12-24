import type { NextRequest } from "next/server";
import { handle } from "@/server/api";
export const runtime = "nodejs";
export async function GET(req: NextRequest) {
  return handle(req, "repositories");
}
export async function POST(req: NextRequest) {
  return handle(req, "repositories");
}
