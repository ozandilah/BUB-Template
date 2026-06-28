import type { Role } from "@prisma/client";

// ============================================================
// SERVER ACTION RESULT
// Standardized return type for all server actions.
// Usage: const result = await createUser(data)
//        if (!result.success) toast.error(result.error)
// ============================================================

export type ActionResult<T = null> =
  | { success: true; data: T }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

// ============================================================
// SESSION USER
// Extended user info available from auth() / useSession()
// ============================================================

export interface SessionUser {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
  role: Role;
}

// ============================================================
// PAGINATION
// ============================================================

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface PaginatedResult<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface PaginationParams {
  page?: number;
  pageSize?: number;
}

// ============================================================
// COMMON UI TYPES
// ============================================================

export interface SelectOption {
  label: string;
  value: string;
  disabled?: boolean;
}

export type SortOrder = "asc" | "desc";
