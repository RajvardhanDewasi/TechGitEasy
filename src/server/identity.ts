import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
import type { NextRequest } from "next/server";

export function configuration(env: Record<string, string | undefined> = process.env) {
  const {
    NEXTAUTH_URL: url,
    AUTH_GITHUB_ID: clientId,
    AUTH_GITHUB_SECRET: clientSecret,
    AUTH_SECRET: secret,
    DATABASE_URL: db,
  } = env;
  if (
    !url ||
    !clientId?.trim() ||
    !clientSecret?.trim() ||
    !secret ||
    secret.trim().length < 32 ||
    !db
  )
    return null;
  try {
    const { origin, protocol, hostname } = new URL(url);
    if (
      (url !== origin && url !== origin + "/") ||
      !(
        protocol === "https:" ||
        (protocol === "http:" && ["localhost", "127.0.0.1"].includes(hostname))
      )
    )
      return null;
    if (!["postgres:", "postgresql:"].includes(new URL(db).protocol)) return null;
    const secure = protocol === "https:";
    return {
      origin,
      clientId,
      clientSecret,
      secret,
      secure,
      cookie: (secure ? "__Secure-" : "") + "next-auth.session-token",
    };
  } catch {
    return null;
  }
}
export type Configuration = NonNullable<ReturnType<typeof configuration>>;
export async function identify(req: NextRequest, config: Configuration, db: PrismaClient) {
  const sessionToken = req.cookies.get(config.cookie)?.value;
  if (!sessionToken) return { state: "guest" } as const;
  const session =
    sessionToken.length <= 128
      ? await db.session.findUnique({
          where: { sessionToken },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                login: true,
                image: true,
                email: true,
                createdAt: true,
              },
            },
          },
        })
      : null;
  if (!session || session.expires.getTime() <= Date.now()) return { state: "expired" } as const;
  return {
    state: "authenticated",
    user: session.user,
    expires: session.expires,
    fresh: session.createdAt.getTime() > Date.now() - 600000,
  } as const;
}
