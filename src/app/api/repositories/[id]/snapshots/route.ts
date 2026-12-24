import type { NextRequest } from "next/server";
import { handle } from "@/server/api";
export const runtime = "nodejs";
export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  return handle(req, "snapshots", (await ctx.params).id);
}
export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  return handle(req, "snapshots", (await ctx.params).id);
}
