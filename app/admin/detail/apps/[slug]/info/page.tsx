"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, ImagePlus, Loader2, Plus, Save, Trash2, Upload } from "lucide-react";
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
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import {
  AdminApiError,
  apiRequest,
  clearAdminSession,
  uploadToBlob,
  type AppPlatform,
  type AppReleaseConfig,
  type ReleaseStatus,
} from "@/lib/api";

const PLATFORMS: Array<{ value: AppPlatform; label: string }> = [
  { value: "android", label: "Android (.apk)" },
  { value: "windows", label: "Windows (.exe)" },
  { value: "ios", label: "iOS" },
  { value: "macos", label: "macOS" },
  { value: "linux", label: "Linux" },
  { value: "web", label: "Web App" },
];

const STATUSES: Array<{ value: ReleaseStatus; label: string }> = [
  { value: "released", label: "Released (Tersedia)" },
  { value: "beta", label: "Beta" },
  { value: "maintenance", label: "Maintenance" },
  { value: "coming_soon", label: "Segera Hadir" },
];

function AdminAppInfoContent() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const slug = String(params?.slug ?? "").trim().toLowerCase();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingIcon, setUploadingIcon] = useState(false);
  const [uploadingShot, setUploadingShot] = useState(false);

  const [appName, setAppName] = useState("");
  const [developerName, setDeveloperName] = useState("");
  const [category, setCategory] = useState("");
  const [platform, setPlatform] = useState<AppPlatform>("android");
  const [releaseStatus, setReleaseStatus] = useState<ReleaseStatus>("released");
  const [ratingText, setRatingText] = useState("4.9");
  const [ageRating, setAgeRating] = useState("13+");
  const [contactEmail, setContactEmail] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [licenseText, setLicenseText] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [iconUrl, setIconUrl] = useState("");
  const [screenshots, setScreenshots] = useState<string[]>([]);
  const [newScreenshotUrl, setNewScreenshotUrl] = useState("");

  const loadApp = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    try {
      const data = await apiRequest<{ app: AppReleaseConfig }>(`/admin/apps/${slug}`, {
        adminAuth: true,
      });
      const a = data.app;
      setAppName(a.appName);
      setDeveloperName(a.developerName);
      setCategory(a.category);
      setPlatform(a.platform ?? (a.appSlug.includes("desktop") ? "windows" : "android"));
      setReleaseStatus(a.releaseStatus ?? "released");
      setRatingText(a.ratingText);
      setAgeRating(a.ageRating);
      setContactEmail(a.contactEmail ?? "");
      setWebsiteUrl(a.websiteUrl ?? "");
      setLicenseText(a.licenseText ?? "");
      setTagline(a.tagline);
      setDescription(a.description);
      setIconUrl(a.iconUrl ?? "");
      setScreenshots(a.screenshots ?? []);
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 401) {
        clearAdminSession();
        router.replace("/admin/login");
        return;
      }
      toast.error(err instanceof Error ? err.message : "Gagal memuat informasi aplikasi.");
    } finally {
      setLoading(false);
    }
  }, [slug, router]);

  useEffect(() => {
    void loadApp();
  }, [loadApp]);

  const handleUpload = async (file: File, kind: "icon" | "shot") => {
    if (kind === "icon") setUploadingIcon(true);
    else setUploadingShot(true);
    try {
      const url = await uploadToBlob(file, slug);
      if (kind === "icon") {
        setIconUrl(url);
        toast.success("Ikon berhasil diunggah.");
      } else {
        setScreenshots((prev) => [...prev, url]);
        toast.success("Screenshot ditambahkan.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengunggah file.");
    } finally {
      if (kind === "icon") setUploadingIcon(false);
      else setUploadingShot(false);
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
          appName: appName.trim(),
          developerName: developerName.trim(),
          category: category.trim(),
          platform,
          releaseStatus,
          ratingText: ratingText.trim(),
          ageRating: ageRating.trim(),
          contactEmail: contactEmail.trim(),
          websiteUrl: websiteUrl.trim(),
          licenseText: licenseText.trim(),
          tagline: tagline.trim(),
          description: description.trim(),
          iconUrl: iconUrl.trim() || null,
          screenshots,
        }),
      });
      toast.success("Informasi aplikasi berhasil diperbarui.");
      router.push(`/admin/detail/apps/${slug}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menyimpan informasi.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      title={`Informasi ${appName || slug}`}
      description="Ubah profil aplikasi, platform, status publikasi, kontak, ikon, dan screenshot."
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
              <CardTitle className="text-base">Detail Utama &amp; Metadata</CardTitle>
              <CardDescription>Langsung tampil di App Store dan halaman Tentang di aplikasi.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Nama Aplikasi</Label>
                  <Input required value={appName} onChange={(e) => setAppName(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Pengembang</Label>
                  <Input value={developerName} onChange={(e) => setDeveloperName(e.target.value)} />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Platform OS</Label>
                  <select
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value as AppPlatform)}
                    className="flex h-9 w-full rounded-md border border-zinc-200 bg-white px-3 text-sm"
                  >
                    {PLATFORMS.map((p) => (
                      <option key={p.value} value={p.value}>{p.label}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label>Status Publikasi</Label>
                  <select
                    value={releaseStatus}
                    onChange={(e) => setReleaseStatus(e.target.value as ReleaseStatus)}
                    className="flex h-9 w-full rounded-md border border-zinc-200 bg-white px-3 text-sm"
                  >
                    {STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>{s.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Kategori</Label>
                  <Input value={category} onChange={(e) => setCategory(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Rating</Label>
                  <Input value={ratingText} onChange={(e) => setRatingText(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Rating Usia</Label>
                  <Input value={ageRating} onChange={(e) => setAgeRating(e.target.value)} />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Email Kontak</Label>
                  <Input value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Website</Label>
                  <Input value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Lisensi</Label>
                  <Input value={licenseText} onChange={(e) => setLicenseText(e.target.value)} />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Tagline</Label>
                <Input value={tagline} onChange={(e) => setTagline(e.target.value)} />
              </div>

              <div className="space-y-1.5">
                <Label>Deskripsi Lengkap</Label>
                <Textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white">
            <CardHeader>
              <CardTitle className="text-base">Ikon &amp; Screenshot</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label>URL Ikon</Label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input value={iconUrl} onChange={(e) => setIconUrl(e.target.value)} placeholder="https://..." className="flex-1" />
                  <label className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-zinc-200 bg-white px-3 text-xs font-semibold hover:bg-zinc-50">
                    {uploadingIcon ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <ImagePlus className="mr-1.5 h-3.5 w-3.5" />}
                    Upload Ikon
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleUpload(f, "icon");
                      }}
                    />
                  </label>
                </div>
              </div>

              <Separator />

              <div className="space-y-3">
                <Label>Screenshot ({screenshots.length})</Label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    value={newScreenshotUrl}
                    onChange={(e) => setNewScreenshotUrl(e.target.value)}
                    placeholder="Tempel URL gambar screenshot"
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const u = newScreenshotUrl.trim();
                      if (u) {
                        setScreenshots((prev) => [...prev, u]);
                        setNewScreenshotUrl("");
                      }
                    }}
                  >
                    <Plus className="mr-1 h-3.5 w-3.5" />
                    Tambah
                  </Button>
                  <label className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-zinc-200 bg-white px-3 text-xs font-semibold hover:bg-zinc-50">
                    {uploadingShot ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Upload className="mr-1.5 h-3.5 w-3.5" />}
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleUpload(f, "shot");
                      }}
                    />
                  </label>
                </div>

                {screenshots.length > 0 ? (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {screenshots.map((url, idx) => (
                      <div key={`${url}-${idx}`} className="relative overflow-hidden rounded-lg border border-zinc-200">
                        <img src={url} alt={`Screenshot ${idx + 1}`} className="aspect-video w-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setScreenshots((prev) => prev.filter((_, i) => i !== idx))}
                          className="absolute right-2 top-2 rounded-md bg-black/70 p-1.5 text-white hover:bg-red-600"
                          aria-label="Hapus screenshot"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end gap-2.5">
            <Button type="button" variant="outline" asChild>
              <Link href={`/admin/detail/apps/${slug}`}>Batal</Link>
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Save className="mr-1.5 h-4 w-4" />}
              Simpan Informasi
            </Button>
          </div>
        </form>
      )}
    </AdminShell>
  );
}

export default function AdminAppInfoPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-zinc-50">
          <Loader2 className="h-6 w-6 animate-spin text-zinc-500" />
        </div>
      }
    >
      <AdminAppInfoContent />
    </Suspense>
  );
}
