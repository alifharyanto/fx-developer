"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpCircle,
  Edit3,
  ExternalLink,
  Loader2,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminShell";
import { BrandMark } from "@/components/BrandMark";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import {
  AdminApiError,
  apiRequest,
  clearAdminSession,
  formatShortDate,
  getAppDownloadPath,
  getPlatformLabel,
  getStatusSlug,
  type AppReleaseConfig,
  type AppReleaseHistoryItem,
  type UpdateMode,
} from "@/lib/api";

function AdminAppPreviewContent() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const slug = String(params?.slug ?? "").trim().toLowerCase();

  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [deletingApp, setDeletingApp] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const [app, setApp] = useState<AppReleaseConfig | null>(null);
  const [history, setHistory] = useState<AppReleaseHistoryItem[]>([]);
  const [versions, setVersions] = useState<
    Array<{
      version: string;
      versionSlug: string;
      userCount: number;
      isBlocked: boolean;
      blockMessage: string;
      isLatest: boolean;
      lastSeenAt: string | null;
    }>
  >([]);
  const [togglingVer, setTogglingVer] = useState<string | null>(null);

  const loadApp = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    try {
      const [data, verData] = await Promise.all([
        apiRequest<{
          app: AppReleaseConfig;
          history: AppReleaseHistoryItem[];
        }>(`/admin/apps/${slug}`, { adminAuth: true }),
        apiRequest<{
          versions: Array<{
            version: string;
            versionSlug: string;
            userCount: number;
            isBlocked: boolean;
            blockMessage: string;
            isLatest: boolean;
            lastSeenAt: string | null;
          }>;
        }>(`/admin/apps/${slug}/versions`, { adminAuth: true }).catch(() => ({
          versions: [],
        })),
      ]);
      setApp(data.app);
      setHistory(data.history ?? []);
      setVersions(verData.versions ?? []);
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 401) {
        clearAdminSession();
        router.replace("/admin/login");
        return;
      }
      toast.error(err instanceof Error ? err.message : "Gagal memuat aplikasi.");
      if (err instanceof AdminApiError && err.status === 404) {
        router.replace("/admin/apps");
      }
    } finally {
      setLoading(false);
    }
  }, [slug, router]);

  useEffect(() => {
    void loadApp();
  }, [loadApp]);

  const handleToggleMode = async (nextMode: UpdateMode) => {
    if (!app) return;
    setToggling(true);
    try {
      const data = await apiRequest<{ app: AppReleaseConfig }>(`/admin/apps/${slug}`, {
        method: "PATCH",
        adminAuth: true,
        body: JSON.stringify({ updateMode: nextMode }),
      });
      setApp(data.app);
      toast.success(
        nextMode === "pause"
          ? "Update paksa diaktifkan."
          : nextMode === "optional"
            ? "Update opsional diaktifkan."
            : "Seluruh pemberitahuan update dimatikan.",
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengubah mode update.");
    } finally {
      setToggling(false);
    }
  };

  const handleToggleVersionBlock = async (versionSlug: string, version: string, isBlocked: boolean) => {
    setTogglingVer(versionSlug);
    try {
      await apiRequest(`/admin/apps/${slug}/versions/${versionSlug}/toggle`, {
        method: "PATCH",
        adminAuth: true,
        body: JSON.stringify({ isBlocked }),
      });
      setVersions((prev) =>
        prev.map((v) => (v.versionSlug === versionSlug ? { ...v, isBlocked } : v)),
      );
      toast.success(
        isBlocked
          ? `Versi ${version} dinonaktifkan (offline).`
          : `Versi ${version} diaktifkan kembali.`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengubah status versi.");
    } finally {
      setTogglingVer(null);
    }
  };

  const handleDeleteRelease = async (id: string) => {
    try {
      await apiRequest(`/admin/apps/${slug}/releases/${id}`, {
        method: "DELETE",
        adminAuth: true,
      });
      setHistory((prev) => prev.filter((item) => item.id !== id));
      toast.success("Riwayat rilis dihapus.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menghapus rilis.");
    }
  };

  const handleDeleteApp = async () => {
    setDeletingApp(true);
    try {
      await apiRequest(`/admin/apps/${slug}`, {
        method: "DELETE",
        adminAuth: true,
      });
      toast.success(`Aplikasi ${app?.appName || slug} berhasil dihapus.`);
      router.replace("/admin/apps");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menghapus aplikasi.");
    } finally {
      setDeletingApp(false);
      setDeleteDialogOpen(false);
    }
  };

  const publicDownloadUrl = app ? getAppDownloadPath(app) : "/";
  const liveStatus = app ? getStatusSlug(app) : "released";

  return (
    <AdminShell
      title={app?.appName || slug}
      description={app ? `${getPlatformLabel(app.platform)} · v${app.latestVersion} · ${app.appSlug}` : slug}
      actions={
        <>
          <Button variant="outline" size="sm" asChild>
            <Link href="/admin/apps">
              <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
              Semua Aplikasi
            </Link>
          </Button>
          {app ? (
            <Button variant="outline" size="sm" asChild>
              <Link href={publicDownloadUrl} target="_blank">
                <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                Lihat Store
              </Link>
            </Button>
          ) : null}
        </>
      }
    >
      {loading || !app ? (
        <div className="flex min-h-[340px] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-zinc-500" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* App Store Preview Card + Action Buttons */}
          <Card className="bg-white">
            <CardContent className="space-y-6 p-6">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-4">
                  {app.iconUrl ? (
                    <img
                      src={app.iconUrl}
                      alt={app.appName}
                      className="h-16 w-16 shrink-0 rounded-2xl border border-zinc-200 object-cover"
                    />
                  ) : (
                    <BrandMark size={64} />
                  )}
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-bold text-zinc-950">{app.appName}</h2>
                      <Badge variant="outline">{getPlatformLabel(app.platform)}</Badge>
                      <Badge
                        className={
                          liveStatus === "maintenance"
                            ? "bg-red-100 text-red-700 hover:bg-red-100"
                            : liveStatus === "coming-soon"
                              ? "bg-zinc-200 text-zinc-700 hover:bg-zinc-200"
                              : liveStatus === "beta"
                                ? "bg-blue-100 text-blue-700 hover:bg-blue-100"
                                : "bg-emerald-100 text-emerald-700 hover:bg-emerald-100"
                        }
                      >
                        {liveStatus === "coming-soon"
                          ? "Segera Hadir"
                          : liveStatus === "maintenance"
                            ? "Maintenance"
                            : liveStatus === "beta"
                              ? "Beta"
                              : "Released"}
                      </Badge>
                    </div>
                    <p className="text-sm text-zinc-600">{app.tagline || "—"}</p>
                    <p className="text-xs text-zinc-400">
                      {app.developerName} · {app.category} · {app.downloadCount.toLocaleString("id-ID")} unduhan
                    </p>
                  </div>
                </div>

                {/* 2 Tombol Utama ke halaman form terpisah */}
                <div className="flex flex-wrap gap-2 shrink-0">
                  <Button size="sm" asChild>
                    <Link href={`/admin/detail/apps/${slug}/update`}>
                      <ArrowUpCircle className="mr-1.5 h-4 w-4" />
                      Update App
                    </Link>
                  </Button>
                  <Button size="sm" variant="outline" asChild>
                    <Link href={`/admin/detail/apps/${slug}/info`}>
                      <Edit3 className="mr-1.5 h-4 w-4" />
                      Update Informasi App
                    </Link>
                  </Button>
                </div>
              </div>

              {/* Quick Info Grid */}
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-zinc-100 bg-zinc-50 p-4 sm:grid-cols-4">
                <div>
                  <div className="text-[11px] text-zinc-500">Versi Terbaru</div>
                  <div className="mt-0.5 font-mono text-sm font-bold text-zinc-950">v{app.latestVersion}</div>
                </div>
                <div>
                  <div className="text-[11px] text-zinc-500">Versi Minimum</div>
                  <div className="mt-0.5 font-mono text-sm font-semibold text-zinc-800">v{app.minVersion}</div>
                </div>
                <div>
                  <div className="text-[11px] text-zinc-500">Ukuran File</div>
                  <div className="mt-0.5 text-sm font-semibold text-zinc-800">{app.fileSize || "—"}</div>
                </div>
                <div>
                  <div className="text-[11px] text-zinc-500">Build Number</div>
                  <div className="mt-0.5 truncate font-mono text-xs font-semibold text-zinc-800">
                    {app.buildNumber || "—"}
                  </div>
                </div>
              </div>

              {/* Description & Metadata Preview */}
              {app.description ? (
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Deskripsi</div>
                  <p className="text-sm leading-relaxed text-zinc-700">{app.description}</p>
                </div>
              ) : null}

              {app.screenshots && app.screenshots.length > 0 ? (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                    Screenshot ({app.screenshots.length})
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {app.screenshots.map((url, i) => (
                      <img
                        key={`${url}-${i}`}
                        src={url}
                        alt={`Screenshot ${i + 1}`}
                        className="aspect-video w-full rounded-lg border border-zinc-200 object-cover"
                      />
                    ))}
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>

          {/* Toggle Update Paksa & Update Opsional (super ringkas!) */}
          <Card className="bg-white">
            <CardHeader>
              <CardTitle className="text-base">Pengaturan Pembaruan</CardTitle>
              <CardDescription>
                Aktifkan salah satu toggle untuk mengatur pemberitahuan pembaruan di aplikasi pengguna.
              </CardDescription>
            </CardHeader>
            <CardContent className="divide-y divide-zinc-100">
              <div className="flex items-center justify-between gap-4 pb-4">
                <div>
                  <div className="text-sm font-semibold text-zinc-950">Update Paksa</div>
                  <p className="text-xs text-zinc-500">
                    Menjeda akses pengguna sementara sampai mereka memasang versi terbaru.
                  </p>
                </div>
                <Switch
                  disabled={toggling}
                  checked={app.updateMode === "pause"}
                  onCheckedChange={(on) => void handleToggleMode(on ? "pause" : "none")}
                />
              </div>

              <div className="flex items-center justify-between gap-4 pt-4">
                <div>
                  <div className="text-sm font-semibold text-zinc-950">Update Opsional</div>
                  <p className="text-xs text-zinc-500">
                    Menampilkan pemberitahuan versi baru dengan tombol Nanti saja.
                  </p>
                </div>
                <Switch
                  disabled={toggling}
                  checked={app.updateMode === "optional"}
                  onCheckedChange={(on) => void handleToggleMode(on ? "optional" : "none")}
                />
              </div>
            </CardContent>
          </Card>

          {/* Versi Riil & Pengguna Aktif (bisa di-offline per versi!) */}
          <Card className="bg-white">
            <CardHeader>
              <CardTitle className="text-base">Versi &amp; Pengguna Aktif</CardTitle>
              <CardDescription>
                Data versi diambil langsung dari aplikasi Android/Windows yang sedang dipakai user. Nonaktifkan toggle untuk membuat versi tertentu offline.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {versions.length === 0 ? (
                <p className="py-6 text-center text-xs text-zinc-500">
                  Belum ada versi tercatat.
                </p>
              ) : (
                <div className="divide-y divide-zinc-100">
                  {versions.map((ver) => (
                    <div
                      key={ver.versionSlug}
                      className="flex flex-wrap items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm font-bold text-zinc-950">
                            v{ver.version}
                          </span>
                          {ver.isLatest ? (
                            <Badge variant="outline" className="text-[10px]">
                              Terbaru
                            </Badge>
                          ) : null}
                          {ver.isBlocked ? (
                            <Badge variant="destructive" className="text-[10px]">
                              Offline
                            </Badge>
                          ) : null}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-zinc-500">
                          <Users className="h-3.5 w-3.5 text-zinc-400" />
                          <span>
                            <strong className="text-zinc-800">{ver.userCount}</strong> pengguna aktif
                          </span>
                          {ver.lastSeenAt ? (
                            <span>· Terakhir terlihat {formatShortDate(ver.lastSeenAt)}</span>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-zinc-500">
                            {ver.isBlocked ? "Offline" : "Aktif"}
                          </span>
                          <Switch
                            disabled={togglingVer === ver.versionSlug}
                            checked={ver.isBlocked}
                            onCheckedChange={(checked) =>
                              void handleToggleVersionBlock(ver.versionSlug, ver.version, checked)
                            }
                          />
                        </div>
                        <Button size="sm" variant="outline" asChild>
                          <Link href={`/admin/detail/apps/${slug}/${ver.versionSlug}/detail`}>
                            Detail
                            <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                          </Link>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Riwayat Rilis */}
          <Card className="bg-white">
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle className="text-base">Riwayat Rilis</CardTitle>
                <CardDescription>{history.length} versi tersimpan</CardDescription>
              </div>
              <Button size="sm" variant="outline" asChild>
                <Link href={`/admin/detail/apps/${slug}/update`}>+ Rilis Baru</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {history.length === 0 ? (
                <p className="py-6 text-center text-xs text-zinc-500">
                  Belum ada catatan riwayat rilis.
                </p>
              ) : (
                <div className="divide-y divide-zinc-100">
                  {history.map((item) => (
                    <div key={item.id} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="outline" className="font-mono text-xs">
                            v{item.version}
                          </Badge>
                          {item.buildNumber ? (
                            <span className="font-mono text-xs text-zinc-500">{item.buildNumber}</span>
                          ) : null}
                          {item.fileSize ? (
                            <span className="text-xs text-zinc-400">{item.fileSize}</span>
                          ) : null}
                          <span className="text-xs text-zinc-400">· {formatShortDate(item.createdAt)}</span>
                        </div>
                        <p className="text-xs text-zinc-600">
                          {item.releaseNotes || "Tidak ada catatan perubahan."}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-zinc-400 hover:bg-red-50 hover:text-red-600"
                        onClick={() => void handleDeleteRelease(item.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Danger Zone */}
          <Card className="border-red-200 bg-white">
            <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
              <div>
                <div className="text-sm font-semibold text-red-700">Hapus Aplikasi</div>
                <p className="text-xs text-zinc-500">
                  Menghapus konfigurasi aplikasi dan seluruh riwayat versinya dari sistem.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="border-red-200 text-red-600 hover:bg-red-50"
                onClick={() => setDeleteDialogOpen(true)}
              >
                <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                Hapus Aplikasi
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hapus {app?.appName || slug}?</DialogTitle>
            <DialogDescription>
              Konfigurasi rilis dan seluruh riwayat versi aplikasi akan dihapus permanen.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>Batal</Button>
            <Button variant="destructive" disabled={deletingApp} onClick={() => void handleDeleteApp()}>
              {deletingApp ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
              Hapus Permanen
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}

export default function AdminAppDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-zinc-50">
          <Loader2 className="h-6 w-6 animate-spin text-zinc-500" />
        </div>
      }
    >
      <AdminAppPreviewContent />
    </Suspense>
  );
}
