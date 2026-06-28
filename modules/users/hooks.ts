"use client";

// TanStack Query hooks for the users module.
// Query keys are co-located here — not in a central file — so removing this
// module removes its cache keys automatically.

import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { toast } from "sonner";
import { getUsersAction, getUserByIdAction } from "./actions/get";
import { updateProfileAction } from "./actions/update";
import { deleteUserAction } from "./actions/delete";
import type { UserListParams } from "./schema";

// ── Query Keys ────────────────────────────────────────────────

export const userKeys = {
  all: ["users"] as const,
  lists: () => [...userKeys.all, "list"] as const,
  list: (params: UserListParams) => [...userKeys.lists(), params] as const,
  details: () => [...userKeys.all, "detail"] as const,
  detail: (id: string) => [...userKeys.details(), id] as const,
};

// ── Query Hooks ───────────────────────────────────────────────

export function useUsers(params: UserListParams = { page: 1, pageSize: 20 }) {
  return useQuery({
    queryKey: userKeys.list(params),
    queryFn: () => getUsersAction(params),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    select: (result) => (result.success ? result.data : null),
  });
}

export function useUser(id: string) {
  return useQuery({
    queryKey: userKeys.detail(id),
    queryFn: () => getUserByIdAction(id),
    enabled: Boolean(id),
    staleTime: 60_000,
    select: (result) => (result.success ? result.data : null),
  });
}

// ── Mutation Hooks ────────────────────────────────────────────

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateProfileAction,
    onSuccess: (result) => {
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      queryClient.invalidateQueries({ queryKey: userKeys.all });
      toast.success("Profil berhasil diperbarui");
    },
    onError: () => toast.error("Gagal memperbarui profil"),
  });
}

export function useDeleteUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteUserAction(id),
    onSuccess: (result) => {
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      queryClient.invalidateQueries({ queryKey: userKeys.lists() });
      toast.success("User berhasil dihapus");
    },
    onError: () => toast.error("Gagal menghapus user"),
  });
}
