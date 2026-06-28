"use server";

import { requireSession } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { userListParamsSchema } from "@/modules/users/schema";
import { findUsers, findUserById } from "@/modules/users/model";
import type { ActionResult } from "@/types";
import type { UserViewModel, UserListResult } from "@/modules/users/types";

export async function getUsersAction(
  params: unknown
): Promise<ActionResult<UserListResult>> {
  try {
    await requireSession();

    const parsed = userListParamsSchema.safeParse(params);
    if (!parsed.success) {
      return { success: false, error: "Parameter tidak valid", fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]> };
    }

    const result = await findUsers(parsed.data);
    return { success: true, data: result };
  } catch (error) {
    if (error instanceof AppError) {
      return { success: false, error: error.message };
    }
    console.error("[getUsersAction]", error);
    return { success: false, error: "Gagal memuat daftar user" };
  }
}

export async function getUserByIdAction(
  id: string
): Promise<ActionResult<UserViewModel>> {
  try {
    await requireSession();

    const user = await findUserById(id);
    if (!user) return { success: false, error: "User tidak ditemukan" };

    return { success: true, data: user };
  } catch (error) {
    if (error instanceof AppError) {
      return { success: false, error: error.message };
    }
    console.error("[getUserByIdAction]", error);
    return { success: false, error: "Gagal memuat data user" };
  }
}
