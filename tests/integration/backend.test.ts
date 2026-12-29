vi.mock("@/server/reviewed", () => import("../fixtures/legacy/reviewed"));
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { beforeAll, afterAll, it, expect, vi } from "vitest";
vi.mock("server-only", () => ({}));
const engine = new PGlite();
const server = new PGLiteSocketServer({ db: engine, host: "127.0.0.1", port: 0 });
let db: PrismaClient;
beforeAll(async () => {
  await engine.exec(
    readFileSync("prisma/migrations/20261223000000_foundation/migration.sql", "utf8"),
  );
  await engine.exec(
    readFileSync("prisma/migrations/20261224000000_pending_metrics/migration.sql", "utf8"),
  );
  await server.start();
  db = new PrismaClient({
    adapter: new PrismaPg({
      connectionString: "postgresql://postgres@" + server.getServerConn() + "/postgres",
      max: 1,
    }),
  });
}, 30000);
afterAll(async () => {
  await db?.$disconnect();
  await server.stop();
  await engine.close();
});
it("enforces global usage uniqueness and nonnegative counts", async () => {
  const data = { model: "reserved", windowStart: new Date(0), windowSeconds: 60 };
  await db.aiUsage.create({ data });
  await expect(db.aiUsage.create({ data })).rejects.toMatchObject({ code: "P2002" });
  await expect(db.aiUsage.create({ data: { ...data, windowSeconds: -1 } })).rejects.toThrow();
});
import { NextRequest } from "next/server";
import { authOptions, githubAdapter, githubProfile } from "@/server/auth";
import { configuration, identify } from "@/server/identity";
const origin = "http://localhost:3000";
const config = configuration({
  NEXTAUTH_URL: origin,
  DATABASE_URL: "postgresql://localhost/test",
  AUTH_GITHUB_ID: "test",
  AUTH_GITHUB_SECRET: "test",
  AUTH_SECRET: "x".repeat(32),
})!;
it("requires complete settings and pins redirects", async () => {
  expect(configuration({})).toBeNull();
  expect(configuration({ NEXTAUTH_URL: origin })).toBeNull();
  const options = authOptions(config, db);
  expect(
    await options.callbacks!.redirect!({ url: "https://invalid.example", baseUrl: origin }),
  ).toBe(origin + "/workspace");
  expect(options.providers[0]?.options).toMatchObject({
    checks: ["pkce", "state"],
    authorization: { params: { scope: "read:user" } },
  });
});
it("persists a GitHub identity without a public email, expires and revokes its session", async () => {
  const adapter = githubAdapter(db);
  const p = githubProfile({
    login: "test-user",
    id: 35,
    email: null,
    avatar_url: "https://untrusted.invalid/",
  });
  const user = await adapter.createUser!({
    ...p,
    email: undefined,
    emailVerified: null,
  } as unknown as import("next-auth/adapters").AdapterUser);
  const key = { provider: "github", providerAccountId: "35" };
  await adapter.linkAccount!({
    ...key,
    userId: user.id,
    type: "oauth",
    access_token: "discard",
  });
  expect(await db.account.findFirst()).toEqual({ ...key, userId: user.id, type: "oauth" });
  expect(await adapter.getUserByAccount!(key)).toMatchObject({ id: user.id, image: null });
  const sessionToken = "scoped";
  const req = new NextRequest(origin, {
    headers: { cookie: config.cookie + "=" + sessionToken },
  });
  await adapter.createSession!({
    userId: user.id,
    sessionToken,
    expires: new Date(Date.now() + 60000),
  });
  expect(await identify(req, config, db)).toMatchObject({
    state: "authenticated",
    fresh: true,
    user: { email: null, login: p.login },
  });
  await adapter.updateSession!({ sessionToken, expires: new Date(0) });
  expect(await identify(req, config, db)).toEqual({ state: "expired" });
  await adapter.deleteSession!(sessionToken);
  expect(await adapter.getSessionAndUser!(sessionToken)).toBeNull();
});
import { handle } from "@/server/api";
import { defaults } from "@/features/workspace/options";
import { A } from "../fixtures/legacy/sample/repository";
async function client(login: string) {
  const user = await db.user.create({
    data: {
      login,
      sessions: { create: { sessionToken: login, expires: new Date(Date.now() + 120000) } },
    },
  });
  function call(
    resource: Parameters<typeof handle>[1],
    method = "GET",
    data?: unknown,
    id?: string,
    query = "",
    headers: Record<string, string> = {},
  ) {
    return handle(
      new NextRequest(origin + "/api/" + resource + query, {
        method,
        headers: {
          origin,
          "X-Workspace": user.id,
          cookie: config.cookie + "=" + login,
          "Content-Type": "application/json",
          ...headers,
        },
        body: typeof data === "string" ? data : JSON.stringify(data),
      }),
      resource,
      id,
      { configuration: () => config, database: () => db },
    );
  }
  return { call, user };
}
const approved = { approved: true, name: "Public sample", revision: "A" };
it("creates only approved metadata, scopes reads, mutations and snapshot cascades", async () => {
  const { call } = await client("owner");
  const other = (await client("foreign")).call;
  const created = await call("repositories", "POST", approved);
  expect(created.status).toBe(201);
  const { id, snapshots } = await created.json();
  expect(snapshots[0]).toMatchObject({
    fileCount: A.files.length,
    revision: "A",
    summary: { symbolCount: A.symbols.length },
  });
  expect(JSON.stringify(snapshots)).not.toContain("src/");
  expect((await call("repositories", "POST", approved)).status).toBe(409);
  for (const verb of ["GET", "PATCH", "DELETE"]) {
    const body = verb === "PATCH" ? { open: true } : undefined;
    const inaccessible = await other("repository", verb, body, id);
    expect(inaccessible.status).toBe(404);
    expect(await inaccessible.json()).toEqual(
      await (await other("repository", verb, body, "missing")).json(),
    );
  }
  const second = { revision: "B", approved: true };
  expect((await other("snapshots", "GET", undefined, id)).status).toBe(404);
  expect((await other("snapshots", "POST", second, id)).status).toBe(404);
  expect(await (await other("repositories")).json()).toEqual({ items: [], nextOffset: null });
  expect((await call("snapshots", "POST", second, id)).status).toBe(201);
  expect((await call("snapshots", "POST", second, id)).status).toBe(409);
  expect(
    await (await call("snapshots", "GET", undefined, id, "?limit=1")).json(),
  ).toMatchObject({ nextOffset: 1 });
  expect(
    await (await call("repository", "PATCH", { name: "New name", approved: true }, id)).json(),
  ).toMatchObject({ name: "New name" });
  expect(await (await call("repository", "PATCH", { open: true }, id)).json()).toMatchObject({
    lastOpenedAt: expect.any(String),
  });
  expect((await call("repository", "DELETE", undefined, id)).status).toBe(204);
  expect(await db.analysisSummary.count()).toBe(0);
});
it("rejects source, forged identity, invalid labels, unknown fields, CSRF and oversized bodies", async () => {
  const { call } = await client("input");
  for (const data of [
    { ...approved, ownerId: "fake" },
    { ...approved, files: [] },
    { ...approved, name: "../path" },
    { ...approved, approved: false },
    "{",
  ]) {
    expect((await call("repositories", "POST", data)).status).toBe(400);
  }
  expect((await call("repositories", "POST", "a".repeat(16385))).status).toBe(413);
  expect(
    (
      await call("repositories", "POST", approved, undefined, "", {
        origin: "https://else.invalid",
      })
    ).status,
  ).toBe(403);
  expect(
    (
      await call("repositories", "POST", approved, undefined, "", {
        "Content-Type": "text/plain",
      })
    ).status,
  ).toBe(415);
  expect(
    (await call("repositories", "POST", approved, undefined, "", { "X-Workspace": "old" }))
      .status,
  ).toBe(401);
  for (const q of ["?limit=51", "?limit=1&limit=2", "?ownerId=fake"])
    expect((await call("repositories", "GET", undefined, undefined, q)).status).toBe(400);
  expect((await call("profile", "GET", undefined, undefined, "", { cookie: "" })).status).toBe(
    401,
  );
});
it("persists only allowlisted preferences and requires a fresh deliberate deletion", async () => {
  const { call, user } = await client("settings");
  const values = { ...defaults, appearance: "dark", collapsed: true };
  expect((await call("preferences", "PATCH", { ...values, size: "90" })).status).toBe(400);
  expect((await call("preferences", "PATCH", values)).status).toBe(200);
  const profile = await call("profile");
  expect(profile.headers.get("Cache-Control")).toContain("no-store");
  expect(await profile.json()).toMatchObject({ preferences: values });
  expect((await call("account", "DELETE", { confirm: false })).status).toBe(400);
  await db.session.updateMany({ where: { userId: user.id }, data: { createdAt: new Date(0) } });
  expect((await call("account", "DELETE", { confirm: true })).status).toBe(403);
  await db.session.updateMany({ where: { userId: user.id }, data: { createdAt: new Date() } });
  await call("repositories", "POST", approved);
  expect((await call("account", "DELETE", { confirm: true })).status).toBe(204);
  expect((await call("profile")).status).toBe(401);
  expect(await db.userPreferences.count()).toBe(0);
  expect(await db.repositorySnapshot.count()).toBe(0);
});
it("fails closed with sanitized errors and no credentials", async () => {
  const req = new NextRequest(origin);
  const offline = {
    configuration: () => config,
    database: () => {
      throw new Error("private details");
    },
  };
  const spy = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    const response = await handle(req, "profile", undefined, offline);
    expect(response.status).toBe(503);
    expect(await response.text()).not.toContain("private");
    expect(JSON.stringify(spy.mock.calls)).not.toContain("private");
    expect(
      (await handle(req, "profile", undefined, { ...offline, configuration: () => null }))
        .status,
    ).toBe(503);
  } finally {
    spy.mockRestore();
  }
});
import { createRequire } from "node:module";
import NextAuth from "next-auth";
it.each([origin, "https://academic.example.org"])(
  "exercises Auth.js CSRF, authorization URL and database logout at %s without contacting GitHub",
  async (origin) => {
    const hosted = origin.startsWith("https:");
    const config = configuration({
      NEXTAUTH_URL: origin,
      DATABASE_URL: "postgresql://localhost/test",
      AUTH_GITHUB_ID: "test",
      AUTH_GITHUB_SECRET: "test",
      AUTH_SECRET: "x".repeat(32),
    })!;
    if (hosted) vi.stubEnv("VERCEL", "1");
    expect(config.secure).toBe(hosted);
    expect(config.cookie).toBe((hosted ? "__Secure-" : "") + "next-auth.session-token");
    const sessionId = hosted ? "hosted-logout" : "logout";
    // Supply only the two request context functions used by the v4 App Router handler.
    const requestContext = createRequire(import.meta.url)("next/headers") as {
      headers: () => Promise<Headers>;
      cookies: () => Promise<{ getAll: () => { name: string; value: string }[] }>;
    };
    const jar = new Map<string, string>();
    const headers = vi
      .spyOn(requestContext, "headers")
      .mockResolvedValue(new Headers({ host: new URL(origin).host }));
    const cookies = vi.spyOn(requestContext, "cookies").mockResolvedValue({
      getAll: () => Array.from(jar, ([name, value]) => ({ name, value })),
    });
    vi.stubEnv("NEXTAUTH_URL", origin);
    async function request(action: string, params?: Record<string, string>) {
      const req = new NextRequest(
        origin + "/api/auth/" + action,
        params
          ? {
              method: "POST",
              body: new URLSearchParams({
                ...params,
                json: "true",
                callbackUrl: "https://untrusted.invalid",
              }),
            }
          : {},
      );
      const response: Response = await NextAuth(
        req,
        { params: Promise.resolve({ nextauth: action.split("/") }) },
        authOptions(config, db),
      );
      for (const cookie of response.headers.getSetCookie()) {
        const [key, value] = cookie.split(";")[0]!.split("=");
        jar.set(key!, decodeURIComponent(value!));
      }
      return response.json();
    }
    try {
      const { csrfToken } = await request("csrf");
      const bad = await request("signin/github", { csrfToken: "incorrect" });
      expect(new URL(bad.url).origin).toBe(origin);
      const target = new URL((await request("signin/github", { csrfToken })).url);
      expect(target.origin).toBe("https://github.com");
      expect(target.searchParams.get("scope")).toBe("read:user");
      expect(target.searchParams.get("redirect_uri")).toBe(
        origin + "/api/auth/callback/github",
      );
      expect(target.searchParams.has("state")).toBe(true);
      expect(target.searchParams.get("code_challenge_method")).toBe("S256");
      await client(sessionId);
      jar.set(config.cookie, sessionId);
      expect(await request("session")).toEqual({
        user: { name: null, image: null },
        expires: expect.any(String),
      });
      expect((await request("signout", { csrfToken })).url).toBe(origin + "/workspace");
      expect(await db.session.findUnique({ where: { sessionToken: sessionId } })).toBeNull();
    } finally {
      headers.mockRestore();
      cookies.mockRestore();
      vi.unstubAllEnvs();
    }
  },
);
it("stores only consented public import counts with unknown semantic metrics", async () => {
  const { call } = await client("public-import");
  const input = {
    url: "https://github.com/example/public",
    name: "Reviewed project",
    approved: true,
    hash: "a".repeat(64),
    commit: "b".repeat(40),
    fileCount: 1,
    languages: { TypeScript: 1 },
  };
  for (const invalid of [
    { ...input, path: "hidden" },
    { ...input, approved: false },
    { ...input, url: "file:///local" },
    { ...input, fileCount: 2 },
  ])
    expect((await call("repositories", "POST", invalid)).status).toBe(400);
  const response = await call("repositories", "POST", input);
  expect(response.status).toBe(201);
  const item = await response.json();
  expect(item.snapshots[0]).toMatchObject({
    functionCount: null,
    dependencyCount: null,
    summary: null,
  });
  expect((await call("repositories", "POST", input)).status).toBe(409);
  expect((await call("repository", "DELETE", undefined, item.id)).status).toBe(204);
});

