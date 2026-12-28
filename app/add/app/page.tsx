"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ImagePlus, Loader2, Save, Upload } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import {
  apiRequest,
  uploadToBlob,
  type AppPlatform,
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

export default function AddAppPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [uploadingBinary, setUploadingBinary] = useState(false);
  const [uploadingIcon, setUploadingIcon] = useState(false);

  const [appName, setAppName] = useState("");
  const [appSlug, setAppSlug] = useState("");
  const [platform, setPlatform] = useState<AppPlatform>("android");
  const [releaseStatus, setReleaseStatus] = useState<ReleaseStatus>("released");
  const [category, setCategory] = useState("Hiburan");
  const [developerName, setDeveloperName] = useState("FX Developer");
  const [latestVersion, setLatestVersion] = useState("1.0.0");
  const [minVersion, setMinVersion] = useState("1.0.0");
  const [buildNumber, setBuildNumber] = useState("");
  const [fileSize, setFileSize] = useState("");
  const [downloadUrl, setDownloadUrl] = useState("");
  const [iconUrl, setIconUrl] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [releaseNotes, setReleaseNotes] = useState("");
  const [contactEmail, setContactEmail] = useState("fxdevelopers12@gmail.com");
  const [websiteUrl, setWebsiteUrl] = useState("fx-developer.vercel.app");
  const [licenseText, setLicenseText] = useState("fx-developer.com/license");
  const [ratingText, setRatingText] = useState("4.9");
  const [ageRating, setAgeRating] = useState("13+");

  const handleUpload = async (file: File, kind: "binary" | "icon") => {
    if (kind === "binary") setUploadingBinary(true);
    else setUploadingIcon(true);
    try {
      const url = await uploadToBlob(file, appSlug || "apps");
      if (kind === "binary") {
        setDownloadUrl(url);
        setFileSize(`${(file.size / (1024 * 1024)).toFixed(1)} MB`);
        toast.success("File installer berhasil diunggah.");
      } else {
        setIconUrl(url);
        toast.success("Ikon aplikasi berhasil diunggah.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengunggah file.");
    } finally {
      if (kind === "binary") setUploadingBinary(false);
      else setUploadingIcon(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSlug = appSlug.trim().toLowerCase();
    if (!/^[a-z0-9-]+$/.test(cleanSlug)) {
      toast.error("Slug hanya boleh huruf kecil, angka, dan tanda strip (-).");
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest("/admin/apps", {
        method: "POST",
        adminAuth: true,
        body: JSON.stringify({
          appSlug: cleanSlug,
          appName: appName.trim(),
          platform,
          releaseStatus,
          category: category.trim() || "Hiburan",
          developerName: developerName.trim() || "FX Developer",
          latestVersion: latestVersion.trim() || "1.0.0",
          minVersion: minVersion.trim() || "1.0.0",
          buildNumber: buildNumber.trim(),
          fileSize: fileSize.trim(),
          downloadUrl: downloadUrl.trim(),
          iconUrl: iconUrl.trim() || null,
          tagline: tagline.trim(),
          description: description.trim(),
          releaseNotes: releaseNotes.trim(),
          contactEmail: contactEmail.trim(),
          websiteUrl: websiteUrl.trim(),
          licenseText: licenseText.trim(),
          ratingText: ratingText.trim() || "4.9",
          ageRating: ageRating.trim() || "13+",
        }),
      });
      toast.success(`Aplikasi ${appName.trim()} berhasil ditambahkan.`);
      router.push(`/admin/detail/apps/${cleanSlug}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menambahkan aplikasi.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminShell
      title="Tambah Aplikasi Baru"
      description="Lengkapi informasi aplikasi, platform, status rilis, serta file unduhan (.apk / .exe)."
      actions={
        <Button variant="outline" size="sm" asChild>
          <Link href="/admin/apps">
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
            Kembali
          </Link>
        </Button>
      }
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Identitas &amp; Platform</CardTitle>
            <CardDescription>Informasi utama yang tampil di App Store dan metadata client.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Nama Aplikasi</Label>
                <Input
                  required
                  placeholder="Contoh: FX Movie Windows"
                  value={appName}
                  onChange={(e) => {
                    const v = e.target.value;
                    setAppName(v);
                    if (!appSlug) {
                      setAppSlug(
                        v
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, "-")
                          .replace(/^-+|-+$/g, ""),
                      );
                    }
                  }}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Slug URL (unik)</Label>
                <Input
                  required
                  placeholder="contoh: fx-movie-windows"
                  value={appSlug}
                  onChange={(e) => setAppSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Platform OS</Label>
                <select
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value as AppPlatform)}
                  className="flex h-9 w-full rounded-md border border-zinc-200 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                >
                  {PLATFORMS.map((p) => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Status Rilis</Label>
                <select
                  value={releaseStatus}
                  onChange={(e) => setReleaseStatus(e.target.value as ReleaseStatus)}
                  className="flex h-9 w-full rounded-md border border-zinc-200 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                >
                  {STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Kategori</Label>
                <Input value={category} onChange={(e) => setCategory(e.target.value)} />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Pengembang</Label>
                <Input value={developerName} onChange={(e) => setDeveloperName(e.target.value)} />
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

            <div className="space-y-1.5">
              <Label>Tagline Singkat</Label>
              <Input value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="Ringkasan satu kalimat" />
            </div>

            <div className="space-y-1.5">
              <Label>Deskripsi Lengkap</Label>
              <Textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Versi, File Unduhan &amp; Ikon</CardTitle>
            <CardDescription>Unggah installer .apk / .exe dan ikon aplikasi atau tempel URL.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div className="space-y-1.5">
                <Label>Versi Terbaru</Label>
                <Input value={latestVersion} onChange={(e) => setLatestVersion(e.target.value)} />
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
                <Input value={fileSize} onChange={(e) => setFileSize(e.target.value)} placeholder="48 MB" />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>File Download (.apk / .exe)</Label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  value={downloadUrl}
                  onChange={(e) => setDownloadUrl(e.target.value)}
                  placeholder="https://... atau klik Upload"
                  className="flex-1"
                />
                <label className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-zinc-200 bg-white px-3 text-xs font-semibold hover:bg-zinc-50">
                  {uploadingBinary ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Upload className="mr-1.5 h-3.5 w-3.5" />}
                  Upload .apk / .exe
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleUpload(f, "binary");
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Ikon Aplikasi</Label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  value={iconUrl}
                  onChange={(e) => setIconUrl(e.target.value)}
                  placeholder="https://..."
                  className="flex-1"
                />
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

            <div className="space-y-1.5">
              <Label>Catatan Rilis</Label>
              <Textarea rows={3} value={releaseNotes} onChange={(e) => setReleaseNotes(e.target.value)} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Informasi Metadata Aplikasi</CardTitle>
            <CardDescription>Menggantikan konfigurasi statis di information-app.ts.</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3">
          <Button type="button" variant="outline" asChild>
            <Link href="/admin/apps">Batal</Link>
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Save className="mr-1.5 h-4 w-4" />}
            Simpan &amp; Publikasikan
          </Button>
        </div>
      </form>
    </AdminShell>
  );
}
