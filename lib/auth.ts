import { auth } from "@/core/auth/auth";
import { AppError } from "@/lib/errors";
import type { SessionUser } from "@/types";
import type { Role } from "@prisma/client";

// Call inside Server Actions / Route Handlers.
// Throws AppError.unauthorized() if no session exists.
export async function requireSession(): Promise<SessionUser> {
  const session = await auth();
  if (!session?.user?.id) throw AppError.unauthorized();

  return {
    id: session.user.id,
    name: session.user.name ?? null,
    email: session.user.email ?? "",
    image: session.user.image ?? null,
    role: session.user.role,
  };
}

// Throws if user does not have the required role.
export async function requireRole(role: Role): Promise<SessionUser> {
  const user = await requireSession();
  if (user.role !== role) throw AppError.forbidden();
  return user;
}

// Returns null instead of throwing — use for optional auth checks.
export async function getOptionalSession(): Promise<SessionUser | null> {
  try {
    return await requireSession();
  } catch {
    return null;
  }
}
