#!/usr/bin/env tsx
/**
 * Module scaffolding script.
 * Usage: npm run module:create -- <module-name> [--with-page]
 *
 * Example:
 *   npm run module:create -- products
 *   npm run module:create -- blog-posts --with-page
 */

import fs from "fs";
import path from "path";

// ── Helpers ──────────────────────────────────────────────────────────────────

function toPascal(str: string): string {
  return str
    .split(/[-_\s]+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join("");
}

function toCamel(str: string): string {
  const p = toPascal(str);
  return p.charAt(0).toLowerCase() + p.slice(1);
}

function toKebab(str: string): string {
  return str
    .replace(/([a-z])([A-Z])/g, "$1-$2")
    .replace(/[\s_]+/g, "-")
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "");
}

function writeFile(filePath: string, content: string) {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(filePath, content, "utf-8");
  console.log(`  \x1b[32m✓\x1b[0m ${filePath.replace(ROOT + "/", "")}`);
}

function exists(filePath: string): boolean {
  return fs.existsSync(filePath);
}

// ── Parse args ────────────────────────────────────────────────────────────────

const args = process.argv.slice(2);
const rawName = args.find((a) => !a.startsWith("--"));
const withPage = args.includes("--with-page");

if (!rawName) {
  console.error("\x1b[31m✗\x1b[0m Usage: npm run module:create -- <module-name> [--with-page]");
  console.error("   Example: npm run module:create -- products");
  console.error("   Example: npm run module:create -- blog-posts --with-page");
  process.exit(1);
}

const kebab  = toKebab(rawName);    // blog-posts
const pascal = toPascal(rawName);  // BlogPosts
const camel  = toCamel(rawName);   // blogPosts

if (!/^[a-z][a-z0-9-]*$/.test(kebab)) {
  console.error(`\x1b[31m✗\x1b[0m Invalid module name: "${kebab}". Use lowercase letters, numbers, and hyphens.`);
  process.exit(1);
}

const ROOT = path.resolve(process.cwd());
const MODULE_DIR = path.join(ROOT, "modules", kebab);

if (exists(MODULE_DIR)) {
  console.error(`\x1b[31m✗\x1b[0m Module "${kebab}" already exists at modules/${kebab}/`);
  process.exit(1);
}

console.log(`\n\x1b[1mScaffolding module:\x1b[0m \x1b[36m${kebab}\x1b[0m\n`);

// ── Templates ─────────────────────────────────────────────────────────────────

// schema.ts
writeFile(
  path.join(MODULE_DIR, "schema.ts"),
  `import { z } from "zod";
import { paginationSchema } from "@/lib/validations";

export const create${pascal}Schema = z.object({
  name: z.string().min(1, "Nama wajib diisi").max(255).trim(),
  // TODO: tambahkan fields sesuai kebutuhan
});

export const update${pascal}Schema = create${pascal}Schema.partial();

export const ${camel}ListParamsSchema = paginationSchema.extend({
  search: z.string().optional(),
});

export type Create${pascal}Input = z.infer<typeof create${pascal}Schema>;
export type Update${pascal}Input = z.infer<typeof update${pascal}Schema>;
export type ${pascal}ListParams = z.infer<typeof ${camel}ListParamsSchema>;
`
);

// types.ts
writeFile(
  path.join(MODULE_DIR, "types.ts"),
  `// ViewModels — plain objects returned to the client.
// Dates are serialized to ISO strings. No Prisma types here.

export interface ${pascal}ViewModel {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  // TODO: tambahkan fields sesuai kebutuhan
}

export interface ${pascal}ListResult {
  items: ${pascal}ViewModel[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}
`
);

