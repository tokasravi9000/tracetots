import "server-only";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { db } from "@/lib/db";
import { env, googleAuthEnabled } from "@/lib/env";
import { loginSchema } from "@/lib/validation/auth";
import { verifyPassword } from "./password";
import { cookies } from "next/headers";
import { REGION_AUTO_COOKIE, REGION_COOKIE, parseRegion } from "@/lib/region";
import { regionCookieOptions } from "@/lib/region/server";

/** Signed-in users keep their region in the profile: the profile wins on a new device. */
async function syncRegion(userId: string) {
  try {
    const jar = await cookies();
    const user = await db.user.findUnique({ where: { id: userId }, select: { region: true } });
    const saved = parseRegion(user?.region);
    const current = parseRegion(jar.get(REGION_COOKIE)?.value);
    if (saved) {
      jar.set(REGION_COOKIE, saved, regionCookieOptions);
      jar.delete(REGION_AUTO_COOKIE); // the profile choice wins over location
      if (user?.region !== saved) await db.user.update({ where: { id: userId }, data: { region: saved } }); // old country codes → region codes
    }
    else if (current) await db.user.update({ where: { id: userId }, data: { region: current } });
  } catch (e) {
    console.warn("Region sync skipped:", (e as Error).message);
  }
}

/** Fields we keep in the JWT. Refreshed on sign-in and on `update()`. */
async function tokenFieldsFor(userId: string) {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, adultConfirmedAt: true, sessionVersion: true },
  });
  if (!user) return null;
  return {
    uid: user.id,
    role: user.role,
    adultConfirmed: Boolean(user.adultConfirmedAt),
    sv: user.sessionVersion,
  };
}

export const { handlers, auth, signIn, signOut, unstable_update } = NextAuth({
  adapter: PrismaAdapter(db),
  secret: env.AUTH_SECRET,
  trustHost: true,
  // Credentials sign-in requires JWT sessions in Auth.js.
  // Revocation is handled by `sessionVersion`, checked in the data access layer (dal.ts).
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  pages: { signIn: "/login", error: "/login", newUser: "/welcome" },
  providers: [
    ...(googleAuthEnabled
      ? [
          Google({
            clientId: env.AUTH_GOOGLE_ID,
            clientSecret: env.AUTH_GOOGLE_SECRET,
            // Google verifies email ownership, so linking to an existing email account is safe.
            // (See events.linkAccount for the pre-hijack protection.)
            allowDangerousEmailAccountLinking: true,
          }),
        ]
      : []),
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const parsed = loginSchema.safeParse(raw);
        if (!parsed.success) return null;
        const user = await db.user.findUnique({ where: { email: parsed.data.email } });
        if (!user?.passwordHash || !user.emailVerified) return null;
        const ok = await verifyPassword(user.passwordHash, parsed.data.password);
        return ok ? { id: user.id, email: user.email, name: user.name } : null;
      },
    }),
  ],
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider === "google") return profile?.email_verified === true;
      return true;
    },
    async jwt({ token, user, trigger }) {
      const userId = user?.id ?? (trigger === "update" ? token.uid : undefined);
      if (userId) {
        const fields = await tokenFieldsFor(userId);
        if (fields) Object.assign(token, fields);
      }
      return token;
    },
    async session({ session, token }) {
      if (token.uid) {
        session.user.id = token.uid;
        session.user.role = token.role;
        session.user.adultConfirmed = token.adultConfirmed;
        session.user.sv = token.sv;
      }
      return session;
    },
  },
  events: {
    async signIn({ user }) {
      if (!user.id) return;
      await syncRegion(user.id);
      // For the admin Users report ("last sign-in"). Never blocks signing in.
      await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } }).catch(() => {});
    },
    async linkAccount({ user }) {
      // OAuth (Google) proves the email. If this account was created with a password
      // but never verified, someone else may have registered it: drop that password.
      if (!user.id) return;
      const existing = await db.user.findUnique({ where: { id: user.id }, select: { emailVerified: true } });
      if (existing && !existing.emailVerified) {
        await db.user.update({
          where: { id: user.id },
          data: { emailVerified: new Date(), passwordHash: null, sessionVersion: { increment: 1 } },
        });
      }
    },
  },
});
