"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Clock,
  Download,
  Globe,
  Laptop,
  Loader2,
  Monitor,
  ShieldCheck,
  Smartphone,
  Star,
  Wrench,
} from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  apiRequest,
  getAppDownloadPath,
  getPlatformLabel,
  getStatusSlug,
  type AppReleaseConfig,
} from "@/lib/api";

function PlatformIcon({ platform, className = "h-4 w-4" }: { platform?: string; className?: string }) {
  const p = (platform ?? "").toLowerCase();
  if (p === "windows") return <Monitor className={className} />;
  if (p === "macos" || p === "linux") return <Laptop className={className} />;
  if (p === "web") return <Globe className={className} />;
  return <Smartphone className={className} />;
}

export function AppStoreClient() {
  const [apps, setApps] = useState<AppReleaseConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [platformFilter, setPlatformFilter] = useState<string>("all");
  const [year, setYear] = useState(2026);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await apiRequest<{ apps: AppReleaseConfig[] }>("/apps");
        if (active) setApps(res.apps ?? []);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Gagal memuat daftar aplikasi.");
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const platforms = useMemo(() => {
    const unique = new Set(apps.map((a) => (a.platform || "android").toLowerCase()));
    return ["all", ...Array.from(unique)];
  }, [apps]);

  const visibleApps = useMemo(() => {
    if (platformFilter === "all") return apps;
    return apps.filter((a) => (a.platform || "android").toLowerCase() === platformFilter);
  }, [apps, platformFilter]);

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-950 flex flex-col">
      {/* Clean Minimalist Header */}
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandMark size={32} />
            <div>
              <div className="text-sm font-bold tracking-tight">FX Developer</div>
              <div className="text-[10px] font-medium text-zinc-500 uppercase tracking-wider">
                Official App Store
              </div>
            </div>
          </Link>

          <Button variant="outline" size="sm" asChild>
            <Link href="/admin">
              Developer Console
              <ArrowUpRight className="ml-1.5 h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-6 space-y-10">
        {/* Minimalist Hero */}
        <section className="max-w-2xl space-y-3">
          <Badge variant="outline" className="gap-1.5 bg-white text-zinc-700">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            Unduhan Resmi &amp; Terverifikasi
          </Badge>
          <h1 className="text-3xl font-extrabold tracking-tight text-zinc-950 sm:text-4xl">
            Unduh aplikasi resmi FX Developer
          </h1>
          <p className="text-sm leading-relaxed text-zinc-600 sm:text-base">
            Pilih aplikasi untuk perangkat Android, Windows, dan platform lainnya. Selalu terhubung dengan rilis versi terbaru.
          </p>
        </section>

        {/* Platform Filter Pills */}
        {platforms.length > 2 ? (
          <div className="flex flex-wrap gap-2">
            {platforms.map((p) => (
              <Button
                key={p}
                size="sm"
                variant={platformFilter === p ? "default" : "outline"}
                className={platformFilter === p ? "" : "bg-white"}
                onClick={() => setPlatformFilter(p)}
              >
                {p === "all" ? (
                  "Semua Platform"
                ) : (
                  <span className="inline-flex items-center gap-1.5">
                    <PlatformIcon platform={p} className="h-3.5 w-3.5" />
                    {getPlatformLabel(p)}
                  </span>
                )}
              </Button>
            ))}
          </div>
        ) : null}

        {/* Multi-App Cards Grid */}
        {loading ? (
          <div className="flex min-h-[260px] items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-zinc-500" />
          </div>
        ) : error ? (
          <Card>
            <CardContent className="py-12 text-center text-sm text-zinc-500">{error}</CardContent>
          </Card>
        ) : visibleApps.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-sm text-zinc-500">
              Belum ada aplikasi yang dipublikasikan.
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {visibleApps.map((app) => {
              const statusSlug = getStatusSlug(app);
              const isComingSoon = statusSlug === "coming-soon";
              const isMaintenance = statusSlug === "maintenance";
              const isBeta = statusSlug === "beta";
              const downloadPath = getAppDownloadPath(app);

              return (
                <Card
                  key={app.appSlug}
                  className="flex flex-col justify-between bg-white transition hover:border-zinc-300 hover:shadow-sm"
                >
                  <CardContent className="space-y-5 p-6">
                    {/* Top Row: Icon + Title + Status */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5 min-w-0">
                        {app.iconUrl ? (
                          <img
                            src={app.iconUrl}
                            alt={app.appName}
                            className="h-14 w-14 shrink-0 rounded-2xl border border-zinc-200 object-cover"
                          />
                        ) : (
                          <BrandMark size={56} />
                        )}
                        <div className="min-w-0">
                          <h2 className="truncate text-base font-bold text-zinc-950">
                            {app.appName}
                          </h2>
                          <div className="mt-1 flex items-center gap-1.5 text-xs text-zinc-500">
                            <PlatformIcon platform={app.platform} className="h-3.5 w-3.5" />
                            <span>{getPlatformLabel(app.platform)}</span>
                            <span>·</span>
                            <span>{app.category}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <p className="line-clamp-2 min-h-[2.5rem] text-xs leading-relaxed text-zinc-600">
                      {app.tagline || app.description || "Aplikasi resmi dari FX Developer."}
                    </p>

                    {/* Meta Strip */}
                    <div className="flex items-center justify-between border-y border-zinc-100 py-2.5 text-xs text-zinc-600">
                      <span className="font-mono font-semibold text-zinc-900">
                        v{app.latestVersion}
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {app.ratingText || "4.9"}
                      </span>
                      <span>{app.fileSize || "—"}</span>
                      {isComingSoon ? (
                        <Badge variant="outline" className="gap-1 text-zinc-500">
                          <Clock className="h-3 w-3" />
                          Segera
                        </Badge>
                      ) : isMaintenance ? (
                        <Badge className="gap-1 bg-amber-100 text-amber-800 hover:bg-amber-100">
                          <Wrench className="h-3 w-3" />
                          Maintenance
                        </Badge>
                      ) : isBeta ? (
                        <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100">
                          Beta
                        </Badge>
                      ) : (
                        <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100">
                          Released
                        </Badge>
                      )}
                    </div>

                    {/* Action Button */}
                    {isComingSoon ? (
                      <Button
                        disabled
                        className="w-full cursor-not-allowed bg-zinc-200 text-zinc-500 hover:bg-zinc-200"
                      >
                        <Clock className="mr-1.5 h-4 w-4" />
                        Segera Hadir
                      </Button>
                    ) : isMaintenance ? (
                      <Button variant="outline" className="w-full border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100" asChild>
                        <Link href={downloadPath}>
                          <Wrench className="mr-1.5 h-4 w-4" />
                          Maintenance — Lihat Info
                        </Link>
                      </Button>
                    ) : (
                      <Button className="w-full" asChild>
                        <Link href={downloadPath}>
                          <Download className="mr-1.5 h-4 w-4" />
                          Download
                        </Link>
                      </Button>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>

      <footer className="border-t border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-zinc-500 sm:flex-row sm:px-6">
          <span>&copy; {year} FX Developer. Seluruh hak cipta dilindungi.</span>
          <span>Distribusi resmi aplikasi FX Movie &amp; FX Ecosystem.</span>
        </div>
      </footer>
    </div>
  );
}
