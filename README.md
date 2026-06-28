# bub-template

Full-stack Next.js starter template. Clone → install → dev.

**Stack:** Next.js 15 · TypeScript 5 (strict) · Tailwind CSS v4 · shadcn/ui · TanStack Query v5 · Zod v3 · NextAuth.js v5 · Prisma 6 · PostgreSQL

---

## Quick Start

```bash
# 1. Clone
git clone <repo-url> my-app
cd my-app

# 2. Install
npm install

# 3. Environment
cp .env.example .env.local
# → Edit .env.local (lihat bagian Environment Variables)

# 4. Database
npm run db:migrate
npm run db:seed

# 5. Dev
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000)

**Seed credentials:**
| Email | Password | Role |
|---|---|---|
| admin@example.com | Admin123! | ADMIN |
| user@example.com | User1234! | USER |

---

## Environment Variables

```env
# App
NEXT_PUBLIC_APP_URL="http://localhost:3000"

# Database PostgreSQL
DATABASE_URL="postgresql://user:password@localhost:5432/myapp_db"

# NextAuth — generate secret: openssl rand -base64 32
AUTH_SECRET="your-secret"
AUTH_URL="http://localhost:3000"

# Google OAuth — https://console.cloud.google.com
AUTH_GOOGLE_ID="your-google-client-id"
AUTH_GOOGLE_SECRET="your-google-client-secret"
```

---

## Project Structure

```
bub-template/
│
├── app/                          # Next.js App Router
│   ├── api/auth/[...nextauth]/   # NextAuth route handler
│   ├── (auth)/                   # Login, Register pages (no sidebar)
│   ├── (dashboard)/              # Protected pages (with sidebar)
│   │   ├── dashboard/            # Dashboard home
│   │   ├── dashboard/users/      # User management (Admin)
│   │   └── profile/              # Edit profile
│   └── (marketing)/              # Public / landing page
│
├── modules/                      # Feature modules — satu folder per fitur
│   └── users/                    # Contoh module lengkap
│       ├── actions/              # Server Actions ("use server")
│       │   ├── get.ts
│       │   ├── create.ts
│       │   ├── update.ts
│       │   └── delete.ts
│       ├── components/           # React components khusus modul ini
│       │   ├── UserTable.tsx
│       │   └── UserForm.tsx
│       ├── model.ts              # Prisma queries (Data Access Layer)
│       ├── hooks.ts              # TanStack Query hooks + query keys
│       ├── schema.ts             # Zod validation schemas
│       └── types.ts              # TypeScript ViewModels
│
├── components/
│   ├── ui/                       # shadcn/ui components
│   ├── layout/                   # AppHeader, AppSidebar
│   └── common/                   # EmptyState, LoadingSpinner
│
├── core/
│   ├── auth/
│   │   ├── auth.config.ts        # Edge-safe config (untuk middleware)
│   │   └── auth.ts               # Full config dengan Prisma adapter
│   └── providers/                # QueryProvider, SessionProvider, ThemeProvider
│
├── lib/
│   ├── auth.ts                   # requireSession(), requireRole()
│   ├── errors.ts                 # AppError class
│   ├── validations.ts            # Shared Zod schemas (pagination, email, dll)
│   ├── rate-limit.ts             # Rate limiter sederhana
│   └── utils.ts                  # cn(), formatDate(), getInitials(), dll
│
├── types/
│   ├── index.ts                  # ActionResult<T>, SessionUser, PaginationMeta
│   └── next-auth.d.ts            # NextAuth type augmentation
│
├── db/
│   ├── prisma.ts                 # Prisma singleton
│   └── seed.ts                   # Seed data
│
├── prisma/
│   └── schema.prisma             # Database schema
│
├── scripts/
│   └── create-module.ts          # CLI scaffolding tool
│
└── middleware.ts                 # Route protection (edge runtime)
```

---

## NPM Scripts

```bash
# Development
npm run dev              # Next.js dev server (Turbopack)
npm run build            # Production build
npm run start            # Production server
npm run lint             # ESLint

# Database
npm run db:migrate       # Buat dan jalankan migration baru
npm run db:migrate:prod  # Jalankan migration di production
npm run db:push          # Push schema tanpa migration (dev only)
npm run db:seed          # Seed data awal
npm run db:studio        # Buka Prisma Studio
npm run db:generate      # Generate Prisma Client
npm run db:reset         # Reset DB + seed ulang

# Scaffolding
npm run module:create -- <nama>             # Buat module baru
npm run module:create -- <nama> --with-page # + buat page dashboard
```

---

## Membuat Module Baru

Jalankan satu command untuk generate semua boilerplate:

```bash
npm run module:create -- products
npm run module:create -- blog-posts --with-page
```

Yang di-generate:

```
modules/products/
├── schema.ts          ← Zod schemas
├── types.ts           ← ViewModels
├── model.ts           ← Prisma queries (DAL)
├── hooks.ts           ← TanStack Query hooks
├── actions/
│   ├── get.ts
│   ├── create.ts
│   ├── update.ts
│   └── delete.ts
└── components/
    ├── ProductsTable.tsx
    └── ProductsForm.tsx