// model.ts
writeFile(
  path.join(MODULE_DIR, "model.ts"),
  `// Data Access Layer — semua Prisma queries untuk module ${kebab}.
// Hanya actions/*.ts yang boleh import dari sini.
// TODO: pastikan model "${pascal}" sudah ada di prisma/schema.prisma

import { prisma } from "@/db/prisma";
import type { ${pascal}ListParams } from "./${kebab === rawName ? "schema" : "schema"}";
import type { ${pascal}ViewModel, ${pascal}ListResult } from "./types";

const ${pascal.toUpperCase()}_SELECT = {
  id: true,
  name: true,
  createdAt: true,
  updatedAt: true,
  // TODO: sesuaikan dengan fields di Prisma schema
} as const;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function map${pascal}(raw: any): ${pascal}ViewModel {
  return {
    ...raw,
    createdAt: raw.createdAt.toISOString(),
    updatedAt: raw.updatedAt.toISOString(),
  };
}

export async function find${pascal}s(params: ${pascal}ListParams): Promise<${pascal}ListResult> {
  const { page, pageSize, search } = params;
  const skip = (page - 1) * pageSize;

  const where = search
    ? { name: { contains: search, mode: "insensitive" as const } }
    : {};

  // TODO: ganti \`prisma.${camel}\` sesuai nama model di Prisma
  const [items, total] = await prisma.$transaction([
    // @ts-expect-error — ganti ${camel} dengan nama model Prisma yang benar
    prisma.${camel}.findMany({ where, select: ${pascal.toUpperCase()}_SELECT, skip, take: pageSize, orderBy: { createdAt: "desc" } }),
    // @ts-expect-error
    prisma.${camel}.count({ where }),
  ]);

  const totalPages = Math.ceil(total / pageSize);

  return {
    items: (items as unknown[]).map(map${pascal}),
    meta: { page, pageSize, total, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
  };
}

export async function find${pascal}ById(id: string): Promise<${pascal}ViewModel | null> {
  // @ts-expect-error — ganti ${camel} dengan nama model Prisma yang benar
  const item = await prisma.${camel}.findUnique({ where: { id }, select: ${pascal.toUpperCase()}_SELECT });
  return item ? map${pascal}(item as unknown) : null;
}

export async function create${pascal}(data: { name: string }): Promise<${pascal}ViewModel> {
  // @ts-expect-error
  const item = await prisma.${camel}.create({ data, select: ${pascal.toUpperCase()}_SELECT });
  return map${pascal}(item as unknown);
}

export async function update${pascal}ById(id: string, data: Partial<{ name: string }>): Promise<${pascal}ViewModel> {
  // @ts-expect-error
  const item = await prisma.${camel}.update({ where: { id }, data, select: ${pascal.toUpperCase()}_SELECT });
  return map${pascal}(item as unknown);
}

export async function delete${pascal}ById(id: string): Promise<void> {
  // @ts-expect-error
  await prisma.${camel}.delete({ where: { id } });
}
`
);

// actions/get.ts
writeFile(
  path.join(MODULE_DIR, "actions", "get.ts"),
  `"use server";

import { requireSession } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { ${camel}ListParamsSchema } from "@/modules/${kebab}/schema";
import { find${pascal}s, find${pascal}ById } from "@/modules/${kebab}/model";
import type { ActionResult } from "@/types";
import type { ${pascal}ViewModel, ${pascal}ListResult } from "@/modules/${kebab}/types";

export async function get${pascal}sAction(params: unknown): Promise<ActionResult<${pascal}ListResult>> {
  try {
    await requireSession();

    const parsed = ${camel}ListParamsSchema.safeParse(params);
    if (!parsed.success) {
      return { success: false, error: "Parameter tidak valid", fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]> };
    }

    const result = await find${pascal}s(parsed.data);
    return { success: true, data: result };
  } catch (error) {
    if (error instanceof AppError) return { success: false, error: error.message };
    console.error("[get${pascal}sAction]", error);
    return { success: false, error: "Gagal memuat data" };
  }
}

export async function get${pascal}ByIdAction(id: string): Promise<ActionResult<${pascal}ViewModel>> {
  try {
    await requireSession();

    const item = await find${pascal}ById(id);
    if (!item) return { success: false, error: "${pascal} tidak ditemukan" };

    return { success: true, data: item };
  } catch (error) {
    if (error instanceof AppError) return { success: false, error: error.message };
    console.error("[get${pascal}ByIdAction]", error);
    return { success: false, error: "Gagal memuat data" };
  }
}
`
);

