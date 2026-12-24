import "server-only";
import type { Adapter, AdapterUser, AdapterAccount } from "next-auth/adapters";
import type { NextAuthOptions } from "next-auth";
import GitHub from "next-auth/providers/github";
import { z } from "zod";
import type { PrismaClient, User } from "@/generated/prisma/client";
import type { Configuration } from "./identity";
const fields = z.object({
  login: z.string().regex(/^[a-zA-Z0-9-]{1,39}$/),
  name: z.string().trim().max(200).nullish(),
  email: z.email().max(254).nullish(),
});
const avatar = z
  .string()
  .regex(/^https:\/\/avatars\.githubusercontent\.com\/u\/\d+(?:\?v=\d+)?$/)
  .catch("");
export function githubProfile(input: unknown) {
  const p = fields.extend({ id: z.number().int().positive(), avatar_url: avatar }).parse(input);
  return {
    id: String(p.id),
    githubId: String(p.id),
    name: p.name || p.login,
    login: p.login,
    email: p.email?.toLowerCase() ?? null,
    image: p.avatar_url || null,
  };
}
// v4's adapter requires a string email even for accounts without a public email.
// Keep null in PostgreSQL and expose only the public profile from identify().
function adapt({ id, email, name, image, emailVerified }: User): AdapterUser {
  return { id, email: email ?? "", name, image, emailVerified };
}
function optional(row: User | null) {
  return row ? adapt(row) : null;
}
export function githubAdapter(db: PrismaClient): Adapter {
  return {
    async createUser(input: Omit<AdapterUser, "id">) {
      const { githubId, login, name, email, image } = fields
        .extend({ githubId: z.string().regex(/^\d+$/), image: avatar.nullish() })
        .parse(input);
      return adapt(
        await db.user.create({
          data: {
            name,
            login,
            email,
            image,
            accounts: {
              create: { provider: "github", type: "oauth", providerAccountId: githubId },
            },
          },
        }),
      );
    },
    async getUser(id) {
      return optional(await db.user.findUnique({ where: { id } }));
    },
    async getUserByEmail(email) {
      return optional(await db.user.findUnique({ where: { email } }));
    },
    async getUserByAccount(key) {
      const account = await db.account.findUnique({
        where: { provider_providerAccountId: key },
        include: { user: true },
      });
      return account ? adapt(account.user) : null;
    },
    async updateUser({ id, name, image }) {
      return adapt(await db.user.update({ where: { id }, data: { name, image } }));
    },
    // Identity is created atomically above. Refuse any subsequent cross-account link.
    async linkAccount({ provider, providerAccountId, userId }: AdapterAccount) {
      await db.account.findUniqueOrThrow({
        where: { provider_providerAccountId: { provider, providerAccountId }, userId },
      });
    },
    createSession: (data) => db.session.create({ data }),
    async getSessionAndUser(sessionToken) {
      const found = await db.session.findUnique({
        where: { sessionToken },
        include: { user: true },
      });
      if (!found) return null;
      const { user, ...session } = found;
      return { user: adapt(user), session };
    },
    updateSession: ({ sessionToken, expires }) =>
      db.session.update({ where: { sessionToken }, data: { expires } }),
    async deleteSession(sessionToken) {
      await db.session.deleteMany({ where: { sessionToken } });
    },
  };
}
export function authOptions(config: Configuration, db: PrismaClient): NextAuthOptions {
  const { clientId, clientSecret, origin, secret, secure, cookie } = config;
  return {
    secret,
    adapter: githubAdapter(db),
    session: { strategy: "database", maxAge: 7 * 86400, updateAge: 86400 },
    cookies: {
      sessionToken: {
        name: cookie,
        options: { httpOnly: true, sameSite: "lax", secure, path: "/" },
      },
    },
    pages: { signIn: "/login", error: "/login" },
    providers: [
      GitHub({
        clientId,
        clientSecret,
        authorization: { params: { scope: "read:user" } },
        checks: ["pkce", "state"],
        userinfo: {
          url: "https://api.github.com/user",
          request: async ({ client, tokens }) => client.userinfo(tokens.access_token!),
        },
        profile: githubProfile,
      }),
    ],
    callbacks: {
      async redirect() {
        return origin + "/workspace";
      },
      async session({ session, user }) {
        return { expires: session.expires, user: { name: user.name, image: user.image } };
      },
      async signIn({ profile, account }) {
        const p = githubProfile(profile);
        if (account?.provider !== "github" || account.providerAccountId !== p.id) return false;
        await db.user.updateMany({
          where: { accounts: { some: { provider: "github", providerAccountId: p.id } } },
          data: { login: p.login, name: p.name, image: p.image, email: p.email },
        });
        return true;
      },
    },
    logger: {
      error() {
        console.error(JSON.stringify({ event: "auth_error" }));
      },
      warn() {
        console.warn(JSON.stringify({ event: "auth_warning" }));
      },
      debug() {},
    },
  };
}
