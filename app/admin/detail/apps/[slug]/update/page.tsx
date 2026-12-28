"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Save, Upload } from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminShell";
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
import { Textarea } from "@/components/ui/textarea";
import {
  AdminApiError,
  apiRequest,
  clearAdminSession,
  uploadToBlob,
  type AppReleaseConfig,
  type UpdateMode,
} from "@/lib/api";

function AdminAppUpdateContent() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const slug = String(params?.slug ?? "").trim().toLowerCase();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [appName, setAppName] = useState(slug);

  const [latestVersion, setLatestVersion] = useState("");
  const [minVersion, setMinVersion] = useState("");
  const [buildNumber, setBuildNumber] = useState("");
  const [fileSize, setFileSize] = useState("");
  const [downloadUrl, setDownloadUrl] = useState("");
  const [updateMode, setUpdateMode] = useState<UpdateMode>("none");
  const [updateTitle, setUpdateTitle] = useState("");
  const [updateMessage, setUpdateMessage] = useState("");
  const [releaseNotes, setReleaseNotes] = useState("");
  const [recordHistory, setRecordHistory] = useState(true);

  const loadApp = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    try {
      const data = await apiRequest<{ app: AppReleaseConfig }>(`/admin/apps/${slug}`, {
        adminAuth: true,
      });
      const a = data.app;
      setAppName(a.appName);
      setLatestVersion(a.latestVersion);
      setMinVersion(a.minVersion);
      setBuildNumber(a.buildNumber);
      setFileSize(a.fileSize);
      setDownloadUrl(a.downloadUrl);
      setUpdateMode(a.updateMode);
      setUpdateTitle(a.updateTitle);
      setUpdateMessage(a.updateMessage);
      setReleaseNotes(a.releaseNotes);
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 401) {
        clearAdminSession();
        router.replace("/admin/login");
        return;
      }
      toast.error(err instanceof Error ? err.message : "Gagal memuat data aplikasi.");
    } finally {
      setLoading(false);
    }
  }, [slug, router]);

  useEffect(() => {
    void loadApp();
  }, [loadApp]);

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      const url = await uploadToBlob(file, slug);
      setDownloadUrl(url);
      setFileSize(`${(file.size / (1024 * 1024)).toFixed(1)} MB`);
      toast.success("File installer berhasil diunggah.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengunggah file.");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest(`/admin/apps/${slug}`, {
        method: "PATCH",
        adminAuth: true,
        body: JSON.stringify({
          latestVersion: latestVersion.trim(),
          minVersion: minVersion.trim(),
          buildNumber: buildNumber.trim(),
          fileSize: fileSize.trim(),
          downloadUrl: downloadUrl.trim(),
          updateMode,
          updateTitle: updateTitle.trim(),
          updateMessage: updateMessage.trim(),
          releaseNotes: releaseNotes.trim(),
        }),
      });

      if (recordHistory && latestVersion.trim()) {
        await apiRequest(`/admin/apps/${slug}/releases`, {
          method: "POST",
          adminAuth: true,
          body: JSON.stringify({
            version: latestVersion.trim(),
            buildNumber: buildNumber.trim(),
            fileSize: fileSize.trim(),
            downloadUrl: downloadUrl.trim(),
            releaseNotes: releaseNotes.trim(),
            setAsLatest: true,
          }),
        }).catch(() => {});
      }

      toast.success("Pembaruan aplikasi berhasil disimpan.");
      router.push(`/admin/detail/apps/${slug}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menyimpan pembaruan.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      title={`Update ${appName}`}
      description="Atur versi terbaru, unggah file APK/EXE, dan tentukan pesan pembaruan."
      actions={
        <Button variant="outline" size="sm" asChild>
          <Link href={`/admin/detail/apps/${slug}`}>
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
            Kembali
          </Link>
        </Button>
      }
    >
      {loading ? (
        <div className="flex min-h-[300px] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-zinc-500" />
        </div>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} className="mx-auto max-w-3xl space-y-6">
          <Card className="bg-white">
            <CardHeader>
              <CardTitle className="text-base">Versi &amp; File Unduhan</CardTitle>
              <CardDescription>Perbarui informasi rilis terbaru untuk pengguna.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1.5">
                  <Label>Versi Terbaru</Label>
                  <Input required value={latestVersion} onChange={(e) => setLatestVersion(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Versi Minimum</Label>
                  <Input value={minVersion} onChange={(e) => setMinVersion(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Build Number</Label>
                  <Input value={buildNumber} onChange={(e) => setBuildNumber(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Ukuran File</Label>
                  <Input value={fileSize} onChange={(e) => setFileSize(e.target.value)} />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>URL File Unduhan (.apk / .exe)</Label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    value={downloadUrl}
                    onChange={(e) => setDownloadUrl(e.target.value)}
                    placeholder="https://..."
                    className="flex-1"
                  />
                  <label className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-zinc-200 bg-white px-3 text-xs font-semibold hover:bg-zinc-50">
                    {uploading ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Upload className="mr-1.5 h-3.5 w-3.5" />}
                    Upload File
                    <input
                      type="file"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleUpload(f);
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Catatan Rilis (Changelog)</Label>
                <Textarea rows={3} value={releaseNotes} onChange={(e) => setReleaseNotes(e.target.value)} />
              </div>

              <div className="flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3">
                <div>
                  <div className="text-sm font-medium">Simpan ke Riwayat Rilis</div>
                  <p className="text-xs text-zinc-500">
                    Tambahkan versi ini sebagai catatan baru di arsip riwayat rilis.
                  </p>
                </div>
                <Switch checked={recordHistory} onCheckedChange={setRecordHistory} />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white">
            <CardHeader>
              <CardTitle className="text-base">Pesan &amp; Mode Pembaruan</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between gap-4 border-b border-zinc-100 pb-3">
                <div>
                  <div className="text-sm font-semibold">Update Paksa</div>
                  <p className="text-xs text-zinc-500">Hentikan sementara sampai pengguna memperbarui.</p>
                </div>
                <Switch
                  checked={updateMode === "pause"}
                  onCheckedChange={(on) => setUpdateMode(on ? "pause" : "none")}
                />
              </div>

              <div className="flex items-center justify-between gap-4 pb-1">
                <div>
                  <div className="text-sm font-semibold">Update Opsional</div>
                  <p className="text-xs text-zinc-500">Tampilkan popup saran pembaruan yang bisa dilewati.</p>
                </div>
                <Switch
                  checked={updateMode === "optional"}
                  onCheckedChange={(on) => setUpdateMode(on ? "optional" : "none")}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Judul Pemberitahuan</Label>
                <Input value={updateTitle} onChange={(e) => setUpdateTitle(e.target.value)} placeholder="Contoh: Perbarui untuk melanjutkan" />
              </div>

              <div className="space-y-1.5">
                <Label>Pesan Pemberitahuan</Label>
                <Textarea rows={3} value={updateMessage} onChange={(e) => setUpdateMessage(e.target.value)} />
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end gap-2.5">
            <Button type="button" variant="outline" asChild>
              <Link href={`/admin/detail/apps/${slug}`}>Batal</Link>
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Save className="mr-1.5 h-4 w-4" />}
              Simpan Pembaruan
            </Button>
          </div>
        </form>
      )}
    </AdminShell>
  );
}

export default function AdminAppUpdatePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-zinc-50">
          <Loader2 className="h-6 w-6 animate-spin text-zinc-500" />
        </div>
      }
    >
      <AdminAppUpdateContent />
    </Suspense>
  );
}
