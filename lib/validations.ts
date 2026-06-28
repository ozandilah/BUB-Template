// Shared Zod schemas reused across multiple modules.
// Module-specific schemas live in modules/[feature]/schema.ts

import { z } from "zod";

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const idSchema = z.object({
  id: z.string().cuid("ID tidak valid"),
});

export const emailSchema = z
  .string()
  .email("Format email tidak valid")
  .toLowerCase()
  .trim();

export const passwordSchema = z
  .string()
  .min(8, "Password minimal 8 karakter")
  .regex(/[A-Z]/, "Harus ada minimal 1 huruf kapital")
  .regex(/[0-9]/, "Harus ada minimal 1 angka");

export const phoneSchema = z
  .string()
  .regex(
    /^(\+62|62|0)[0-9]{9,12}$/,
    "Format nomor tidak valid (contoh: 08123456789)"
  )
  .optional()
  .nullable();

export const sortOrderSchema = z.enum(["asc", "desc"]).default("desc");

export type PaginationInput = z.infer<typeof paginationSchema>;
export type IdInput = z.infer<typeof idSchema>;
