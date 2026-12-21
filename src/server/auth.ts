import "server-only";
import { connection } from "next/server";
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { db } from "./db";

declare module "next-auth" {
  interface Session {
    userId?: string;
  }
}

export const { handlers, auth, signIn } = NextAuth({
  providers: [Google],
  session: { strategy: "jwt" },
  pages: { signIn: "/start", error: "/start" },
  callbacks: {
    signIn: ({ profile }) => profile?.email_verified === true,
    // `account` is only present at sign-in: that is when the user row is created or refreshed
    async jwt({ token, account, profile }) {
      if (account && profile) {
        const email = profile.email!;
        const user = await db.user.upsert({
          where: { googleId: account.providerAccountId },
          update: { email }, // the name stays whatever the user set in Settings
          create: { googleId: account.providerAccountId, email, name: (profile.name || email.split("@")[0]).slice(0, 80) },
        });
        token.uid = user.id;
      }
      return token;
    },
    session({ session, token }) {
      if (typeof token.uid === "string") session.userId = token.uid;
      return session;
    },
  },
});

/**
 * The signed-in user's id, for pages and layouts. Auth.js generates random tokens
 * while reading a session, so Next.js must know to wait for a real visitor first.
 */
export async function currentUserId() {
  await connection();
  return (await auth())?.userId ?? null;
}
