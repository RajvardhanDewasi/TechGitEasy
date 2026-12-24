import { json } from "@/server/http";
export const runtime = "nodejs";
export function GET() {
  return json({ status: "ok" });
}