// actions/create.ts
writeFile(
  path.join(MODULE_DIR, "actions", "create.ts"),
  `"use server";

import { requireSession } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { create${pascal}Schema, type Create${pascal}Input } from "@/modules/${kebab}/schema";
import { create${pascal} } from "@/modules/${kebab}/model";
import type { ActionResult } from "@/types";
import type { ${pascal}ViewModel } from "@/modules/${kebab}/types";

export async function create${pascal}Action(input: Create${pascal}Input): Promise<ActionResult<${pascal}ViewModel>> {
  try {
    await requireSession();

    const parsed = create${pascal}Schema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Data tidak valid", fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]> };
    }

    const item = await create${pascal}(parsed.data);
    return { success: true, data: item };
  } catch (error) {
    if (error instanceof AppError) return { success: false, error: error.message };
    console.error("[create${pascal}Action]", error);
    return { success: false, error: "Gagal membuat data" };
  }
}
`
);

// actions/update.ts
writeFile(
  path.join(MODULE_DIR, "actions", "update.ts"),
  `"use server";

import { requireSession } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { update${pascal}Schema, type Update${pascal}Input } from "@/modules/${kebab}/schema";
import { find${pascal}ById, update${pascal}ById } from "@/modules/${kebab}/model";
import type { ActionResult } from "@/types";
import type { ${pascal}ViewModel } from "@/modules/${kebab}/types";

export async function update${pascal}Action(
  id: string,
  input: Update${pascal}Input
): Promise<ActionResult<${pascal}ViewModel>> {
  try {
    await requireSession();

    const parsed = update${pascal}Schema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Data tidak valid", fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]> };
    }

    const existing = await find${pascal}ById(id);
    if (!existing) throw AppError.notFound("${pascal}");

    const item = await update${pascal}ById(id, parsed.data);
    return { success: true, data: item };
  } catch (error) {
    if (error instanceof AppError) return { success: false, error: error.message };
    console.error("[update${pascal}Action]", error);
    return { success: false, error: "Gagal memperbarui data" };
  }
}
`
);

// actions/delete.ts
writeFile(
  path.join(MODULE_DIR, "actions", "delete.ts"),
  `"use server";

import { requireSession } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { find${pascal}ById, delete${pascal}ById } from "@/modules/${kebab}/model";
import type { ActionResult } from "@/types";

export async function delete${pascal}Action(id: string): Promise<ActionResult<null>> {
  try {
    await requireSession();

    const existing = await find${pascal}ById(id);
    if (!existing) throw AppError.notFound("${pascal}");

    await delete${pascal}ById(id);
    return { success: true, data: null };
  } catch (error) {
    if (error instanceof AppError) return { success: false, error: error.message };
    console.error("[delete${pascal}Action]", error);
    return { success: false, error: "Gagal menghapus data" };
  }
}
`
);

