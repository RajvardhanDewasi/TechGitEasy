import NextAuth from "next-auth";
import { NextRequest } from "next/server";
import { database } from "@/server/db";
import { configuration } from "@/server/identity";
import { authOptions } from "@/server/auth";
import { failure, Failure, readBody } from "@/server/http";
export const runtime = "nodejs";
async function handle(req: NextRequest, ctx: { params: Promise<{ nextauth: string[] }> }) {
  const config = configuration();
  if (!config) return failure(503, "AUTH_UNAVAILABLE");
  const segments = (await ctx.params).nextauth;
  if (segments.some((segment) => segment.includes("/"))) return failure(404, "UNKNOWN_ACTION");
  const path = segments.join("/");
  const post = req.method === "POST";
  if (
    !(
      post
        ? ["signin/github", "signout"]
        : ["callback/github", "session", "csrf", "providers", "error", "signin"]
    ).includes(path)
  )
    return failure(404, "UNKNOWN_ACTION");
  try {
    if (post) {
      if (req.headers.get("origin") !== config.origin) return failure(403, "ORIGIN");
      if (
        req.headers.get("content-type")?.split(";")[0] !== "application/x-www-form-urlencoded"
      )
        return failure(415, "FORM_REQUIRED");
      const params = new URLSearchParams(await readBody(req));
      if (
        [...params.keys()].some((k) => !["csrfToken", "callbackUrl", "json"].includes(k)) ||
        req.nextUrl.search
      )
        return failure(400, "INVALID_FORM");
      req = new NextRequest(req.url, {
        method: "POST",
        headers: req.headers,
        body: params.toString(),
      });
    }
    const options = authOptions(config, database());
    // Auth.js normally clears the cookie even if the adapter failed to revoke the session.
    let revokeFailed = false;
    const log = options.logger?.error;
    if (path === "signout")
      options.logger = {
        ...options.logger,
        error(code, metadata) {
          if (code === "SIGNOUT_ERROR") revokeFailed = true;
          log?.(code, metadata);
        },
      };
    const response: Response = await NextAuth(req, ctx, options);
    if (revokeFailed) return failure(503, "SIGNOUT_UNAVAILABLE");
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  } catch (e) {
    if (e instanceof Failure) return failure(e.status, e.code);
    console.error(JSON.stringify({ event: "auth_unavailable" }));
    return Response.redirect(config.origin + "/login?error=Authentication", 303);
  }
}
export { handle as GET, handle as POST };