```

**Checklist setelah generate:**

1. **Tambah model Prisma** di `prisma/schema.prisma`
2. **Migrate:** `npm run db:migrate`
3. **Update fields** di `modules/[nama]/schema.ts` dan `types.ts`
4. **Update model.ts** — hapus `@ts-expect-error` setelah Prisma generate
5. **Tambah nav item** di `components/layout/AppSidebar.tsx`

---

## Arsitektur & Pattern

### Data Flow

```
Client Component
    │  useXxx() hook
    ▼
TanStack Query (cache layer)
    │  queryFn / mutationFn
    ▼
Server Action  [modules/[feature]/actions/*.ts]
    │  requireSession() → validate input (Zod) → call model
    ▼
Model / DAL  [modules/[feature]/model.ts]
    │  Prisma queries
    ▼
PostgreSQL Database
```

### ActionResult — Return type semua Server Actions

Semua server action mengembalikan `ActionResult<T>`:

```typescript
type ActionResult<T = null> =
  | { success: true; data: T }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };
```

**Di component:**
```typescript
const result = await createProductAction(data);
if (!result.success) {
  toast.error(result.error);
  return;
}
// result.data tersedia di sini
```

### AppError — Error handling terpusat

Semua error dilempar sebagai `AppError` di `lib/errors.ts`:

```typescript
import { AppError } from "@/lib/errors";

// Di server action atau model:
throw AppError.notFound("Product");
throw AppError.unauthorized();
throw AppError.forbidden();
throw AppError.duplicate("Email");
throw AppError.validation("Data tidak valid", { name: ["Nama wajib diisi"] });
```

**Pattern di server action:**
```typescript
try {
  // ... logic
} catch (error) {
  if (error instanceof AppError) {
    return { success: false, error: error.message };
  }
  console.error("[actionName]", error);
  return { success: false, error: "Terjadi kesalahan internal" };
}
```

### Query Keys — Co-located di setiap module

Query keys tidak disentralkan — tiap module punya factory sendiri di `hooks.ts`:

```typescript
// modules/products/hooks.ts
export const productKeys = {
  all:     ["products"] as const,
  lists:   () => [...productKeys.all, "list"] as const,
  list:    (params) => [...productKeys.lists(), params] as const,
  details: () => [...productKeys.all, "detail"] as const,
  detail:  (id) => [...productKeys.details(), id] as const,
};
```

Keuntungan: kalau module dihapus, semua terkait (keys, hooks, actions) ikut hilang. Tidak ada orphan keys di central file.

### Model (DAL) — Prisma queries terisolasi

Komponen dan hooks **tidak pernah** import `prisma` langsung. Semua query ada di `model.ts`:

```typescript
// ✅ Benar
import { findProducts } from "@/modules/products/model";

// ❌ Salah — jangan import prisma dari component/hook
import { prisma } from "@/db/prisma";
```

### ViewModels — Tidak ada Prisma types di client

`types.ts` mendefinisikan ViewModel dengan `Date` sudah dikonversi ke `string`:

```typescript
// types.ts
export interface ProductViewModel {
  id: string;
  name: string;
  createdAt: string;   // ISO string, bukan Date
  updatedAt: string;
}
```

`model.ts` melakukan mapping sebelum return:

```typescript
function mapProduct(raw: PrismaProduct): ProductViewModel {
  return {
    ...raw,
    createdAt: raw.createdAt.toISOString(),
    updatedAt: raw.updatedAt.toISOString(),
  };
}
```

Ini mencegah hydration error dan memastikan Prisma tidak leak ke client.

### Auth — requireSession & requireRole

```typescript
import { requireSession, requireRole } from "@/lib/auth";

// Hanya butuh login
const session = await requireSession();
// → { id, name, email, image, role }

// Hanya ADMIN
const session = await requireRole("ADMIN");

// Lempar AppError.unauthorized() jika tidak login
// Lempar AppError.forbidden() jika role tidak sesuai
```

---

## Auth

Template menggunakan **NextAuth.js v5** dengan dua provider:

- **Google OAuth** — login dengan akun Google
- **Credentials** — email + password (bcrypt, min 8 char, 1 kapital, 1 angka)

Dua file konfigurasi:

| File | Keterangan |
|---|---|
| `core/auth/auth.config.ts` | Edge-safe — dipakai di `middleware.ts` (tanpa Prisma) |
| `core/auth/auth.ts` | Full config — dipakai di server components & actions |

Session menggunakan **JWT strategy** (tidak ada tabel sessions di DB).

---

## Prisma Schema

Schema dasar yang sudah include (di `prisma/schema.prisma`):

- `User` — auth user dengan field `role` (USER / ADMIN)
- `Account` — OAuth accounts (dikelola NextAuth)
- `VerificationToken` — email verification tokens (dikelola NextAuth)
- `Profile` — data profil tambahan (bio, phone, address)

**Menambah model baru:**

```prisma
model Product {
  id        String   @id @default(cuid())
  name      String
  price     Decimal  @db.Decimal(10, 2)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@map("products")
}
```

Lalu:
```bash
npm run db:migrate
npm run db:generate
```

---

## Menambah shadcn Component

Template sudah include komponen paling umum. Untuk menambah yang baru:

```bash
npx shadcn add <component-name>

# Contoh:
npx shadcn add select
npx shadcn add textarea
npx shadcn add tabs
npx shadcn add date-picker
```

Komponen akan di-generate di `components/ui/`.

---

## Dark Mode

Dark mode bawaan menggunakan `next-themes`. Toggle ada di `AppHeader`.

Kelas Tailwind dark mode menggunakan prefix `dark:`:

```tsx
<div className="bg-white dark:bg-gray-900">
  <p className="text-gray-900 dark:text-gray-100">Hello</p>
</div>
```

---

## Rate Limiting

`lib/rate-limit.ts` menyediakan simple in-memory rate limiter.

> ⚠️ **Untuk production/serverless** (Vercel, dll): in-memory rate limiter tidak bekerja di multiple instances. Ganti dengan [@upstash/ratelimit](https://github.com/upstash/ratelimit).

```typescript
import { rateLimit, RATE_LIMITS } from "@/lib/rate-limit";

// Di API route atau server action
const result = rateLimit(`login:${ip}`, RATE_LIMITS.AUTH_LOGIN);
if (!result.success) {
  return { success: false, error: "Terlalu banyak percobaan, coba lagi nanti" };
}
```

Preset yang tersedia:

| Preset | Limit |
|---|---|
| `AUTH_LOGIN` | 5 request / 15 menit |
| `AUTH_REGISTER` | 3 request / jam |
| `API_DEFAULT` | 60 request / menit |
| `UPLOAD` | 10 request / menit |

---

## Utility Functions (`lib/utils.ts`)

```typescript
import { cn, formatDate, formatDateTime, formatRelativeTime,
         slugify, truncate, getInitials, serializeForClient } from "@/lib/utils";

cn("px-4", isActive && "bg-primary")        // → class merging (clsx + tailwind-merge)
formatDate("2025-01-15")                     // → "15 Januari 2025"
formatDateTime("2025-01-15T10:30:00")        // → "15 Jan 2025, 10.30"
formatRelativeTime("2025-01-15T10:30:00")    // → "2 jam lalu"
slugify("Hello World!")                      // → "hello-world"
truncate("Long text...", 50)                 // → "Long text…"
getInitials("Budi Santoso")                  // → "BS"
serializeForClient(prismaObject)             // → JSON-safe plain object
```

---

## Deployment

### Vercel (recommended)

1. Push ke GitHub
2. Import di [vercel.com](https://vercel.com)
3. Set environment variables di Vercel dashboard
4. Set `AUTH_URL` ke production URL: `https://your-app.vercel.app`

**Jalankan migration sebelum deploy:**
```bash
npm run db:migrate:prod
```

### Environment untuk production

```env
NODE_ENV=production
NEXT_PUBLIC_APP_URL=https://your-app.vercel.app
DATABASE_URL=postgresql://...       # Connection pooling URL
AUTH_SECRET=<random-32-bytes>
AUTH_URL=https://your-app.vercel.app
AUTH_GOOGLE_ID=...
AUTH_GOOGLE_SECRET=...
```

---

## Struktur Folder untuk Project Baru

Ketika membuat project baru dari template ini, hapus contoh module `users` yang hanya untuk referensi dan mulai dengan module sesuai domain:

```bash
# Clone template
git clone <template-url> nama-project
cd nama-project

# Hapus module contoh jika tidak diperlukan
rm -rf modules/users
rm -rf app/\(dashboard\)/dashboard/users

# Buat module pertama
npm run module:create -- products --with-page
npm run module:create -- categories --with-page
```

---

## Konvensi

| Hal | Aturan |
|---|---|
| Module folder | `kebab-case` → `modules/blog-posts/` |
| Component | `PascalCase` → `BlogPostsTable.tsx` |
| Server Action | prefix action → `createBlogPostAction()` |
| Query key | camelCase factory → `blogPostKeys.list(params)` |
| Zod schema | prefix schema → `createBlogPostSchema` |
| ViewModel | suffix ViewModel → `BlogPostViewModel` |
| `"use server"` | hanya di `modules/*/actions/*.ts` |
| `"use client"` | hanya kalau pakai React hooks / event handlers |
| Prisma import | hanya di `db/prisma.ts` dan `modules/*/model.ts` |

---

## Tech Stack Details

| Package | Version | Kegunaan |
|---|---|---|
| Next.js | ^15 | Framework (App Router) |
| React | ^19 | UI library |
| TypeScript | ^5 (strict) | Type safety |
| Tailwind CSS | ^4 | Styling |
| shadcn/ui | latest | UI components |
| TanStack Query | ^5 | Server state management |
| Zod | ^3 | Schema validation |
| NextAuth.js | ^5 (beta) | Authentication |
| Prisma | ^6 | ORM |
| bcryptjs | ^3 | Password hashing |
| next-themes | ^0.4 | Dark mode |
| sonner | ^2 | Toast notifications |
| lucide-react | latest | Icons |