// hooks.ts
writeFile(
  path.join(MODULE_DIR, "hooks.ts"),
  `"use client";

import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { toast } from "sonner";
import { get${pascal}sAction, get${pascal}ByIdAction } from "./actions/get";
import { create${pascal}Action } from "./actions/create";
import { update${pascal}Action } from "./actions/update";
import { delete${pascal}Action } from "./actions/delete";
import type { ${pascal}ListParams } from "./${kebab === rawName ? "schema" : "schema"}";
import type { Create${pascal}Input, Update${pascal}Input } from "./schema";

// ── Query Keys ────────────────────────────────────────────────────────────────

export const ${camel}Keys = {
  all: ["${kebab}"] as const,
  lists: () => [...${camel}Keys.all, "list"] as const,
  list: (params: ${pascal}ListParams) => [...${camel}Keys.lists(), params] as const,
  details: () => [...${camel}Keys.all, "detail"] as const,
  detail: (id: string) => [...${camel}Keys.details(), id] as const,
};

// ── Query Hooks ───────────────────────────────────────────────────────────────

export function use${pascal}s(params: ${pascal}ListParams = { page: 1, pageSize: 20 }) {
  return useQuery({
    queryKey: ${camel}Keys.list(params),
    queryFn: () => get${pascal}sAction(params),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    select: (result) => (result.success ? result.data : null),
  });
}

export function use${pascal}(id: string) {
  return useQuery({
    queryKey: ${camel}Keys.detail(id),
    queryFn: () => get${pascal}ByIdAction(id),
    enabled: Boolean(id),
    staleTime: 60_000,
    select: (result) => (result.success ? result.data : null),
  });
}

// ── Mutation Hooks ────────────────────────────────────────────────────────────

export function useCreate${pascal}() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Create${pascal}Input) => create${pascal}Action(data),
    onSuccess: (result) => {
      if (!result.success) { toast.error(result.error); return; }
      queryClient.invalidateQueries({ queryKey: ${camel}Keys.lists() });
      toast.success("${pascal} berhasil dibuat");
    },
    onError: () => toast.error("Gagal membuat ${camel}"),
  });
}

export function useUpdate${pascal}() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Update${pascal}Input }) =>
      update${pascal}Action(id, data),
    onSuccess: (result, { id }) => {
      if (!result.success) { toast.error(result.error); return; }
      queryClient.invalidateQueries({ queryKey: ${camel}Keys.lists() });
      queryClient.invalidateQueries({ queryKey: ${camel}Keys.detail(id) });
      toast.success("${pascal} berhasil diperbarui");
    },
    onError: () => toast.error("Gagal memperbarui ${camel}"),
  });
}

export function useDelete${pascal}() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => delete${pascal}Action(id),
    onSuccess: (result) => {
      if (!result.success) { toast.error(result.error); return; }
      queryClient.invalidateQueries({ queryKey: ${camel}Keys.lists() });
      toast.success("${pascal} berhasil dihapus");
    },
    onError: () => toast.error("Gagal menghapus ${camel}"),
  });
}
`
);

// components/[Pascal]Table.tsx
writeFile(
  path.join(MODULE_DIR, "components", `${pascal}Table.tsx`),
  `"use client";

import { useState } from "react";
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { use${pascal}s, useDelete${pascal} } from "@/modules/${kebab}/hooks";
import { formatDate } from "@/lib/utils";
import type { ${pascal}ListParams } from "@/modules/${kebab}/schema";
import type { ${pascal}ViewModel } from "@/modules/${kebab}/types";

export function ${pascal}Table() {
  const [params, setParams] = useState<${pascal}ListParams>({ page: 1, pageSize: 20 });
  const [confirmDelete, setConfirmDelete] = useState<${pascal}ViewModel | null>(null);

  const { data, isLoading } = use${pascal}s(params);
  const delete${pascal} = useDelete${pascal}();

  function handleDelete() {
    if (!confirmDelete) return;
    delete${pascal}.mutate(confirmDelete.id, {
      onSuccess: (result) => { if (result.success) setConfirmDelete(null); },
    });
  }

  if (isLoading) return <${pascal}TableSkeleton />;

  if (!data?.items.length) {
    return <EmptyState title="Tidak ada ${camel}" description="Belum ada ${camel} yang tersedia." />;
  }

  return (
    <>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nama</TableHead>
              <TableHead>Dibuat</TableHead>
              <TableHead className="w-[50px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="font-medium">{item.name}</TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {formatDate(item.createdAt)}
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => {/* TODO: open edit form */}}>
                        <Pencil className="h-4 w-4" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onClick={() => setConfirmDelete(item)}
                      >
                        <Trash2 className="h-4 w-4" />
                        Hapus
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {data.meta.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {data.items.length} dari {data.meta.total} ${camel}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={!data.meta.hasPrev}
              onClick={() => setParams((p) => ({ ...p, page: p.page - 1 }))}>
              Sebelumnya
            </Button>
            <span className="flex items-center text-sm px-2">
              {data.meta.page} / {data.meta.totalPages}
            </span>
            <Button variant="outline" size="sm" disabled={!data.meta.hasNext}
              onClick={() => setParams((p) => ({ ...p, page: p.page + 1 }))}>
              Berikutnya
            </Button>
          </div>
        </div>
      )}

      {/* Confirm Delete */}
      <Dialog open={!!confirmDelete} onOpenChange={() => setConfirmDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hapus ${pascal}</DialogTitle>
            <DialogDescription>
              Yakin ingin menghapus <strong>{confirmDelete?.name}</strong>? Tindakan ini tidak bisa dibatalkan.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDelete(null)}>Batal</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={delete${pascal}.isPending}>
              {delete${pascal}.isPending ? "Menghapus..." : "Hapus"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function ${pascal}TableSkeleton() {
  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nama</TableHead>
            <TableHead>Dibuat</TableHead>
            <TableHead className="w-[50px]" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: 5 }).map((_, i) => (
            <TableRow key={i}>
              <TableCell><Skeleton className="h-4 w-40" /></TableCell>
              <TableCell><Skeleton className="h-4 w-24" /></TableCell>
              <TableCell><Skeleton className="h-8 w-8" /></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
`
);

