// Edge-safe auth config — no Node.js APIs, no Prisma.
// Used by middleware.ts to protect routes without hitting the DB.

import type { NextAuthConfig } from "next-auth";

const PROTECTED_PATHS = ["/dashboard", "/profile"];
const AUTH_PATHS = ["/login", "/register"];

export const authConfig = {
  pages: {
    signIn: "/login",
    error: "/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const path = nextUrl.pathname;

      const isProtected = PROTECTED_PATHS.some((p) => path.startsWith(p));
      const isAuthPage = AUTH_PATHS.some((p) => path.startsWith(p));

      if (isProtected && !isLoggedIn) {
        const loginUrl = new URL("/login", nextUrl);
        loginUrl.searchParams.set("callbackUrl", path);
        return Response.redirect(loginUrl);
      }

      if (isAuthPage && isLoggedIn) {
        return Response.redirect(new URL("/dashboard", nextUrl));
      }

      return true;
    },
  },
  providers: [],
} satisfies NextAuthConfig;
