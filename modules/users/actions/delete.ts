"use server";

import { requireRole, requireSession } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { findUserById, deleteUserById } from "@/modules/users/model";
import type { ActionResult } from "@/types";

export async function deleteUserAction(id: string): Promise<ActionResult<null>> {
  try {
    const session = await requireSession();

    // Prevent self-deletion
    if (session.id === id) {
      return { success: false, error: "Tidak bisa menghapus akun sendiri" };
    }

    // Only admins can delete other users
    await requireRole("ADMIN");

    const user = await findUserById(id);
    if (!user) throw AppError.notFound("User");

    await deleteUserById(id);
    return { success: true, data: null };
  } catch (error) {
    if (error instanceof AppError) {
      return { success: false, error: error.message };
    }
    console.error("[deleteUserAction]", error);
    return { success: false, error: "Gagal menghapus user" };
  }
}
