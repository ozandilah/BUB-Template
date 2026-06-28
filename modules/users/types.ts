// ViewModels — what the UI receives from server actions.
// These are plain objects (no Prisma types, no Dates as objects).
// Dates are serialized to ISO strings to avoid hydration issues.

import type { Role } from "@prisma/client";

export interface UserViewModel {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
  role: Role;
  emailVerified: string | null;
  createdAt: string;
  profile: ProfileViewModel | null;
}

export interface ProfileViewModel {
  id: string;
  bio: string | null;
  phone: string | null;
  address: string | null;
  updatedAt: string;
}

export interface UserListResult {
  users: UserViewModel[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}
