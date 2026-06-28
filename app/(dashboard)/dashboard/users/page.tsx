import type { Metadata } from "next";
import { UserTable } from "@/modules/users/components/UserTable";

export const metadata: Metadata = { title: "Manajemen User" };

export default function UsersPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Manajemen User</h1>
        <p className="text-muted-foreground">Kelola semua user terdaftar</p>
      </div>
      <UserTable />
    </div>
  );
}
