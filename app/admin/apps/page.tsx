"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  Monitor,
  PauseCircle,
  PlayCircle,
  Plus,
  Search,
  Smartphone,
} from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  AdminApiError,
  apiRequest,
  clearAdminSession,
  detectPlatformBadge,
  formatShortDate,
  type AppReleaseConfig,
  type UpdateMode,
} from "@/lib/api";

export default function AdminAppsPage() {
  const router = useRouter();
  const [apps, setApps] = useState<AppReleaseConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [modeFilter, setModeFilter] = useState<"all" | UpdateMode>("all");
  const [busySlug, setBusySlug] = useState<string | null>(null);

  // Add App Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newSlug, setNewSlug] = useState("");
  const [newName, setNewName] = useState("");
  const [newTagline, setNewTagline] = useState("");
  const [newCategory, setNewCategory] = useState("Hiburan");
  const [newVersion, setNewVersion] = useState("1.0.0");
  const [newDesc, setNewDesc] = useState("");

  const loadApps = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest<{ apps: AppReleaseConfig[] }>("/admin/apps", {
        adminAuth: true,
      });
      setApps(data.apps ?? []);
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 401) {
        clearAdminSession();
        router.replace("/admin/login");
        return;
      }
      toast.error(err instanceof Error ? err.message : "Gagal memuat daftar aplikasi.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadApps();
  }, [loadApps]);

  const filteredApps = useMemo(() => {
    const q = query.trim().toLowerCase();
    return apps.filter((a) => {
      if (modeFilter !== "all" && a.updateMode !== modeFilter) return false;
      if (!q) return true;
      return (
        a.appName.toLowerCase().includes(q) ||
        a.appSlug.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
      );
    });
  }, [apps, query, modeFilter]);

  const handleTogglePause = async (app: AppReleaseConfig) => {
    const nextMode: UpdateMode = app.updateMode === "pause" ? "none" : "pause";
    setBusySlug(app.appSlug);
    try {
      await apiRequest(`/admin/apps/${app.appSlug}`, {
        method: "PATCH",
        adminAuth: true,
        body: JSON.stringify({ updateMode: nextMode }),
      });
      toast.success(
        nextMode === "pause"
          ? `${app.appName} dipause sementara.`
          : `${app.appName} diaktifkan kembali.`,
      );
      await loadApps();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengubah status.");
    } finally {
      setBusySlug(null);
    }
  };

  const handleCreateApp = async (e: React.FormEvent) => {
    e.preventDefault();
    const slug = newSlug.trim().toLowerCase();
    if (!/^[a-z0-9-]+$/.test(slug)) {
      toast.error("Slug hanya boleh huruf kecil, angka, dan tanda strip (-).");
      return;
    }
    setCreating(true);
    try {
      await apiRequest("/admin/apps", {
        method: "POST",
        adminAuth: true,
        body: JSON.stringify({
          appSlug: slug,
          appName: newName.trim(),
          tagline: newTagline.trim(),
          category: newCategory.trim() || "Hiburan",
          latestVersion: newVersion.trim() || "1.0.0",
          minVersion: "1.0.0",
          description: newDesc.trim(),
        }),
      });
      toast.success(`Aplikasi ${newName.trim()} berhasil ditambahkan.`);
      setCreateOpen(false);
      setNewSlug("");
      setNewName("");
      setNewTagline("");
      setNewDesc("");
      setNewVersion("1.0.0");
      router.push(`/admin/apps/${slug}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menambahkan aplikasi.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <AdminShell
      title="Semua Aplikasi"
      description="Daftar lengkap aplikasi yang terhubung dengan backend & kontrol rilis."
      actions={
        <Button size="sm" asChild>
          <Link href="/add/app">
            <Plus className="mr-1.5 h-4 w-4" />
            Tambah Aplikasi
          </Link>
        </Button>
      }
    >
      <div className="space-y-5">
        {/* Toolbar filter */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-sm flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama atau slug aplikasi..."
              className="bg-white pl-9"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { key: "all", label: "Semua" },
                { key: "none", label: "Aktif" },
                { key: "optional", label: "Opsional" },
                { key: "pause", label: "Pause" },
              ] as const
            ).map((f) => (
              <Button
                key={f.key}
                size="sm"
                variant={modeFilter === f.key ? "default" : "outline"}
                onClick={() => setModeFilter(f.key)}
              >
                {f.label}
              </Button>
            ))}
          </div>
        </div>

        {/* Table */}
        <Card className="overflow-hidden">
          <CardContent className="p-0">
            {loading ? (
              <div className="flex min-h-[240px] items-center justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-zinc-500" />
              </div>
            ) : filteredApps.length === 0 ? (
              <div className="py-16 text-center text-sm text-zinc-500">
                Tidak ada aplikasi yang sesuai filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-500 uppercase">
                    <tr>
                      <th className="px-5 py-3">Aplikasi</th>
                      <th className="px-4 py-3">Platform</th>
                      <th className="px-4 py-3">Versi</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Unduhan</th>
                      <th className="px-4 py-3">Diperbarui</th>
                      <th className="px-5 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {filteredApps.map((app) => {
                      const plat = detectPlatformBadge(app.appSlug, app.platform);
                      const PlatIcon = plat.tone === "windows" ? Monitor : Smartphone;
                      const isPaused = app.updateMode === "pause";
                      const isOptional = app.updateMode === "optional";

                      return (
                        <tr key={app.appSlug} className="transition hover:bg-zinc-50/70">
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-700">
                                <PlatIcon className="h-5 w-5" />
                              </div>
                              <div>
                                <div className="font-semibold text-zinc-950">{app.appName}</div>
                                <div className="font-mono text-xs text-zinc-500">{app.appSlug}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-4">
                            <Badge variant="outline">{plat.label}</Badge>
                          </td>
                          <td className="px-4 py-4 font-mono text-xs font-semibold">
                            v{app.latestVersion}
                            <div className="text-[10px] font-normal text-zinc-400">
                              min v{app.minVersion}
                            </div>
                          </td>
                          <td className="px-4 py-4">
                            {isPaused ? (
                              <Badge variant="destructive" className="gap-1">
                                <PauseCircle className="h-3 w-3" />
                                Pause
                              </Badge>
                            ) : isOptional ? (
                              <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100">
                                Update Opsional
                              </Badge>
                            ) : (
                              <Badge className="gap-1 bg-emerald-100 text-emerald-800 hover:bg-emerald-100">
                                <CheckCircle2 className="h-3 w-3" />
                                Aktif
                              </Badge>
                            )}
                          </td>
                          <td className="px-4 py-4 font-semibold tabular-nums">
                            {app.downloadCount.toLocaleString("id-ID")}
                          </td>
                          <td className="px-4 py-4 text-xs text-zinc-500">
                            {formatShortDate(app.updatedAt)}
                          </td>
                          <td className="px-5 py-4 text-right">
                            <div className="inline-flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busySlug === app.appSlug}
                                onClick={() => void handleTogglePause(app)}
                              >
                                {busySlug === app.appSlug ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : isPaused ? (
                                  <PlayCircle className="mr-1 h-3.5 w-3.5" />
                                ) : (
                                  <PauseCircle className="mr-1 h-3.5 w-3.5" />
                                )}
                                {isPaused ? "Aktifkan" : "Pause"}
                              </Button>
                              <Button size="sm" asChild>
                                <Link href={`/admin/detail/apps/${app.appSlug}`}>
                                  Kelola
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

      {/* Modal Tambah Aplikasi Baru */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tambah Aplikasi Baru</DialogTitle>
            <DialogDescription>
              Daftarkan aplikasi baru agar bisa mengatur rilis, Update Pause, dan konten App Store.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => void handleCreateApp(e)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="appSlug">App Slug (unik)</Label>
              <Input
                id="appSlug"
                required
                placeholder="contoh: fx-intelligence-apk"
                value={newSlug}
                onChange={(e) => setNewSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="appName">Nama Aplikasi</Label>
                <Input
                  id="appName"
                  required
                  placeholder="FX Intelligence"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="latestVersion">Versi Awal</Label>
                <Input
                  id="latestVersion"
                  value={newVersion}
                  onChange={(e) => setNewVersion(e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="category">Kategori</Label>
                <Input
                  id="category"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tagline">Tagline Singkat</Label>
                <Input
                  id="tagline"
                  placeholder="Ringkasan satu baris"
                  value={newTagline}
                  onChange={(e) => setNewTagline(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="desc">Deskripsi</Label>
              <Textarea
                id="desc"
                rows={3}
                placeholder="Jelaskan fitur utama aplikasi ini..."
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={creating}>
                {creating ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
                Simpan Aplikasi
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}