// components/[Pascal]Form.tsx
writeFile(
  path.join(MODULE_DIR, "components", `${pascal}Form.tsx`),
  `"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useCreate${pascal} } from "@/modules/${kebab}/hooks";
import { create${pascal}Schema, type Create${pascal}Input } from "@/modules/${kebab}/schema";

interface ${pascal}FormProps {
  onSuccess?: () => void;
}

export function ${pascal}Form({ onSuccess }: ${pascal}FormProps) {
  const create${pascal} = useCreate${pascal}();

  const form = useForm<Create${pascal}Input>({
    resolver: zodResolver(create${pascal}Schema),
    defaultValues: { name: "" },
  });

  function onSubmit(data: Create${pascal}Input) {
    create${pascal}.mutate(data, {
      onSuccess: (result) => {
        if (result.success) {
          form.reset();
          onSuccess?.();
        }
      },
    });
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nama</FormLabel>
              <FormControl>
                <Input placeholder="Masukkan nama..." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {/* TODO: tambahkan fields lain sesuai schema */}

        <div className="flex justify-end pt-2">
          <Button type="submit" disabled={create${pascal}.isPending}>
            {create${pascal}.isPending ? "Menyimpan..." : "Simpan"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
`
);

// Optional: app page
if (withPage) {
  const PAGE_DIR = path.join(ROOT, "app", "(dashboard)", kebab);
  if (exists(PAGE_DIR)) {
    console.log(`\n  \x1b[33m⚠\x1b[0m  Page app/(dashboard)/${kebab}/ already exists, skipping.`);
  } else {
    writeFile(
      path.join(PAGE_DIR, "page.tsx"),
      `import type { Metadata } from "next";
import { ${pascal}Table } from "@/modules/${kebab}/components/${pascal}Table";

export const metadata: Metadata = { title: "${pascal}" };

export default function ${pascal}Page() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">${pascal}</h1>
        <p className="text-muted-foreground">Kelola data ${camel}</p>
      </div>
      <${pascal}Table />
    </div>
  );
}
`
    );
  }
}

// ── Summary ────────────────────────────────────────────────────────────────────

const fileCount = withPage ? 9 : 8;
console.log(`\n\x1b[1m✅ Module \x1b[36m${kebab}\x1b[0m\x1b[1m selesai!\x1b[0m ${fileCount} files generated.\n`);
console.log("\x1b[1mChecklist setelah generate:\x1b[0m");
console.log(`  1. Tambahkan model \x1b[33m${pascal}\x1b[0m di \x1b[33mprisma/schema.prisma\x1b[0m`);
console.log(`  2. Jalankan \x1b[33mnpm run db:migrate\x1b[0m`);
console.log(`  3. Update fields di \x1b[33mmodules/${kebab}/schema.ts\x1b[0m`);
console.log(`  4. Update \x1b[33mmodules/${kebab}/model.ts\x1b[0m (hapus @ts-expect-error setelah Prisma generate)`);
console.log(`  5. Tambahkan nav item di \x1b[33mcomponents/layout/AppSidebar.tsx\x1b[0m\n`);

if (withPage) {
  console.log(`  Page tersedia di: \x1b[36mhttp://localhost:3000/${kebab}\x1b[0m\n`);
}
