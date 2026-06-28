import NextAuth from "next-auth";
import { authConfig } from "@/core/auth/auth.config";

// Only the edge-safe authConfig (no Prisma) is used here.
// Full auth with database adapter runs only in server components/actions.
export const { auth: middleware } = NextAuth(authConfig);

export const config = {
  // Skip static files, _next internals, and Next.js image optimization.
  matcher: [
    "/((?!api/auth|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
