"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Download,
  Layers,
  Loader2,
  Monitor,
  PauseCircle,
  PlayCircle,
  RefreshCw,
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
import {
  AdminApiError,
  apiRequest,
  clearAdminSession,
  detectPlatformBadge,
  formatShortDate,
  type AdminOverviewData,
  type AppReleaseConfig,
} from "@/lib/api";

export default function AdminOverviewPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [busySlug, setBusySlug] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<AdminOverviewData>("/admin/overview", {
        adminAuth: true,
      });
      setData(res);
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 401) {
        clearAdminSession();
        router.replace("/admin/login");
        return;
      }
      toast.error(err instanceof Error ? err.message : "Gagal memuat ringkasan.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const handleQuickTogglePause = async (app: AppReleaseConfig) => {
    const nextMode = app.updateMode === "pause" ? "none" : "pause";
    setBusySlug(app.appSlug);
    try {
      await apiRequest(`/admin/apps/${app.appSlug}`, {
        method: "PATCH",
        adminAuth: true,
        body: JSON.stringify({ updateMode: nextMode }),
      });
      toast.success(
        nextMode === "pause"
          ? `${app.appName} di-pause sementara.`
          : `${app.appName} kembali aktif.`,
      );
      await loadOverview();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal memperbarui status.");
    } finally {
      setBusySlug(null);
    }
  };

  const stats = data?.stats;

  return (
    <AdminShell
      title="Ringkasan"
      description="Pantau seluruh aplikasi FX Developer, status rilis, dan akun pengguna dari satu tempat."
      actions={
        <>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadOverview()}
            disabled={loading}
          >
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Segarkan
          </Button>
          <Button size="sm" asChild>
            <Link href="/admin/apps">
              <Layers className="mr-1.5 h-3.5 w-3.5" />
              Kelola Aplikasi
            </Link>
          </Button>
        </>
      }
    >
      {loading && !data ? (
        <div className="flex min-h-[360px] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-zinc-500" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Executive KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs font-medium text-zinc-500">
                  Total Aplikasi
                </CardTitle>
                <Layers className="h-4 w-4 text-zinc-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats?.totalApps ?? 0}</div>
                <p className="mt-1 text-xs text-zinc-500">
                  {stats?.activeApps ?? 0} aktif · {stats?.pausedApps ?? 0} pause
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs font-medium text-zinc-500">
                  Total Unduhan
                </CardTitle>
                <Download className="h-4 w-4 text-zinc-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {(stats?.totalDownloads ?? 0).toLocaleString("id-ID")}
                </div>
                <p className="mt-1 text-xs text-zinc-500">
                  Akumulasi seluruh platform
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs font-medium text-zinc-500">
                  Pengguna Terdaftar
                </CardTitle>
                <Users className="h-4 w-4 text-zinc-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {(stats?.totalUsers ?? 0).toLocaleString("id-ID")}
                </div>
                <p className="mt-1 text-xs text-zinc-500">
                  {stats?.verifiedUsers ?? 0} terverifikasi · {stats?.bannedUsers ?? 0} dibanned
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs font-medium text-zinc-500">
                  Sesi Login Aktif
                </CardTitle>
                <Activity className="h-4 w-4 text-zinc-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {(stats?.activeSessions ?? 0).toLocaleString("id-ID")}
                </div>
                <p className="mt-1 text-xs text-zinc-500">
                  Perangkat aktif terhubung
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Alert jika ada app yang pause */}
          {(stats?.pausedApps ?? 0) > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="h-4 w-4 shrink-0 text-red-600" />
                <span>
                  <strong>{stats?.pausedApps} aplikasi</strong> sedang dalam mode{" "}
                  <strong>Update Pause</strong>. Pengguna tidak dapat mengakses aplikasi tersebut sementara waktu.
                </span>
              </div>
              <Button size="sm" variant="outline" className="border-red-300 bg-white text-red-700 hover:bg-red-100" asChild>
                <Link href="/admin/apps">Tinjau</Link>
              </Button>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            {/* Status Semua Aplikasi */}
            <div className="space-y-4 xl:col-span-2">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-zinc-950">Status Semua Aplikasi</h2>
                  <p className="text-xs text-zinc-500">
                    Kontrol cepat mode operasional setiap aplikasi
                  </p>
                </div>
                <Link
                  href="/admin/apps"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-700 hover:text-zinc-950"
                >
                  Lihat semua
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {(data?.apps ?? []).map((app) => {
                  const plat = detectPlatformBadge(app.appSlug, app.platform);
                  const PlatIcon = plat.tone === "windows" ? Monitor : Smartphone;
                  const isPaused = app.updateMode === "pause";
                  const isOptional = app.updateMode === "optional";

                  return (
                    <Card key={app.appSlug} className="flex flex-col justify-between transition hover:border-zinc-300">
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-700">
                              <PlatIcon className="h-5 w-5" />
                            </div>
                            <div>
                              <CardTitle className="text-sm font-bold">{app.appName}</CardTitle>
                              <CardDescription className="font-mono text-[11px]">
                                {app.appSlug}
                              </CardDescription>
                            </div>
                          </div>

                          {isPaused ? (
                            <Badge variant="destructive" className="gap-1">
                              <PauseCircle className="h-3 w-3" />
                              Pause
                            </Badge>
                          ) : isOptional ? (
                            <Badge className="gap-1 bg-amber-100 text-amber-800 hover:bg-amber-100">
                              Opsional
                            </Badge>
                          ) : (
                            <Badge className="gap-1 bg-emerald-100 text-emerald-800 hover:bg-emerald-100">
                              <CheckCircle2 className="h-3 w-3" />
                              Aktif
                            </Badge>
                          )}
                        </div>
                      </CardHeader>

                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-3 gap-2 rounded-lg border border-zinc-100 bg-zinc-50 p-2.5 text-center">
                          <div>
                            <div className="text-[10px] font-medium text-zinc-500">Versi</div>
                            <div className="font-mono text-xs font-bold">v{app.latestVersion}</div>
                          </div>
                          <div>
                            <div className="text-[10px] font-medium text-zinc-500">Platform</div>
                            <div className="text-xs font-semibold">{plat.label}</div>
                          </div>
                          <div>
                            <div className="text-[10px] font-medium text-zinc-500">Unduhan</div>
                            <div className="text-xs font-bold">{app.downloadCount}</div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant={isPaused ? "default" : "outline"}
                            className="flex-1"
                            disabled={busySlug === app.appSlug}
                            onClick={() => void handleQuickTogglePause(app)}
                          >
                            {busySlug === app.appSlug ? (
                              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                            ) : isPaused ? (
                              <PlayCircle className="mr-1.5 h-3.5 w-3.5" />
                            ) : (
                              <PauseCircle className="mr-1.5 h-3.5 w-3.5" />
                            )}
                            {isPaused ? "Aktifkan" : "Pause"}
                          </Button>
                          <Button size="sm" variant="secondary" className="flex-1" asChild>
                            <Link href={`/admin/detail/apps/${app.appSlug}`}>
                              Kelola
                              <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                            </Link>
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>

            {/* Riwayat Rilis Terbaru Lintas Aplikasi */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Rilis Terbaru</CardTitle>
                <CardDescription>Pembaruan terakhir di semua aplikasi</CardDescription>
              </CardHeader>
              <CardContent>
                {(data?.recentReleases ?? []).length === 0 ? (
                  <p className="py-6 text-center text-xs text-zinc-500">
                    Belum ada riwayat rilis yang diterbitkan.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {(data?.recentReleases ?? []).map((rel) => (
                      <div
                        key={rel.id}
                        className="flex items-start justify-between gap-3 border-b border-zinc-100 pb-3 last:border-b-0 last:pb-0"
                      >
                        <div className="min-w-0">
                          <Link
                            href={`/admin/detail/apps/${rel.appSlug}`}
                            className="truncate text-sm font-semibold text-zinc-900 hover:underline"
                          >
                            {rel.appName}
                          </Link>
                          <p className="mt-0.5 line-clamp-2 text-xs text-zinc-500">
                            {rel.releaseNotes || "Pembaruan versi."}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <Badge variant="outline" className="font-mono text-[10px]">
                            v{rel.version}
                          </Badge>
                          <div className="mt-1 text-[10px] text-zinc-400">
                            {formatShortDate(rel.createdAt)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
