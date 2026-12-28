"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Download,
  Globe,
  Laptop,
  Loader2,
  Mail,
  Monitor,
  ShieldCheck,
  Smartphone,
  Star,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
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
  apiRequest,
  formatShortDate,
  getPlatformLabel,
  getStatusSlug,
  type AppReleaseConfig,
  type AppReleaseHistoryItem,
} from "@/lib/api";

function PlatformIcon({ platform, className = "h-4 w-4" }: { platform?: string; className?: string }) {
  const p = (platform ?? "").toLowerCase();
  if (p === "windows") return <Monitor className={className} />;
  if (p === "macos" || p === "linux") return <Laptop className={className} />;
  if (p === "web") return <Globe className={className} />;
  return <Smartphone className={className} />;
}

function AppDownloadLandingContent() {
  const params = useParams<{ os: string; slug: string; status: string }>();
  const slug = String(params?.slug ?? "").trim().toLowerCase();

  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [app, setApp] = useState<AppReleaseConfig | null>(null);
  const [history, setHistory] = useState<AppReleaseHistoryItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  const loadLatest = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<{
        app: AppReleaseConfig;
        history: AppReleaseHistoryItem[];
      }>(`/apps/${slug}`);
      setApp(data.app);
      setHistory(data.history ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Aplikasi tidak ditemukan.");
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void loadLatest();
  }, [loadLatest]);

  const handleDownload = async () => {
    if (!app) return;
    setDownloading(true);
    try {
      const res = await apiRequest<{ downloadUrl: string; downloadCount: number }>(
        `/apps/${app.appSlug}/download`,
        { method: "POST" },
      );
      setApp((prev) => (prev ? { ...prev, downloadCount: res.downloadCount } : prev));
      const targetUrl = res.downloadUrl || app.downloadUrl;
      if (targetUrl) {
        window.open(targetUrl, "_blank", "noopener,noreferrer");
        toast.success("Unduhan versi terbaru dimulai.");
      } else {
        toast.error("File unduhan belum diunggah oleh admin.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal memulai unduhan.");
    } finally {
      setDownloading(false);
    }
  };

  const liveStatus = app ? getStatusSlug(app) : "released";
  const isComingSoon = liveStatus === "coming-soon";
  const isMaintenance = liveStatus === "maintenance";

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-950">
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-700 hover:text-zinc-950">
            <ArrowLeft className="h-4 w-4" />
            App Store
          </Link>
          <div className="flex items-center gap-2">
            <BrandMark size={26} />
            <span className="text-xs font-bold tracking-tight">FX Developer</span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        {loading ? (
          <div className="flex min-h-[340px] items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-zinc-500" />
          </div>
        ) : error || !app ? (
          <Card>
            <CardContent className="space-y-4 py-16 text-center">
              <p className="text-sm text-zinc-600">{error || "Aplikasi tidak ditemukan."}</p>
              <Button variant="outline" size="sm" asChild>
                <Link href="/">Kembali ke App Store</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {/* Hero Summary Card */}
            <Card className="bg-white">
              <CardContent className="flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
                <div className="flex items-start gap-5">
                  {app.iconUrl ? (
                    <img
                      src={app.iconUrl}
                      alt={app.appName}
                      className="h-20 w-20 shrink-0 rounded-3xl border border-zinc-200 object-cover shadow-xs"
                    />
                  ) : (
                    <BrandMark size={80} />
                  )}

                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="text-2xl font-extrabold tracking-tight text-zinc-950 sm:text-3xl">
                        {app.appName}
                      </h1>
                      {isComingSoon ? (
                        <Badge variant="outline" className="gap-1 text-zinc-500">
                          <Clock className="h-3 w-3" />
                          Segera Hadir
                        </Badge>
                      ) : isMaintenance ? (
                        <Badge className="gap-1 bg-amber-100 text-amber-800 hover:bg-amber-100">
                          <Wrench className="h-3 w-3" />
                          Maintenance
                        </Badge>
                      ) : (
                        <Badge className="gap-1 bg-emerald-100 text-emerald-800 hover:bg-emerald-100">
                          <CheckCircle2 className="h-3 w-3" />
                          {liveStatus === "beta" ? "Beta" : "Released"}
                        </Badge>
                      )}
                    </div>

                    <p className="text-sm text-zinc-600">
                      {app.tagline || "Aplikasi resmi dari FX Developer."}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-500">
                      <span className="inline-flex items-center gap-1 font-medium text-zinc-700">
                        <PlatformIcon platform={app.platform} className="h-3.5 w-3.5" />
                        {getPlatformLabel(app.platform)}
                      </span>
                      <span>·</span>
                      <span className="font-mono font-semibold text-zinc-900">
                        v{app.latestVersion} (Terbaru)
                      </span>
                      <span>·</span>
                      <span>{app.fileSize || "—"}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {app.ratingText}
                      </span>
                      <span>·</span>
                      <span>{app.downloadCount.toLocaleString("id-ID")} unduhan</span>
                    </div>
                  </div>
                </div>

                <div className="shrink-0 sm:min-w-[200px]">
                  {isComingSoon ? (
                    <Button
                      size="lg"
                      disabled
                      className="w-full cursor-not-allowed bg-zinc-200 text-zinc-500 hover:bg-zinc-200"
                    >
                      <Clock className="mr-2 h-4 w-4" />
                      Segera Hadir
                    </Button>
                  ) : isMaintenance ? (
                    <Button
                      size="lg"
                      disabled
                      className="w-full cursor-not-allowed bg-amber-100 text-amber-800 hover:bg-amber-100"
                    >
                      <Wrench className="mr-2 h-4 w-4" />
                      Maintenance
                    </Button>
                  ) : (
                    <Button
                      size="lg"
                      className="w-full"
                      disabled={downloading}
                      onClick={() => void handleDownload()}
                    >
                      {downloading ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Download className="mr-2 h-4 w-4" />
                      )}
                      Download v{app.latestVersion}
                    </Button>
                  )}
                  <p className="mt-2 text-center text-[11px] text-zinc-400">
                    <ShieldCheck className="mr-1 inline h-3.5 w-3.5 text-emerald-600" />
                    File resmi dari FX Developer
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Maintenance Banner */}
            {isMaintenance ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900">
                <div className="font-bold">{app.updateTitle || "Aplikasi Sedang Maintenance"}</div>
                <p className="mt-1 text-xs text-amber-800">
                  {app.updateMessage || "Kami sedang melakukan pembaruan sistem. Silakan kembali beberapa saat lagi."}
                </p>
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              {/* Left 2 cols */}
              <div className="space-y-6 lg:col-span-2">
                {/* Screenshots */}
                {app.screenshots && app.screenshots.length > 0 ? (
                  <Card className="bg-white">
                    <CardHeader>
                      <CardTitle className="text-base">Pratinjau</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {app.screenshots.map((url, idx) => (
                          <img
                            key={`${url}-${idx}`}
                            src={url}
                            alt={`${app.appName} screenshot ${idx + 1}`}
                            className="aspect-video w-full rounded-xl border border-zinc-200 object-cover"
                          />
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ) : null}

                {/* Description */}
                <Card className="bg-white">
                  <CardHeader>
                    <CardTitle className="text-base">Tentang {app.appName}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm leading-relaxed text-zinc-600">
                    <p>{app.description || "Aplikasi resmi dari ekosistem FX Developer."}</p>
                  </CardContent>
                </Card>

                {/* Changelog */}
                {app.releaseNotes ? (
                  <Card className="bg-white">
                    <CardHeader>
                      <CardTitle className="text-base">Yang Baru di v{app.latestVersion}</CardTitle>
                      <CardDescription>Diperbarui {formatShortDate(app.updatedAt)}</CardDescription>
                    </CardHeader>
                    <CardContent className="whitespace-pre-line text-sm leading-relaxed text-zinc-600">
                      {app.releaseNotes}
                    </CardContent>
                  </Card>
                ) : null}

                {/* History */}
                {history.length > 0 ? (
                  <Card className="bg-white">
                    <CardHeader>
                      <CardTitle className="text-base">Riwayat Versi</CardTitle>
                    </CardHeader>
                    <CardContent className="divide-y divide-zinc-100">
                      {history.map((item) => (
                        <div key={item.id} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
                          <div>
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className="font-mono text-xs">
                                v{item.version}
                              </Badge>
                              <span className="text-xs text-zinc-400">
                                {formatShortDate(item.createdAt)}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-zinc-600">
                              {item.releaseNotes || "Pembaruan versi."}
                            </p>
                          </div>
                          {item.downloadUrl && !isComingSoon && !isMaintenance ? (
                            <Button size="sm" variant="outline" asChild>
                              <a href={item.downloadUrl} target="_blank" rel="noopener noreferrer">
                                Unduh
                              </a>
                            </Button>
                          ) : null}
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                ) : null}
              </div>

              {/* Right Sidebar Info */}
              <div className="space-y-4">
                <Card className="bg-white">
                  <CardHeader>
                    <CardTitle className="text-base">Informasi Aplikasi</CardTitle>
                  </CardHeader>
                  <CardContent className="divide-y divide-zinc-100 text-xs">
                    {[
                      { label: "Pengembang", value: app.developerName },
                      { label: "Platform", value: getPlatformLabel(app.platform) },
                      { label: "Kategori", value: app.category },
                      { label: "Versi Terbaru", value: `v${app.latestVersion}`, mono: true },
                      { label: "Build Number", value: app.buildNumber || "—", mono: true },
                      { label: "Ukuran File", value: app.fileSize || "—" },
                      { label: "Rating Usia", value: app.ageRating || "13+" },
                      { label: "Lisensi", value: app.licenseText || "—" },
                    ].map((row) => (
                      <div key={row.label} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                        <span className="text-zinc-500">{row.label}</span>
                        <span className={`text-right font-semibold text-zinc-900 ${row.mono ? "font-mono" : ""}`}>
                          {row.value}
                        </span>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                <Card className="bg-white">
                  <CardContent className="space-y-2.5 p-4 text-xs text-zinc-600">
                    {app.contactEmail ? (
                      <div className="flex items-center gap-2">
                        <Mail className="h-3.5 w-3.5 text-zinc-400" />
                        <span>{app.contactEmail}</span>
                      </div>
                    ) : null}
                    {app.websiteUrl ? (
                      <div className="flex items-center gap-2">
                        <Globe className="h-3.5 w-3.5 text-zinc-400" />
                        <span>{app.websiteUrl}</span>
                      </div>
                    ) : null}
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function AppDownloadLatestPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-zinc-50">
          <Loader2 className="h-6 w-6 animate-spin text-zinc-500" />
        </div>
      }
    >
      <AppDownloadLandingContent />
    </Suspense>
  );
}
