import type { NextRequest } from "next/server";
import { handle } from "@/server/api";
export const runtime = "nodejs";
export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  return handle(req, "repository", (await ctx.params).id);
}
export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  return handle(req, "repository", (await ctx.params).id);
}
export async function DELETE(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  return handle(req, "repository", (await ctx.params).id);
}
