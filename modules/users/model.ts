// Data Access Layer (DAL) — all Prisma queries for the users domain.
// Only actions.ts should import from here; never import directly in components.

import { prisma } from "@/db/prisma";
import type { Role } from "@prisma/client";
import type { UserListParams } from "./schema";
import type { UserViewModel, UserListResult, ProfileViewModel } from "./types";

const USER_SELECT = {
  id: true,
  name: true,
  email: true,
  image: true,
  role: true,
  emailVerified: true,
  createdAt: true,
  profile: {
    select: {
      id: true,
      bio: true,
      phone: true,
      address: true,
      updatedAt: true,
    },
  },
} as const;

function mapProfile(
  profile: { id: string; bio: string | null; phone: string | null; address: string | null; updatedAt: Date } | null
): ProfileViewModel | null {
  if (!profile) return null;
  return { ...profile, updatedAt: profile.updatedAt.toISOString() };
}

function mapUser(
  user: {
    id: string;
    name: string | null;
    email: string;
    image: string | null;
    role: Role;
    emailVerified: Date | null;
    createdAt: Date;
    profile: { id: string; bio: string | null; phone: string | null; address: string | null; updatedAt: Date } | null;
  }
): UserViewModel {
  return {
    ...user,
    emailVerified: user.emailVerified?.toISOString() ?? null,
    createdAt: user.createdAt.toISOString(),
    profile: mapProfile(user.profile),
  };
}

export async function findUsers(params: UserListParams): Promise<UserListResult> {
  const { page, pageSize, search, role } = params;
  const skip = (page - 1) * pageSize;

  const where = {
    ...(search && {
      OR: [
        { name: { contains: search, mode: "insensitive" as const } },
        { email: { contains: search, mode: "insensitive" as const } },
      ],
    }),
    ...(role && { role }),
  };

  const [users, total] = await prisma.$transaction([
    prisma.user.findMany({ where, select: USER_SELECT, skip, take: pageSize, orderBy: { createdAt: "desc" } }),
    prisma.user.count({ where }),
  ]);

  const totalPages = Math.ceil(total / pageSize);

  return {
    users: users.map(mapUser),
    meta: { page, pageSize, total, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
  };
}

export async function findUserById(id: string): Promise<UserViewModel | null> {
  const user = await prisma.user.findUnique({ where: { id }, select: USER_SELECT });
  return user ? mapUser(user) : null;
}

export async function findUserByEmail(email: string): Promise<UserViewModel | null> {
  const user = await prisma.user.findUnique({ where: { email }, select: USER_SELECT });
  return user ? mapUser(user) : null;
}

export async function updateUserById(
  id: string,
  data: { name?: string }
): Promise<UserViewModel> {
  const user = await prisma.user.update({ where: { id }, data, select: USER_SELECT });
  return mapUser(user);
}

export async function updateProfileByUserId(
  userId: string,
  data: { bio?: string | null; phone?: string | null; address?: string | null }
): Promise<UserViewModel> {
  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      profile: {
        upsert: { create: data, update: data },
      },
    },
    select: USER_SELECT,
  });
  return mapUser(user);
}

export async function deleteUserById(id: string): Promise<void> {
  await prisma.user.delete({ where: { id } });
}
