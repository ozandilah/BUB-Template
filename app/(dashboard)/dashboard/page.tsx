import type { Metadata } from "next";
import { auth } from "@/core/auth/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const session = await auth();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Halo, {session?.user.name ?? "User"} 👋
        </h1>
        <p className="text-muted-foreground">Selamat datang di BubApp</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Total User</CardTitle>
            <CardDescription>Semua user terdaftar</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">—</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Role Kamu</CardTitle>
            <CardDescription>Hak akses saat ini</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{session?.user.role}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Status Email</CardTitle>
            <CardDescription>Verifikasi akun</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm font-medium text-green-600">Terverifikasi</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
