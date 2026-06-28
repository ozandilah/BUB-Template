import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <div className="min-h-svh flex flex-col items-center justify-center gap-8 p-6 text-center">
      <div className="space-y-4 max-w-2xl">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          bub-template
        </h1>
        <p className="text-lg text-muted-foreground">
          Full-stack Next.js starter · NextAuth · Prisma · TanStack Query · Zod · shadcn/ui
        </p>
      </div>

      <div className="flex flex-wrap gap-3 justify-center">
        <Button asChild size="lg">
          <Link href="/login">Masuk</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/register">Daftar</Link>
        </Button>
      </div>

      <p className="text-xs text-muted-foreground">
        Seed credentials · admin@example.com / Admin123! · user@example.com / User1234!
      </p>
    </div>
  );
}
