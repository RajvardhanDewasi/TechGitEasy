import "server-only";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { identifier } from "@/lib/metadata";
import { configuration, identify } from "./identity";
import { database } from "./db";
import { Failure, failure, json, readBody } from "./http";
import { repositories, readPreferences, savePreferences } from "./repositories";

import { ask, budget, settings } from "./ai";
type Resource =
  | "ai"
  | "profile"
  | "preferences"
  | "account"
  | "usage"
  | "repositories"
  | "repository"
  | "snapshots";
const page = z.strictObject({
  limit: z
    .string()
    .regex(/^[1-9]\d?$/)
    .transform(Number)
    .pipe(z.number().max(50))
    .default(20),
  offset: z
    .string()
    .regex(/^\d{1,5}$/)
    .transform(Number)
    .default(0),
});
function empty() {
  return new NextResponse(null, {
    status: 204,
    headers: { "Cache-Control": "private, no-store" },
  });
}
async function body(req: Request) {
  if (
    req.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() !== "application/json"
  )
    throw new Failure(415, "JSON_REQUIRED");
  const raw = await readBody(req);
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    throw new Failure(400, "INVALID_JSON");
  }
}
export async function handle(
  req: NextRequest,
  resource: Resource,
  param?: string,
  services = { configuration, database },
) {
  try {
    const config = services.configuration();
    if (!config) return failure(503, "AUTH_UNAVAILABLE");
    const method = req.method === "HEAD" ? "GET" : req.method;
    const allowed: Record<Resource, string[]> = {
      profile: ["GET"],
      preferences: ["PATCH"],
      account: ["DELETE"],
      usage: ["GET"],
      ai: ["POST"],
      repositories: ["GET", "POST"],
      repository: ["GET", "PATCH", "DELETE"],
      snapshots: ["GET", "POST"],
    };
    if (!allowed[resource].includes(method)) return failure(405, "METHOD");
    if (
      method !== "GET" &&
      (req.headers.get("origin") !== config.origin ||
        req.headers.get("sec-fetch-site") === "cross-site")
    )
      return failure(403, "ORIGIN");
    const db = services.database();
    const identity = await identify(req, config, db);
    if (identity.state !== "authenticated")
      return failure(
        401,
        identity.state === "expired" ? "SESSION_EXPIRED" : "SIGN_IN_REQUIRED",
      );
    const userId = identity.user.id;
    // A stale tab cannot apply an action after a cookie switches accounts.
    const expected = req.headers.get("x-workspace");
    if ((expected || method !== "GET") && expected !== userId)
      return failure(401, "SESSION_CHANGED");
    const query = req.nextUrl.searchParams;
    const paged = method === "GET" && (resource === "repositories" || resource === "snapshots");
    if ((!paged && query.size) || new Set(query.keys()).size !== query.size)
      return failure(400, "INVALID_QUERY");
    const pagination = page.parse(Object.fromEntries(query));
    const id =
      resource === "repository" || resource === "snapshots" ? identifier.parse(param) : "";
    const store = repositories(db, userId);
    switch (resource) {
      case "usage":
        return json(await budget(db, userId, settings(userId)));
      case "ai":
        return json(await ask(db, userId, await body(req)));
      case "profile":
        return json({ ...identity, preferences: await readPreferences(db, userId) });
      case "preferences":
        return json({ preferences: await savePreferences(db, userId, await body(req)) });
      case "account": {
        z.strictObject({ confirm: z.literal(true) }).parse(await body(req));
        if (!identity.fresh) return failure(403, "SIGN_IN_AGAIN");
        await db.user.delete({ where: { id: userId }, select: { id: true } });
        const response = empty();
        response.cookies.set(config.cookie, "", {
          maxAge: 0,
          path: "/",
          secure: config.secure,
          httpOnly: true,
          sameSite: "lax",
        });
        return response;
      }
      case "repositories":
        if (method === "GET") return json(await store.list(pagination));
        return json(await store.create(await body(req)), 201);
      case "repository":
        if (method === "GET") return json(await store.get(id));
        if (method === "PATCH") return json(await store.change(id, await body(req)));
        if (req.body) return failure(400, "UNEXPECTED_BODY");
        await store.remove(id);
        return empty();
      case "snapshots":
        if (method === "GET") return json(await store.snapshots(id, pagination));
        return json(await store.add(id, await body(req)), 201);
    }
  } catch (e) {
    if (e instanceof Failure) return failure(e.status, e.code);
    if (e instanceof z.ZodError) return failure(400, "INVALID_INPUT");
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === "P2025") return failure(404, "NOT_FOUND");
      if (e.code === "P2002") return failure(409, "ALREADY_SAVED");
    }
    console.error(JSON.stringify({ event: "service_unavailable", resource }));
    return failure(503, "SERVICE_UNAVAILABLE");
  }
}