import { ask, budget, settings, prepare } from "@/server/ai";
import { topics, context, revision, validate } from "@/analysis/assistant/contract";
import { createHash } from "node:crypto";
it("binds approved contexts and atomically limits duplicates and concurrent mocked calls", async () => {
  const { user } = await client("ai-user");
  const env = {
    AI_ENABLED: "true",
    AI_FREE_PROJECT_VERIFIED: "true",
    AI_ELIGIBILITY_VERIFIED: "true",
    AI_ALLOWED_USERS: user.id,
    GEMINI_API_KEY: "mock",
    GEMINI_MODEL: "gemini-3.5-flash-lite",
    AI_GLOBAL_RPM: "10",
    AI_GLOBAL_RPD: "20",
    AI_GLOBAL_TPM: "110000",
  };
  const c = settings(user.id, env)!;
  expect(settings("other", env)).toBeUndefined();
  for (const k of Object.keys(env))
    expect(settings(user.id, { ...env, [k]: "" })).toBeUndefined();
  const requests = topics.map((t) => {
    const ctx = context(t),
      hash = createHash("sha256").update(JSON.stringify(ctx)).digest("hex");

    const req = {
      requestId: crypto.randomUUID(),
      question: ctx.question,
      approved: true,
      snapshotId: revision,
      hash,
      snippetIds: ctx.snippets.map((s) => s.id),
    };
    expect(prepare(req).prompt).toContain(ctx.question);
    return req;
  });
  const req = requests[0]!;
  expect(() => prepare({ ...req, question: "arbitrary" })).toThrow();
  expect(() => prepare({ ...req, snapshotId: "zip" })).toThrow();
  expect(() => prepare({ ...req, snippetIds: ["S-unknown"] })).toThrow();
  expect(() =>
    validate({ text: "test", references: ["unknown"], insufficient: false }, req.snippetIds),
  ).toThrow();
  const mock = vi.fn(async () => ({
    text: "Evidence",
    references: [req.snippetIds[0]],
    insufficient: false,
  }));
  const results = await Promise.allSettled(
    [req, req, ...[1, 2, 3].map(() => ({ ...req, requestId: crypto.randomUUID() }))].map((x) =>
      ask(db, user.id, x, c, mock),
    ),
  );
  expect(results.filter((x) => x.status === "fulfilled")).toHaveLength(2);
  expect(mock).toHaveBeenCalledTimes(2);
  await expect(ask(db, user.id, req, c, mock)).rejects.toMatchObject({ status: 409 });
  const other = await client("ai-other");
  expect(await budget(db, other.user.id, { ...c, rpm: 2 })).toMatchObject({
    remainingMinute: 0,
  });
  expect(await budget(db, user.id, { ...c, daily: 2 })).toMatchObject({
    remainingDay: 0,
  });
  const age = (ms: number) =>
    db.aiRequest.updateMany({
      where: { userId: user.id },
      data: { createdAt: new Date(Date.now() - ms) },
    });
  await age(61000);
  expect((await budget(db, user.id, c)).remainingMinute).toBe(2);
  await age(26 * 3600000);
  expect((await budget(db, user.id, c)).remainingDay).toBe(5);
  await expect(
    ask(db, other.user.id, { ...req, requestId: crypto.randomUUID() }, c, async () => {
      throw { status: 429 };
    }),
  ).rejects.toMatchObject({ status: 429 });
  await expect(
    ask(db, other.user.id, { ...req, requestId: crypto.randomUUID() }, c, mock),
  ).rejects.toMatchObject({ status: 429 });
  expect(mock).toHaveBeenCalledTimes(2);
});
