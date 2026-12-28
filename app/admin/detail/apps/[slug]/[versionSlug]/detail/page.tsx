"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Ban,
  CheckCircle2,
  Loader2,
  Monitor,
  Save,
  ShieldAlert,
  Smartphone,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  AdminApiError,
  apiRequest,
  clearAdminSession,
  formatShortDate,
} from "@/lib/api";

interface VersionDetailResponse {
  appName: string;
  latestVersion: string;
  version: string;
  versionSlug: string;
  isBlocked: boolean;
  blockMessage: string;
  users: Array<{
    id: string;
    email: string;
    fullName: string;
    emailVerified: boolean;
    isBanned: boolean;
    accessStatus: string;
    appVersion: string;
    buildNumber: string;
    platform: string;
    deviceModel: string;
    osVersion: string;
    lastIp: string | null;
    lastSeenAt: string;
  }>;
}

function VersionDetailContent() {
  const params = useParams<{ slug: string; versionSlug: string }>();
  const router = useRouter();
  const slug = String(params?.slug ?? "").trim().toLowerCase();
  const versionSlug = String(params?.versionSlug ?? "").trim().toLowerCase();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [data, setData] = useState<VersionDetailResponse | null>(null);
  const [isBlocked, setIsBlocked] = useState(false);
  const [blockMessage, setBlockMessage] = useState("");

  const loadDetail = useCallback(async () => {
    if (!slug || !versionSlug) return;
    setLoading(true);
    try {
      const res = await apiRequest<VersionDetailResponse>(
        `/admin/apps/${slug}/versions/${versionSlug}/users`,
        { adminAuth: true },
      );
      setData(res);
      setIsBlocked(Boolean(res.isBlocked));
      setBlockMessage(res.blockMessage ?? "");
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 401) {
        clearAdminSession();
        router.replace("/admin/login");
        return;
      }
      toast.error(err instanceof Error ? err.message : "Gagal memuat detail versi.");
    } finally {
      setLoading(false);
    }
  }, [slug, versionSlug, router]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const handleSaveBlock = async (overrideBlocked?: boolean) => {
    const next = overrideBlocked ?? isBlocked;
    setSaving(true);
    try {
      await apiRequest(`/admin/apps/${slug}/versions/${versionSlug}/toggle`, {
        method: "PATCH",
        adminAuth: true,
        body: JSON.stringify({
          isBlocked: next,
          blockMessage: blockMessage.trim(),
        }),
      });
      setIsBlocked(next);
      toast.success(
        next
          ? `Versi ${data?.version || versionSlug} dinonaktifkan (offline).`
          : `Versi ${data?.version || versionSlug} kembali aktif.`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menyimpan status versi.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      title={`Versi v${data?.version || versionSlug.replace(/^v/i, "").replace(/-/g, ".")}`}
      description={data ? `${data.appName} · ${data.users.length} pengguna aktif di versi ini` : slug}
      actions={
        <Button variant="outline" size="sm" asChild>
          <Link href={`/admin/detail/apps/${slug}`}>
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
            Kembali ke Aplikasi
          </Link>
        </Button>
      }
    >
      {loading ? (
        <div className="flex min-h-[300px] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-zinc-500" />
        </div>
      ) : !data ? (
        <Card>
          <CardContent className="py-16 text-center text-sm text-zinc-500">
            Data versi tidak ditemukan.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Toggle Offline / Larang Akses untuk versi ini */}
          <Card className={isBlocked ? "border-red-200 bg-red-50/60" : "bg-white"}>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <CardTitle className="text-base">
                    {isBlocked ? "Versi Ini Sedang Offline / Dilarang Akses" : "Versi Ini Aktif"}
                  </CardTitle>
                  <CardDescription>
                    Bila dinonaktifkan, seluruh pengguna yang masih berada di versi v{data.version} akan langsung diarahkan ke layar pembaruan.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-semibold text-zinc-700">
                    {isBlocked ? "Offline" : "Aktif"}
                  </span>
                  <Switch
                    disabled={saving}
                    checked={isBlocked}
                    onCheckedChange={(checked) => void handleSaveBlock(checked)}
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1.5">
                <Label>Pesan Saat Versi Diblokir (opsional)</Label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    value={blockMessage}
                    onChange={(e) => setBlockMessage(e.target.value)}
                    placeholder={`Contoh: Versi ${data.version} sudah tidak didukung. Silakan perbarui ke versi terbaru.`}
                    className="flex-1 bg-white"
                  />
                  <Button size="sm" disabled={saving} onClick={() => void handleSaveBlock()}>
                    {saving ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Save className="mr-1.5 h-3.5 w-3.5" />}
                    Simpan Pesan
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Tabel Pengguna pada versi ini */}
          <Card className="overflow-hidden bg-white">
            <CardHeader>
              <CardTitle className="text-base">
                Pengguna di Versi v{data.version} ({data.users.length})
              </CardTitle>
              <CardDescription>
                Klik Detail untuk membuka profil lengkap akun, riwayat tontonan, atau mengatur akses.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {data.users.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-14 text-center text-zinc-500">
                  <Users className="h-8 w-8 text-zinc-300" />
                  <p className="text-sm">Belum ada pengguna yang terdeteksi memakai versi ini.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-y border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-500 uppercase">
                      <tr>
                        <th className="px-5 py-3">Pengguna</th>
                        <th className="px-4 py-3">Perangkat</th>
                        <th className="px-4 py-3">Status Akses</th>
                        <th className="px-4 py-3">Terakhir Aktif</th>
                        <th className="px-5 py-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {data.users.map((u) => {
                        const DevIcon = u.platform === "windows" ? Monitor : Smartphone;
                        return (
                          <tr key={u.id} className="transition hover:bg-zinc-50/70">
                            <td className="px-5 py-3.5">
                              <div className="font-semibold text-zinc-950">{u.fullName}</div>
                              <div className="text-xs text-zinc-500">{u.email}</div>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-1.5 text-xs text-zinc-800">
                                <DevIcon className="h-3.5 w-3.5 text-zinc-400" />
                                <span>{u.deviceModel || u.platform}</span>
                              </div>
                              {u.lastIp ? (
                                <div className="font-mono text-[10px] text-zinc-400">{u.lastIp}</div>
                              ) : null}
                            </td>
                            <td className="px-4 py-3.5">
                              {u.isBanned ? (
                                <Badge variant="destructive" className="gap-1">
                                  <Ban className="h-3 w-3" />
                                  {u.accessStatus && u.accessStatus !== "active"
                                    ? u.accessStatus
                                    : "Dilarang"}
                                </Badge>
                              ) : (
                                <Badge className="gap-1 bg-emerald-100 text-emerald-800 hover:bg-emerald-100">
                                  <CheckCircle2 className="h-3 w-3" />
                                  Aktif
                                </Badge>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-xs text-zinc-500">
                              {formatShortDate(u.lastSeenAt)}
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              <div className="inline-flex items-center gap-2">
                                <Button size="sm" variant="outline" asChild>
                                  <Link href={`/detail/access/${u.id}`}>
                                    <ShieldAlert className="mr-1 h-3.5 w-3.5" />
                                    Akses
                                  </Link>
                                </Button>
                                <Button size="sm" asChild>
                                  <Link href={`/detail/akun/user/${u.id}`}>
                                    Detail
                                    <ArrowRight className="ml-1 h-3.5 w-3.5" />
                                  </Link>
                                </Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </AdminShell>
  );
}

export default function AdminVersionDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-zinc-50">
          <Loader2 className="h-6 w-6 animate-spin text-zinc-500" />
        </div>
      }
    >
      <VersionDetailContent />
    </Suspense>
  );
}
