"use server";

import bcrypt from "bcryptjs";
import { prisma } from "@/db/prisma";
import { requireRole } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { registerSchema, type RegisterInput } from "@/modules/users/schema";
import { findUserByEmail } from "@/modules/users/model";
import type { ActionResult } from "@/types";
import type { UserViewModel } from "@/modules/users/types";

export async function registerAction(
  input: RegisterInput
): Promise<ActionResult<{ message: string }>> {
  try {
    const parsed = registerSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Data tidak valid", fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]> };
    }

    const existing = await findUserByEmail(parsed.data.email);
    if (existing) throw AppError.duplicate("Email");

    const hashedPassword = await bcrypt.hash(parsed.data.password, 12);

    await prisma.user.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        password: hashedPassword,
        profile: { create: {} },
      },
    });

    return { success: true, data: { message: "Registrasi berhasil, silakan login" } };
  } catch (error) {
    if (error instanceof AppError) {
      return { success: false, error: error.message };
    }
    console.error("[registerAction]", error);
    return { success: false, error: "Registrasi gagal, coba lagi" };
  }
}

// Admin-only: create user with specific role
export async function adminCreateUserAction(
  input: RegisterInput & { role?: "USER" | "ADMIN" }
): Promise<ActionResult<UserViewModel>> {
  try {
    await requireRole("ADMIN");

    const parsed = registerSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Data tidak valid", fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]> };
    }

    const existing = await findUserByEmail(parsed.data.email);
    if (existing) throw AppError.duplicate("Email");

    const hashedPassword = await bcrypt.hash(parsed.data.password, 12);

    const user = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        password: hashedPassword,
        role: input.role ?? "USER",
        emailVerified: new Date(),
        profile: { create: {} },
      },
      select: {
        id: true, name: true, email: true, image: true, role: true,
        emailVerified: true, createdAt: true,
        profile: { select: { id: true, bio: true, phone: true, address: true, updatedAt: true } },
      },
    });

    return {
      success: true,
      data: {
        ...user,
        emailVerified: user.emailVerified?.toISOString() ?? null,
        createdAt: user.createdAt.toISOString(),
        profile: user.profile ? { ...user.profile, updatedAt: user.profile.updatedAt.toISOString() } : null,
      },
    };
  } catch (error) {
    if (error instanceof AppError) {
      return { success: false, error: error.message };
    }
    console.error("[adminCreateUserAction]", error);
    return { success: false, error: "Gagal membuat user" };
  }
}
