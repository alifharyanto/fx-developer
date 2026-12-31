"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Globe,
  Laptop,
  Loader2,
  Mail,
  Monitor,
  Share,
  ShieldCheck,
  Smartphone,
  Star,
  Wrench,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { BrandMark } from "@/components/BrandMark";
import {
  apiRequest,
  formatShortDate,
  getPlatformLabel,
  getStatusSlug,
  type AppReleaseConfig,
  type AppReleaseHistoryItem,
} from "@/lib/api";

function PlatformIcon({
  platform,
  className = "h-4 w-4",
}: {
  platform?: string;
  className?: string;
}) {
  const p = (platform ?? "").toLowerCase();
  if (p === "windows") return <Monitor className={className} />;
  if (p === "macos" || p === "linux") return <Laptop className={className} />;
  if (p === "web") return <Globe className={className} />;
  return <Smartphone className={className} />;
}

function formatCompactCount(count: number): string {
  if (!Number.isFinite(count) || count <= 0) return "0";
  if (count >= 1000000) return `${(count / 1000000).toFixed(1).replace(".", ",")}M`;
  if (count >= 1000) return `${(count / 1000).toFixed(1).replace(".", ",")}K`;
  return String(count);
}

function AppDownloadLandingContent() {
  const params = useParams<{ os: string; slug: string; status: string }>();
  const slug = String(params?.slug ?? "").trim().toLowerCase();

  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [app, setApp] = useState<AppReleaseConfig | null>(null);
  const [history, setHistory] = useState<AppReleaseHistoryItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isStuck, setIsStuck] = useState(false);
  const [expandDesc, setExpandDesc] = useState(false);
  const [expandNotes, setExpandNotes] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const previewTrackRef = useRef<HTMLDivElement | null>(null);
  const historyRef = useRef<HTMLElement | null>(null);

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

  useEffect(() => {
    const onScroll = () => setIsStuck(window.scrollY > 110);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxIdx(null);
      if (e.key === "ArrowRight" && app?.screenshots?.length) {
        setLightboxIdx((i) => (i === null ? 0 : (i + 1) % app.screenshots.length));
      }
      if (e.key === "ArrowLeft" && app?.screenshots?.length) {
        setLightboxIdx((i) =>
          i === null ? 0 : (i - 1 + app.screenshots.length) % app.screenshots.length,
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIdx, app?.screenshots]);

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

  const handleShare = async () => {
    try {
      const shareUrl = window.location.href;
      if (navigator.share) {
        await navigator.share({ title: app?.appName || "FX App Store", url: shareUrl });
      } else {
        await navigator.clipboard.writeText(shareUrl);
        toast.success("Tautan aplikasi disalin ke clipboard.");
      }
    } catch {
      // Abaikan jika user membatalkan dialog share
    }
  };

  const scrollPreviews = (dir: -1 | 1) => {
    const track = previewTrackRef.current;
    if (!track) return;
    track.scrollBy({ left: dir * Math.round(track.clientWidth * 0.72), behavior: "smooth" });
  };

  const liveStatus = app ? getStatusSlug(app) : "released";
  const isComingSoon = liveStatus === "coming-soon";
  const isMaintenance = liveStatus === "maintenance";
  const isBeta = liveStatus === "beta";
  const ratingNumber = Number.parseFloat(app?.ratingText || "4.9") || 4.9;
  const descIsLong = (app?.description || "").length > 220;
  const notesIsLong = (app?.releaseNotes || "").length > 240;

  return (
    <div className="min-h-screen bg-white text-black">
      {/* Authentic iOS Frosted Sticky Nav Bar */}
      <div className="ios-sticky-shell">
        <header className={`ios-sticky-bar ${isStuck ? "is-stuck" : ""}`}>
          <div className="mx-auto grid h-14 max-w-[980px] grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 sm:px-6">
            <Link
              href="/"
              className="inline-flex w-fit items-center gap-0.5 text-[16px] font-medium text-[#007AFF] hover:opacity-75 ios-focus rounded-lg pr-2"
            >
              <ChevronLeft className="h-5 w-5" />
              <span>App Store</span>
            </Link>

            {/* Center mini icon fading in when scrolled (classic iOS App Store signature!) */}
            <div
              className={`flex items-center gap-2 transition-all duration-200 ${
                isStuck && app
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-1 pointer-events-none"
              }`}
            >
              {app?.iconUrl ? (
                <img
                  src={app.iconUrl}
                  alt=""
                  className="h-7 w-7 rounded-[7px] border border-black/[0.08] object-cover"
                />
              ) : (
                <div className="h-7 w-7 overflow-hidden rounded-[7px] border border-black/[0.08] bg-black flex items-center justify-center">
                  <BrandMark size={28} />
                </div>
              )}
              <span className="hidden sm:inline max-w-[180px] truncate text-[14px] font-semibold">
                {app?.appName}
              </span>
            </div>

            {/* Right: mini GET button when scrolled + Share */}
            <div className="flex items-center justify-end gap-2">
              {app && !isComingSoon && !isMaintenance ? (
                <button
                  type="button"
                  disabled={downloading}
                  onClick={() => void handleDownload()}
                  className={`ios-press ios-focus rounded-full bg-[#007AFF] px-4 py-1 text-[12px] font-bold text-white transition-all duration-200 cursor-pointer ${
                    isStuck ? "opacity-100 scale-100" : "opacity-0 scale-95 pointer-events-none"
                  }`}
                >
                  {downloading ? "..." : "DAPATKAN"}
                </button>
              ) : null}
              {app ? (
                <button
                  type="button"
                  onClick={() => void handleShare()}
                  aria-label="Bagikan aplikasi"
                  className="ios-press ios-focus flex h-8 w-8 items-center justify-center rounded-full text-[#007AFF] hover:bg-[#F2F2F7] cursor-pointer"
                >
                  <Share className="h-[18px] w-[18px]" />
                </button>
              ) : null}
            </div>
          </div>
        </header>
      </div>

      <main className="mx-auto max-w-[980px] px-5 pb-20 pt-4 sm:px-6 sm:pt-8">
        {loading ? (
          <div className="flex min-h-[380px] flex-col items-center justify-center gap-3">
            <Loader2 className="h-7 w-7 animate-spin text-[#8E8E93]" />
            <p className="text-[14px] text-[#8E8E93]">Memuat halaman aplikasi...</p>
          </div>
        ) : error || !app ? (
          <div className="rounded-[24px] bg-[#F2F2F7] px-6 py-16 text-center space-y-4">
            <p className="text-[16px] font-semibold text-black">{error || "Aplikasi tidak ditemukan."}</p>
            <Link
              href="/"
              className="inline-flex items-center rounded-full bg-[#007AFF] px-5 py-2 text-[14px] font-semibold text-white hover:bg-[#0062CC]"
            >
              Kembali ke App Store
            </Link>
          </div>
        ) : (
          <div className="space-y-8">
            {/* 1. Authentic iOS App Store Product Header */}
            <section className="flex flex-col gap-5 sm:flex-row sm:items-stretch sm:gap-7">
              <div className="shrink-0">
                {app.iconUrl ? (
                  <img
                    src={app.iconUrl}
                    alt={app.appName}
                    className="h-[108px] w-[108px] sm:h-[132px] sm:w-[132px] rounded-[24px] sm:rounded-[30px] border border-black/[0.08] object-cover shadow-[0_10px_28px_rgba(0,0,0,0.1)]"
                  />
                ) : (
                  <div className="h-[108px] w-[108px] sm:h-[132px] sm:w-[132px] overflow-hidden rounded-[24px] sm:rounded-[30px] border border-black/[0.08] bg-black flex items-center justify-center shadow-[0_10px_28px_rgba(0,0,0,0.1)]">
                    <BrandMark size={132} />
                  </div>
                )}
              </div>

              <div className="flex flex-1 flex-col justify-between gap-4 min-w-0">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-[26px] sm:text-[32px] font-bold leading-[1.12] tracking-[-0.03em] text-black">
                      {app.appName}
                    </h1>
                    {isBeta ? (
                      <span className="rounded-md bg-[#007AFF]/10 px-2 py-0.5 text-[11px] font-bold text-[#007AFF]">
                        BETA
                      </span>
                    ) : null}
                  </div>
                  <p className="text-[16px] text-[#8E8E93] leading-snug">
                    {app.tagline || app.category || "Aplikasi resmi dari FX Developer"}
                  </p>
                  <p className="text-[13px] font-medium text-[#007AFF]">
                    {app.developerName || "FX Developer"}
                  </p>
                </div>

                {/* Action row (solid iOS blue pill CTA + Share) */}
                <div className="flex flex-wrap items-center gap-3">
                  {isComingSoon ? (
                    <button
                      type="button"
                      disabled
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#F2F2F7] px-6 text-[14px] font-bold text-[#8E8E93] cursor-not-allowed"
                    >
                      <Clock className="h-4 w-4" />
                      SEGERA HADIR
                    </button>
                  ) : isMaintenance ? (
                    <button
                      type="button"
                      disabled
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-amber-100 px-6 text-[14px] font-bold text-amber-800 cursor-not-allowed"
                    >
                      <Wrench className="h-4 w-4" />
                      MAINTENANCE
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={downloading}
                      onClick={() => void handleDownload()}
                      className="ios-press ios-focus inline-flex h-9 items-center gap-2 rounded-full bg-[#007AFF] px-7 text-[14px] font-bold text-white shadow-[0_4px_12px_rgba(0,122,255,0.28)] hover:bg-[#0062CC] disabled:opacity-60 cursor-pointer"
                    >
                      {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                      {downloading ? "MENYIAPKAN..." : `DAPATKAN · v${app.latestVersion}`}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => void handleShare()}
                    className="ios-press ios-focus inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#F2F2F7] text-[#007AFF] hover:bg-[#E5E5EA] cursor-pointer"
                    aria-label="Bagikan tautan"
                  >
                    <Share className="h-4 w-4" />
                  </button>

                  <span className="inline-flex items-center gap-1 text-[12px] text-[#8E8E93]">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                    File resmi terverifikasi
                  </span>
                </div>
              </div>
            </section>

            {/* Maintenance Banner */}
            {isMaintenance ? (
              <div className="rounded-[18px] border border-amber-200 bg-amber-50 px-5 py-4 text-[14px] text-amber-900">
                <p className="font-bold">{app.updateTitle || "Aplikasi Sedang Maintenance"}</p>
                <p className="mt-1 text-[13px] text-amber-800">
                  {app.updateMessage ||
                    "Kami sedang melakukan pembaruan sistem. Silakan kembali beberapa saat lagi."}
                </p>
              </div>
            ) : null}

            {/* 2. Authentic iOS Horizontal Stats Strip */}
            <section
              aria-label="Ringkasan aplikasi"
              className="border-y border-[#E5E5EA] py-4 overflow-x-auto ios-carousel-track"
            >
              <div className="flex min-w-max w-full items-center justify-between divide-x divide-[#E5E5EA]">
                <div className="flex min-w-[116px] flex-1 flex-col items-center px-4 text-center">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#8E8E93]">
                    Penilaian
                  </span>
                  <span className="mt-1 text-[21px] font-bold leading-none text-[#6E6E73] tabular-nums">
                    {app.ratingText || "4.9"}
                  </span>
                  <div className="mt-1.5 flex items-center gap-0.5 text-[#8E8E93]">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`h-2.5 w-2.5 ${
                          n <= Math.round(ratingNumber)
                            ? "fill-[#8E8E93] text-[#8E8E93]"
                            : "text-[#C7C7CC]"
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex min-w-[96px] flex-1 flex-col items-center px-4 text-center">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#8E8E93]">
                    Usia
                  </span>
                  <span className="mt-1 text-[21px] font-bold leading-none text-[#6E6E73]">
                    {app.ageRating || "13+"}
                  </span>
                  <span className="mt-1.5 text-[11px] text-[#8E8E93]">Tahun</span>
                </div>

                <div className="flex min-w-[116px] flex-1 flex-col items-center px-4 text-center">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#8E8E93]">
                    Platform
                  </span>
                  <div className="mt-1 flex h-[21px] items-center justify-center text-[#6E6E73]">
                    <PlatformIcon platform={app.platform} className="h-5 w-5" />
                  </div>
                  <span className="mt-1.5 text-[11px] font-medium text-[#8E8E93]">
                    {getPlatformLabel(app.platform)}
                  </span>
                </div>

                <div className="flex min-w-[110px] flex-1 flex-col items-center px-4 text-center">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#8E8E93]">
                    Unduhan
                  </span>
                  <span className="mt-1 text-[21px] font-bold leading-none text-[#6E6E73] tabular-nums">
                    {formatCompactCount(app.downloadCount || 0)}
                  </span>
                  <span className="mt-1.5 text-[11px] text-[#8E8E93]">Total</span>
                </div>

                <div className="flex min-w-[106px] flex-1 flex-col items-center px-4 text-center">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#8E8E93]">
                    Ukuran
                  </span>
                  <span className="mt-1 text-[19px] font-bold leading-none text-[#6E6E73] tabular-nums">
                    {app.fileSize || "—"}
                  </span>
                  <span className="mt-1.5 text-[11px] text-[#8E8E93]">Installer</span>
                </div>

                <div className="flex min-w-[104px] flex-1 flex-col items-center px-4 text-center">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#8E8E93]">
                    Versi
                  </span>
                  <span className="mt-1 font-mono text-[19px] font-bold leading-none text-[#6E6E73]">
                    {app.latestVersion}
                  </span>
                  <span className="mt-1.5 text-[11px] text-[#8E8E93]">
                    {isComingSoon ? "Segera" : isBeta ? "Beta" : "Stabil"}
                  </span>
                </div>
              </div>
            </section>

            {/* 3. Authentic iOS "Yang Baru" Section */}
            {app.releaseNotes ? (
              <section className="border-b border-[#E5E5EA] pb-8 space-y-2.5">
                <div className="flex items-baseline justify-between gap-4">
                  <h2 className="text-[22px] font-bold tracking-[-0.025em] text-black">
                    Yang Baru
                  </h2>
                  {history.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => historyRef.current?.scrollIntoView({ behavior: "smooth" })}
                      className="text-[15px] font-medium text-[#007AFF] hover:underline cursor-pointer ios-focus rounded"
                    >
                      Riwayat Versi
                    </button>
                  ) : null}
                </div>

                <div className="flex items-center justify-between text-[13px] text-[#8E8E93]">
                  <span className="font-medium">Versi {app.latestVersion}</span>
                  <span>{formatShortDate(app.updatedAt)}</span>
                </div>

                <div className="pt-1 text-[15px] leading-[1.55] text-[#1C1C1E] whitespace-pre-line">
                  {expandNotes || !notesIsLong
                    ? app.releaseNotes
                    : `${app.releaseNotes.slice(0, 240)}...`}
                  {notesIsLong ? (
                    <button
                      type="button"
                      onClick={() => setExpandNotes((v) => !v)}
                      className="ml-2 text-[14px] font-medium text-[#007AFF] hover:underline cursor-pointer"
                    >
                      {expandNotes ? "ringkas" : "selengkapnya"}
                    </button>
                  ) : null}
                </div>
              </section>
            ) : null}

            {/* 4. Authentic iOS "Pratinjau" Scroll-Snap Screenshot Gallery */}
            {app.screenshots && app.screenshots.length > 0 ? (
              <section
                aria-roledescription="carousel"
                aria-label="Pratinjau aplikasi"
                className="border-b border-[#E5E5EA] pb-8 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-[22px] font-bold tracking-[-0.025em] text-black">
                    Pratinjau
                  </h2>
                  {app.screenshots.length > 1 ? (
                    <div className="hidden sm:flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => scrollPreviews(-1)}
                        aria-label="Pratinjau sebelumnya"
                        className="ios-press ios-focus flex h-8 w-8 items-center justify-center rounded-full bg-[#F2F2F7] text-[#3C3C43] hover:bg-[#E5E5EA] cursor-pointer"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollPreviews(1)}
                        aria-label="Pratinjau berikutnya"
                        className="ios-press ios-focus flex h-8 w-8 items-center justify-center rounded-full bg-[#F2F2F7] text-[#3C3C43] hover:bg-[#E5E5EA] cursor-pointer"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  ) : null}
                </div>

                <div ref={previewTrackRef} className="ios-carousel-track gap-4 pb-1">
                  {app.screenshots.map((url, idx) => (
                    <button
                      key={`${url}-${idx}`}
                      type="button"
                      onClick={() => setLightboxIdx(idx)}
                      className="ios-press ios-focus w-[84%] sm:w-[48%] lg:w-[42%] shrink-0 snap-start overflow-hidden rounded-[20px] border border-black/[0.08] bg-[#F2F2F7] shadow-[0_6px_18px_rgba(0,0,0,0.06)] cursor-zoom-in"
                    >
                      <img
                        src={url}
                        alt={`${app.appName} pratinjau ${idx + 1}`}
                        className="aspect-video w-full object-cover"
                      />
                    </button>
                  ))}
                </div>

                <p className="inline-flex items-center gap-1.5 text-[12px] text-[#8E8E93]">
                  <PlatformIcon platform={app.platform} className="h-3.5 w-3.5" />
                  Tersedia untuk {getPlatformLabel(app.platform)}
                </p>
              </section>
            ) : null}

            {/* 5. Description & Developer Credit */}
            <section className="border-b border-[#E5E5EA] pb-8 space-y-5">
              <div className="text-[15px] leading-[1.6] text-[#1C1C1E]">
                {expandDesc || !descIsLong
                  ? app.description || "Aplikasi resmi dari ekosistem FX Developer."
                  : `${(app.description || "").slice(0, 220)}...`}
                {descIsLong ? (
                  <button
                    type="button"
                    onClick={() => setExpandDesc((v) => !v)}
                    className="ml-2 text-[14px] font-medium text-[#007AFF] hover:underline cursor-pointer"
                  >
                    {expandDesc ? "ringkas" : "selengkapnya"}
                  </button>
                ) : null}
              </div>

              <div className="flex items-center justify-between pt-2">
                <div>
                  <p className="text-[15px] font-medium text-[#007AFF]">
                    {app.developerName || "FX Developer"}
                  </p>
                  <p className="text-[12px] text-[#8E8E93]">Pengembang</p>
                </div>
                <Link
                  href="/"
                  className="inline-flex items-center gap-0.5 text-[13px] font-medium text-[#8E8E93] hover:text-black"
                >
                  Lihat Aplikasi Lainnya
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
            </section>

            {/* 6. Authentic iOS "Informasi" Key-Value List */}
            <section className="space-y-2">
              <h2 className="text-[22px] font-bold tracking-[-0.025em] text-black pb-2">
                Informasi
              </h2>
              <div className="divide-y divide-[#E5E5EA] border-t border-b border-[#E5E5EA] text-[14px]">
                {[
                  { label: "Pengembang", value: app.developerName || "FX Developer" },
                  { label: "Ukuran", value: app.fileSize || "—" },
                  { label: "Kategori", value: app.category || "—" },
                  { label: "Kompatibilitas", value: getPlatformLabel(app.platform) },
                  { label: "Versi Terbaru", value: `v${app.latestVersion}`, mono: true },
                  { label: "Build Number", value: app.buildNumber || "—", mono: true },
                  { label: "Rating Usia", value: app.ageRating || "13+" },
                  { label: "Lisensi", value: app.licenseText || "FX Developer License" },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-4 py-3"
                  >
                    <span className="text-[#8E8E93]">{row.label}</span>
                    <span
                      className={`text-right font-medium text-black ${row.mono ? "font-mono text-[13px]" : ""}`}
                    >
                      {row.value}
                    </span>
                  </div>
                ))}

                {app.contactEmail ? (
                  <div className="flex items-center justify-between gap-4 py-3">
                    <span className="text-[#8E8E93] inline-flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5" />
                      Dukungan
                    </span>
                    <a
                      href={`mailto:${app.contactEmail}`}
                      className="text-right font-medium text-[#007AFF] hover:underline"
                    >
                      {app.contactEmail}
                    </a>
                  </div>
                ) : null}

                {app.websiteUrl ? (
                  <div className="flex items-center justify-between gap-4 py-3">
                    <span className="text-[#8E8E93] inline-flex items-center gap-1.5">
                      <Globe className="h-3.5 w-3.5" />
                      Situs Web
                    </span>
                    <span className="text-right font-medium text-[#007AFF]">
                      {app.websiteUrl}
                    </span>
                  </div>
                ) : null}
              </div>
            </section>

            {/* 7. Version History */}
            {history.length > 0 ? (
              <section ref={historyRef} className="space-y-2 pt-2">
                <h2 className="text-[22px] font-bold tracking-[-0.025em] text-black pb-2">
                  Riwayat Versi
                </h2>
                <div className="divide-y divide-[#E5E5EA] border-t border-b border-[#E5E5EA]">
                  {history.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-4 py-4"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-mono text-[15px] font-semibold text-black">
                            v{item.version}
                          </span>
                          <span className="text-[12px] text-[#8E8E93]">
                            {formatShortDate(item.createdAt)}
                          </span>
                          {item.fileSize ? (
                            <span className="text-[12px] text-[#8E8E93]">· {item.fileSize}</span>
                          ) : null}
                        </div>
                        <p className="whitespace-pre-line text-[13px] leading-relaxed text-[#6E6E73]">
                          {item.releaseNotes || "Pembaruan stabilitas dan performa."}
                        </p>
                      </div>
                      {item.downloadUrl && !isComingSoon && !isMaintenance ? (
                        <a
                          href={item.downloadUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ios-press ios-focus shrink-0 rounded-full bg-[#F2F2F7] px-4 py-1.5 text-[12px] font-bold text-[#007AFF] hover:bg-[#007AFF] hover:text-white"
                        >
                          Unduh
                        </a>
                      ) : null}
                    </div>
                  ))}
                </div>
              </section>
            ) : null}
          </div>
        )}
      </main>

      {/* Lightbox Preview Modal */}
      {lightboxIdx !== null && app?.screenshots?.[lightboxIdx] ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau layar penuh"
          onClick={() => setLightboxIdx(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-md"
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            aria-label="Tutup pratinjau"
            className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={app.screenshots[lightboxIdx]}
            alt={`${app.appName} pratinjau ${lightboxIdx + 1}`}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] max-w-[92vw] rounded-[18px] object-contain shadow-2xl"
          />
          {app.screenshots.length > 1 ? (
            <div className="absolute bottom-6 flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() =>
                  setLightboxIdx(
                    (lightboxIdx - 1 + app.screenshots.length) % app.screenshots.length,
                  )
                }
                aria-label="Sebelumnya"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <span className="text-[13px] font-semibold text-white tabular-nums">
                {lightboxIdx + 1} / {app.screenshots.length}
              </span>
              <button
                type="button"
                onClick={() => setLightboxIdx((lightboxIdx + 1) % app.screenshots.length)}
                aria-label="Berikutnya"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export default function AppDownloadLatestPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-white">
          <Loader2 className="h-7 w-7 animate-spin text-[#8E8E93]" />
        </div>
      }
    >
      <AppDownloadLandingContent />
    </Suspense>
  );
}
