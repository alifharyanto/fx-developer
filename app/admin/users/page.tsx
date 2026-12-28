"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Ban,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  AdminApiError,
  apiRequest,
  clearAdminSession,
  formatShortDate,
  type AdminUserItem,
} from "@/lib/api";

export default function AdminUsersPage() {
  const router = useRouter();
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "banned">("all");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const qs = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : "";
      const data = await apiRequest<{ users: AdminUserItem[] }>(`/admin/users${qs}`, {
        adminAuth: true,
      });
      setUsers(data.users ?? []);
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 401) {
        clearAdminSession();
        router.replace("/admin/login");
        return;
      }
      toast.error(err instanceof Error ? err.message : "Gagal memuat pengguna.");
    } finally {
      setLoading(false);
    }
  }, [query, router]);

  useEffect(() => {
    const timer = setTimeout(() => void loadUsers(), 200);
    return () => clearTimeout(timer);
  }, [loadUsers]);

  const counts = useMemo(() => {
    const banned = users.filter((u) => u.isBanned).length;
    const active = users.length - banned;
    const sessions = users.reduce((s, u) => s + (u.activeSessions || 0), 0);
    return { total: users.length, active, banned, sessions };
  }, [users]);

  const visibleUsers = useMemo(() => {
    if (statusFilter === "banned") return users.filter((u) => u.isBanned);
    if (statusFilter === "active") return users.filter((u) => !u.isBanned);
    return users;
  }, [users, statusFilter]);

  return (
    <AdminShell
      title="Pengguna"
      description="Kelola seluruh akun terdaftar, lihat riwayat tontonan, ban, atau ubah detail akun."
      actions={
        <Button variant="outline" size="sm" onClick={() => void loadUsers()} disabled={loading}>
          <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Segarkan
        </Button>
      }
    >
      <div className="space-y-6">
        {/* Mini KPI strip */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-1">
              <CardTitle className="text-xs font-medium text-zinc-500">Total Akun</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold">{counts.total}</CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-1">
              <CardTitle className="text-xs font-medium text-zinc-500">Akun Aktif</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold text-emerald-700">{counts.active}</CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-1">
              <CardTitle className="text-xs font-medium text-zinc-500">Dibanned</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold text-red-600">{counts.banned}</CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-1">
              <CardTitle className="text-xs font-medium text-zinc-500">Sesi Aktif</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold">{counts.sessions}</CardContent>
          </Card>
        </div>

        {/* Search & Filter */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-sm flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama atau email pengguna..."
              className="bg-white pl-9"
            />
          </div>
          <div className="flex gap-1.5">
            {(
              [
                { key: "all", label: "Semua" },
                { key: "active", label: "Aktif" },
                { key: "banned", label: "Dibanned" },
              ] as const
            ).map((f) => (
              <Button
                key={f.key}
                size="sm"
                variant={statusFilter === f.key ? "default" : "outline"}
                onClick={() => setStatusFilter(f.key)}
              >
                {f.label}
              </Button>
            ))}
          </div>
        </div>

        {/* Users Table — tombol aksi diganti Detail -> /detail/akun/user/[id] */}
        <Card className="overflow-hidden">
          <CardContent className="p-0">
            {loading && users.length === 0 ? (
              <div className="flex min-h-[240px] items-center justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-zinc-500" />
              </div>
            ) : visibleUsers.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-16 text-center text-zinc-500">
                <Users className="h-8 w-8 text-zinc-300" />
                <p className="text-sm">Tidak ada pengguna ditemukan.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-500 uppercase">
                    <tr>
                      <th className="px-5 py-3">Pengguna</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Sesi</th>
                      <th className="px-4 py-3">Terdaftar</th>
                      <th className="px-5 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {visibleUsers.map((user) => (
                      <tr key={user.id} className="transition hover:bg-zinc-50/70">
                        <td className="px-5 py-3.5">
                          <div className="font-semibold text-zinc-950">{user.fullName}</div>
                          <div className="text-xs text-zinc-500">{user.email}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          {user.emailVerified ? (
                            <Badge className="gap-1 bg-emerald-100 text-emerald-800 hover:bg-emerald-100">
                              <CheckCircle2 className="h-3 w-3" />
                              Terverifikasi
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-zinc-500">
                              Belum
                            </Badge>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          {user.isBanned ? (
                            <Badge variant="destructive" className="gap-1">
                              <Ban className="h-3 w-3" />
                              Dibanned
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="border-emerald-200 text-emerald-700">
                              Aktif
                            </Badge>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-xs font-semibold tabular-nums">
                          {user.activeSessions} perangkat
                        </td>
                        <td className="px-4 py-3.5 text-xs text-zinc-500">
                          {formatShortDate(user.createdAt)}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <Button size="sm" variant="outline" asChild>
                            <Link href={`/detail/akun/user/${user.id}`}>
                              Detail
                              <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                            </Link>
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminShell>
  );
}
