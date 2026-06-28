"use server";

import bcrypt from "bcryptjs";
import { prisma } from "@/db/prisma";
import { requireSession } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import {
  updateProfileSchema,
  changePasswordSchema,
  type UpdateProfileInput,
  type ChangePasswordInput,
} from "@/modules/users/schema";
import { updateProfileByUserId } from "@/modules/users/model";
import type { ActionResult } from "@/types";
import type { UserViewModel } from "@/modules/users/types";

export async function updateProfileAction(
  input: UpdateProfileInput
): Promise<ActionResult<UserViewModel>> {
  try {
    const session = await requireSession();

    const parsed = updateProfileSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Data tidak valid", fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]> };
    }

    const { name, ...profileData } = parsed.data;

    const user = await updateProfileByUserId(session.id, {
      ...profileData,
      ...(name && { name }), // handled via profile upsert + user update
    });

    // Update name on the User record separately if provided
    if (name) {
      await prisma.user.update({ where: { id: session.id }, data: { name } });
    }

    return { success: true, data: user };
  } catch (error) {
    if (error instanceof AppError) {
      return { success: false, error: error.message };
    }
    console.error("[updateProfileAction]", error);
    return { success: false, error: "Gagal memperbarui profil" };
  }
}

export async function changePasswordAction(
  input: ChangePasswordInput
): Promise<ActionResult<null>> {
  try {
    const session = await requireSession();

    const parsed = changePasswordSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Data tidak valid", fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]> };
    }

    const user = await prisma.user.findUnique({
      where: { id: session.id },
      select: { password: true },
    });

    if (!user?.password) {
      return { success: false, error: "Akun ini tidak menggunakan password (login via Google)" };
    }

    const isValid = await bcrypt.compare(parsed.data.currentPassword, user.password);
    if (!isValid) {
      return { success: false, error: "Password lama tidak sesuai", fieldErrors: { currentPassword: ["Password lama tidak sesuai"] } };
    }

    const hashed = await bcrypt.hash(parsed.data.newPassword, 12);
    await prisma.user.update({ where: { id: session.id }, data: { password: hashed } });

    return { success: true, data: null };
  } catch (error) {
    if (error instanceof AppError) {
      return { success: false, error: error.message };
    }
    console.error("[changePasswordAction]", error);
    return { success: false, error: "Gagal mengubah password" };
  }
}
