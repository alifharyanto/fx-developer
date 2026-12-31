"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Globe,
  Laptop,
  Layers,
  Loader2,
  Monitor,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  UserRound,
  Wrench,
  X,
} from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import {
  apiRequest,
  getAppDownloadPath,
  getPlatformLabel,
  getStatusSlug,
  type AppReleaseConfig,
} from "@/lib/api";

type StoreTab = "today" | "apps" | "search";

function PlatformIcon({
  platform,
  className = "h-3.5 w-3.5",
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

function getHeroTheme(app: AppReleaseConfig, index: number): {
  bg: string;
  kicker: string;
  subtitle: string;
} {
  const p = (app.platform || "").toLowerCase();
  const slug = (app.appSlug || "").toLowerCase();

  if (slug.includes("movie") && p === "android") {
    return {
      bg: "linear-gradient(155deg, #16161d 0%, #3d0c14 48%, #9b111e 100%)",
      kicker: "APLIKASI HARI INI",
      subtitle: "Nonton film, serial & anime favorit dengan pengalaman sinematik di genggaman.",
    };
  }
  if (slug.includes("movie") && p === "windows") {
    return {
      bg: "linear-gradient(155deg, #0b1220 0%, #172554 50%, #1d4ed8 100%)",
      kicker: "PILIHAN EDITOR DESKTOP",
      subtitle: "Layar lebar, kualitas tajam, unduhan offline, dan sinkronisasi penuh dengan mobile.",
    };
  }

  const palettes = [
    {
      bg: "linear-gradient(155deg, #18181b 0%, #27272a 55%, #3f3f46 100%)",
      kicker: "RILIS UNGGULAN",
      subtitle: "Aplikasi resmi terverifikasi langsung dari ekosistem FX Developer.",
    },
    {
      bg: "linear-gradient(155deg, #062825 0%, #0f766e 55%, #14b8a6 100%)",
      kicker: "SOROTAN EKOSISTEM",
      subtitle: "Dirancang ringan, cepat, dan selalu terhubung ke rilis terbaru.",
    },
    {
      bg: "linear-gradient(155deg, #2e1065 0%, #5b21b6 55%, #7c3aed 100%)",
      kicker: "DIREKOMENDASIKAN",
      subtitle: "Hadir dengan pembaruan stabil dan dukungan resmi lintas perangkat.",
    },
  ];
  return palettes[index % palettes.length];
}

function getIosActionLabel(app: AppReleaseConfig) {
  const statusSlug = getStatusSlug(app);
  if (statusSlug === "coming-soon") return { label: "SEGERA", kind: "disabled" as const };
  if (statusSlug === "maintenance") return { label: "INFO", kind: "maintenance" as const };
  return { label: "DAPATKAN", kind: "active" as const };
}

function AppSquircleIcon({
  app,
  size = 60,
  className = "",
}: {
  app: AppReleaseConfig;
  size?: number;
  className?: string;
}) {
  const radius = Math.round(size * 0.225);
  if (app.iconUrl) {
    return (
      <img
        src={app.iconUrl}
        alt={app.appName}
        style={{ width: size, height: size, borderRadius: radius }}
        className={`shrink-0 border border-black/[0.08] object-cover shadow-[0_4px_14px_rgba(0,0,0,0.08)] ${className}`}
      />
    );
  }
  return (
    <div
      style={{ width: size, height: size, borderRadius: radius }}
      className={`shrink-0 overflow-hidden border border-black/[0.08] shadow-[0_4px_14px_rgba(0,0,0,0.08)] flex items-center justify-center bg-black ${className}`}
    >
      <BrandMark size={size} />
    </div>
  );
}

export function AppStoreClient() {
  const [apps, setApps] = useState<AppReleaseConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<StoreTab>("today");
  const [platformFilter, setPlatformFilter] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [isStuck, setIsStuck] = useState(false);
  const [dateLabel, setDateLabel] = useState("HARI INI");
  const [year, setYear] = useState(2026);
  const [activeSlide, setActiveSlide] = useState(0);
  const [slideAnnouncement, setSlideAnnouncement] = useState("");

  const carouselRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const settleTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const now = new Date();
    setYear(now.getFullYear());
    try {
      setDateLabel(
        new Intl.DateTimeFormat("id-ID", {
          weekday: "long",
          day: "numeric",
          month: "long",
        })
          .format(now)
          .toUpperCase(),
      );
    } catch {
      setDateLabel("HARI INI");
    }
  }, []);

  useEffect(() => {
    const onScroll = () => setIsStuck(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (activeTab === "search") {
      window.setTimeout(() => searchInputRef.current?.focus(), 40);
    }
  }, [activeTab]);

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

  const filteredByPlatform = useMemo(() => {
    if (platformFilter === "all") return apps;
    return apps.filter((a) => (a.platform || "android").toLowerCase() === platformFilter);
  }, [apps, platformFilter]);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return filteredByPlatform;
    return filteredByPlatform.filter((a) => {
      const hay = `${a.appName} ${a.tagline} ${a.description} ${a.category} ${a.platform} ${a.developerName}`.toLowerCase();
      return hay.includes(q);
    });
  }, [filteredByPlatform, query]);

  const featuredApps = useMemo(() => {
    const released = apps.filter((a) => getStatusSlug(a) !== "coming-soon");
    return (released.length > 0 ? released : apps).slice(0, 4);
  }, [apps]);

  const rankedApps = useMemo(() => {
    return [...filteredByPlatform].sort((a, b) => (b.downloadCount || 0) - (a.downloadCount || 0));
  }, [filteredByPlatform]);

  const scrollToSlide = useCallback((idx: number) => {
    const track = carouselRef.current;
    if (!track) return;
    const slides = track.querySelectorAll<HTMLElement>("[data-slide]");
    const target = slides[idx];
    if (!target) return;
    const delta = target.offsetLeft - track.scrollLeft;
    track.scrollBy({ left: delta, behavior: "smooth" });
    setActiveSlide(idx);
    setSlideAnnouncement(`Slide ${idx + 1} dari ${slides.length}`);
  }, []);

  const handleCarouselScroll = useCallback(() => {
    const track = carouselRef.current;
    if (!track) return;
    const slides = Array.from(track.querySelectorAll<HTMLElement>("[data-slide]"));
    if (!slides.length) return;
    let nearest = 0;
    let minDist = Infinity;
    slides.forEach((s, i) => {
      const dist = Math.abs(s.offsetLeft - track.scrollLeft);
      if (dist < minDist) {
        minDist = dist;
        nearest = i;
      }
    });
    setActiveSlide(nearest);
    if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
    settleTimerRef.current = window.setTimeout(() => {
      setSlideAnnouncement(`Slide ${nearest + 1} dari ${slides.length}`);
    }, 140);
  }, []);

  const currentHeading =
    activeTab === "today" ? "Hari Ini" : activeTab === "apps" ? "Aplikasi" : "Cari";

  return (
    <div className="min-h-screen bg-white text-black flex flex-col pb-24 md:pb-0">
      {/* Authentic iOS App Store Frosted Sticky Header */}
      <div className="ios-sticky-shell">
        <header className={`ios-sticky-bar ${isStuck ? "is-stuck" : ""}`}>
          <div className="mx-auto flex h-14 max-w-[1120px] items-center justify-between gap-4 px-5 sm:px-8">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("today");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="flex items-center gap-2.5 cursor-pointer ios-focus rounded-xl pr-1"
              >
                <div className="h-8 w-8 overflow-hidden rounded-[8px] border border-black/[0.08] bg-black flex items-center justify-center shadow-xs">
                  <BrandMark size={32} />
                </div>
                <span className="truncate text-[15px] font-bold tracking-[-0.02em] text-black">
                  {isStuck ? currentHeading : "FX App Store"}
                </span>
              </button>
            </div>

            {/* Desktop iOS Segmented Tab Navigation */}
            <nav
              aria-label="Navigasi App Store"
              className="hidden md:flex items-center gap-1 rounded-full bg-[#F2F2F7] p-1"
            >
              {(
                [
                  { id: "today", label: "Hari Ini" },
                  { id: "apps", label: "Aplikasi" },
                  { id: "search", label: "Cari" },
                ] as const
              ).map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={active ? "page" : undefined}
                    onClick={() => {
                      setActiveTab(item.id);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className={`ios-press ios-focus rounded-full px-4 py-1.5 text-[13px] font-semibold cursor-pointer ${
                      active
                        ? "bg-white text-[#007AFF] shadow-[0_1px_3px_rgba(0,0,0,0.08)]"
                        : "text-[#6E6E73] hover:text-black"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            {/* Right: Profile / Developer Console circle button (like iOS App Store avatar) */}
            <div className="flex items-center gap-2">
              <Link
                href="/admin"
                title="Developer Console"
                className="ios-press ios-focus inline-flex items-center gap-2 rounded-full bg-[#F2F2F7] px-3 py-1.5 text-[13px] font-semibold text-[#007AFF] hover:bg-[#E5E5EA]"
              >
                <UserRound className="h-4 w-4" />
                <span className="hidden sm:inline">Console</span>
              </Link>
            </div>
          </div>
        </header>
      </div>

      <main className="mx-auto w-full max-w-[1120px] flex-1 px-5 pt-6 pb-16 sm:px-8 space-y-10">
        {/* Large iOS Title Header */}
        <section className="flex flex-col gap-3 border-b border-[#E5E5EA]/80 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            {activeTab === "today" ? (
              <p className="text-[12px] font-semibold tracking-[0.04em] text-[#8E8E93]">
                {dateLabel}
              </p>
            ) : (
              <p className="inline-flex items-center gap-1.5 text-[12px] font-semibold tracking-[0.02em] text-[#007AFF]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Resmi &amp; Terverifikasi oleh FX Developer
              </p>
            )}
            <h1 className="mt-0.5 text-[34px] sm:text-[42px] font-bold leading-[1.08] tracking-[-0.035em] text-black">
              {currentHeading}
            </h1>
          </div>

          {/* Inline search field on Search tab */}
          {activeTab === "search" ? (
            <div className="relative w-full sm:w-[320px]">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8E93]" />
              <input
                ref={searchInputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Aplikasi, platform, atau kategori"
                aria-label="Cari aplikasi"
                className="h-10 w-full rounded-[12px] bg-[#F2F2F7] pl-10 pr-9 text-[15px] text-black placeholder:text-[#8E8E93] ios-focus border border-transparent focus:border-[#007AFF]/40 focus:bg-white transition"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Hapus pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full bg-[#C7C7CC] p-0.5 text-white hover:bg-[#AEAEB2] cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              ) : null}
            </div>
          ) : (
            /* Platform Pill Filter (hidden when <= 1 platform) */
            platforms.length > 2 ? (
              <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                {platforms.map((p) => {
                  const active = platformFilter === p;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPlatformFilter(p)}
                      className={`ios-press ios-focus shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold cursor-pointer ${
                        active
                          ? "bg-[#007AFF] text-white"
                          : "bg-[#F2F2F7] text-[#3C3C43] hover:bg-[#E5E5EA]"
                      }`}
                    >
                      {p !== "all" ? <PlatformIcon platform={p} className="h-3.5 w-3.5" /> : null}
                      {p === "all" ? "Semua" : getPlatformLabel(p)}
                    </button>
                  );
                })}
              </div>
            ) : null
          )}
        </section>

        {/* Loading / Error / Empty States */}
        {loading ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center gap-3">
            <Loader2 className="h-7 w-7 animate-spin text-[#8E8E93]" />
            <p className="text-[14px] text-[#8E8E93]">Memuat FX App Store...</p>
          </div>
        ) : error ? (
          <div className="rounded-[24px] bg-[#F2F2F7] p-10 text-center">
            <p className="text-[15px] font-semibold text-black">Tidak Dapat Memuat Aplikasi</p>
            <p className="mt-1 text-[13px] text-[#6E6E73]">{error}</p>
          </div>
        ) : apps.length === 0 ? (
          <div className="rounded-[24px] bg-[#F2F2F7] p-12 text-center">
            <p className="text-[15px] font-semibold text-black">Belum ada aplikasi yang dipublikasikan.</p>
          </div>
        ) : (
          <>
            {/* ── TAB: HARI INI (Authentic iOS Today Editorial Cards) ── */}
            {activeTab === "today" ? (
              <div className="space-y-12">
                {/* Editorial Hero Cards Grid / Carousel */}
                <section aria-label="Sorotan Hari Ini">
                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.35fr_1fr]">
                    {featuredApps.slice(0, 2).map((app, idx) => {
                      const theme = getHeroTheme(app, idx);
                      const action = getIosActionLabel(app);
                      const downloadPath = getAppDownloadPath(app);
                      const previewImg = app.screenshots?.[0] || null;

                      return (
                        <article
                          key={app.appSlug}
                          className="group relative flex min-h-[420px] sm:min-h-[460px] flex-col justify-between overflow-hidden rounded-[26px] shadow-[0_18px_45px_rgba(0,0,0,0.14)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_24px_55px_rgba(0,0,0,0.18)]"
                          style={{ background: theme.bg }}
                        >
                          {/* Optional real artwork blended underneath */}
                          {previewImg ? (
                            <img
                              src={previewImg}
                              alt=""
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35 transition duration-500 group-hover:scale-[1.03]"
                            />
                          ) : (
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 rounded-full bg-white/10 blur-3xl"
                            />
                          )}

                          {/* Gradient scrim for crystal-clear typography */}
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/70"
                          />

                          {/* Top editorial headline */}
                          <Link
                            href={downloadPath}
                            className="relative z-10 flex-1 p-7 sm:p-8 flex flex-col justify-between ios-focus rounded-t-[26px]"
                          >
                            <div className="space-y-2 max-w-[380px]">
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.08em] text-white/80 uppercase">
                                <Sparkles className="h-3.5 w-3.5" />
                                {theme.kicker}
                              </span>
                              <h2 className="text-[28px] sm:text-[34px] font-bold leading-[1.08] tracking-[-0.03em] text-white">
                                {app.appName}
                              </h2>
                              <p className="text-[15px] leading-[1.4] text-white/85">
                                {app.tagline || theme.subtitle}
                              </p>
                            </div>

                            <div className="mt-6 flex items-center gap-3 text-[12px] font-semibold text-white/80">
                              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 backdrop-blur-md">
                                <PlatformIcon platform={app.platform} className="h-3.5 w-3.5" />
                                {getPlatformLabel(app.platform)}
                              </span>
                              <span className="rounded-full bg-white/15 px-2.5 py-1 backdrop-blur-md font-mono">
                                v{app.latestVersion}
                              </span>
                              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 backdrop-blur-md">
                                <Star className="h-3 w-3 fill-amber-300 text-amber-300" />
                                {app.ratingText || "4.9"}
                              </span>
                            </div>
                          </Link>

                          {/* Bottom iOS Frosted App Strip inside Today Card */}
                          <div className="relative z-10 flex items-center justify-between gap-3 border-t border-white/15 bg-black/35 px-6 py-4 backdrop-blur-xl">
                            <Link
                              href={downloadPath}
                              className="flex min-w-0 items-center gap-3.5 ios-focus rounded-xl"
                            >
                              <AppSquircleIcon app={app} size={48} className="border-white/20" />
                              <div className="min-w-0">
                                <p className="truncate text-[15px] font-bold text-white leading-tight">
                                  {app.appName}
                                </p>
                                <p className="truncate text-[12px] text-white/75 mt-0.5">
                                  {app.category} · {app.fileSize || "Resmi"}
                                </p>
                              </div>
                            </Link>

                            <div className="shrink-0 flex flex-col items-center">
                              {action.kind === "disabled" ? (
                                <span className="rounded-full bg-white/20 px-4 py-1.5 text-[12px] font-bold text-white/70">
                                  {action.label}
                                </span>
                              ) : (
                                <Link
                                  href={downloadPath}
                                  className="ios-press ios-focus rounded-full bg-white/95 px-5 py-1.5 text-[12px] font-extrabold tracking-[0.02em] text-[#007AFF] hover:bg-white"
                                >
                                  {action.label}
                                </Link>
                              )}
                              <span className="mt-1 text-[10px] font-medium text-white/65">
                                Gratis
                              </span>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>

                {/* Horizontal Scroll-Snap Collection Carousel (Modern Web Guidance carousel) */}
                {apps.length > 0 ? (
                  <section
                    aria-roledescription="carousel"
                    aria-label="Koleksi Pilihan FX Developer"
                    className="space-y-4"
                  >
                    <div className="flex items-end justify-between border-t border-[#E5E5EA] pt-6">
                      <div>
                        <h2 className="text-[22px] font-bold tracking-[-0.025em] text-black">
                          Koleksi Pilihan
                        </h2>
                        <p className="text-[13px] text-[#8E8E93]">
                          Ekosistem aplikasi resmi Android, Windows &amp; lainnya
                        </p>
                      </div>
                      {apps.length > 1 ? (
                        <div className="hidden sm:flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              scrollToSlide((activeSlide - 1 + apps.length) % apps.length)
                            }
                            aria-label="Geser ke aplikasi sebelumnya"
                            className="ios-press ios-focus flex h-8 w-8 items-center justify-center rounded-full bg-[#F2F2F7] text-[#3C3C43] hover:bg-[#E5E5EA] cursor-pointer"
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => scrollToSlide((activeSlide + 1) % apps.length)}
                            aria-label="Geser ke aplikasi berikutnya"
                            className="ios-press ios-focus flex h-8 w-8 items-center justify-center rounded-full bg-[#F2F2F7] text-[#3C3C43] hover:bg-[#E5E5EA] cursor-pointer"
                          >
                            <ChevronRight className="h-4 w-4" />
                          </button>
                        </div>
                      ) : null}
                    </div>

                    <div
                      ref={carouselRef}
                      onScroll={handleCarouselScroll}
                      role="group"
                      aria-label="Daftar aplikasi unggulan"
                      className="ios-carousel-track gap-4 pb-2"
                    >
                      {apps.map((app, idx) => {
                        const action = getIosActionLabel(app);
                        const downloadPath = getAppDownloadPath(app);
                        return (
                          <div
                            key={app.appSlug}
                            data-slide
                            role="group"
                            aria-roledescription="slide"
                            aria-label={`${idx + 1} dari ${apps.length}`}
                            className="w-[88%] sm:w-[46%] lg:w-[32%] shrink-0 snap-start rounded-[22px] bg-[#F2F2F7]/75 p-5 border border-black/[0.04] hover:bg-[#F2F2F7] transition"
                          >
                            <Link
                              href={downloadPath}
                              className="flex flex-col justify-between h-full gap-4 ios-focus rounded-xl"
                            >
                              <div className="flex items-start justify-between gap-3">
                                <AppSquircleIcon app={app} size={64} />
                                <span
                                  className={`rounded-full px-3.5 py-1 text-[12px] font-bold ${
                                    action.kind === "disabled"
                                      ? "bg-[#E5E5EA] text-[#8E8E93]"
                                      : action.kind === "maintenance"
                                        ? "bg-amber-100 text-amber-800"
                                        : "bg-[#E5E5EA]/90 text-[#007AFF]"
                                  }`}
                                >
                                  {action.label}
                                </span>
                              </div>
                              <div>
                                <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#8E8E93]">
                                  {getPlatformLabel(app.platform)} · {app.category}
                                </p>
                                <h3 className="mt-0.5 text-[18px] font-bold tracking-[-0.02em] text-black">
                                  {app.appName}
                                </h3>
                                <p className="mt-1 line-clamp-2 text-[13px] leading-[1.45] text-[#6E6E73]">
                                  {app.tagline || app.description || "Aplikasi resmi FX Developer."}
                                </p>
                              </div>
                              <div className="flex items-center justify-between border-t border-black/[0.06] pt-3 text-[12px] text-[#6E6E73]">
                                <span className="inline-flex items-center gap-1 font-semibold text-black">
                                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                                  {app.ratingText || "4.9"}
                                </span>
                                <span className="font-mono font-semibold text-black">
                                  v{app.latestVersion}
                                </span>
                                <span>{app.fileSize || "Resmi"}</span>
                              </div>
                            </Link>
                          </div>
                        );
                      })}
                    </div>

                    {apps.length > 1 ? (
                      <nav
                        aria-label="Pilih slide"
                        className="flex items-center justify-center gap-2 pt-1 sm:hidden"
                      >
                        {apps.map((app, idx) => (
                          <button
                            key={app.appSlug}
                            type="button"
                            aria-current={activeSlide === idx ? "true" : undefined}
                            aria-label={`Lihat ${app.appName}`}
                            onClick={() => scrollToSlide(idx)}
                            className={`h-2 rounded-full transition-all ios-focus cursor-pointer ${
                              activeSlide === idx ? "w-5 bg-[#007AFF]" : "w-2 bg-[#C7C7CC]"
                            }`}
                          />
                        ))}
                      </nav>
                    ) : null}

                    <p className="ios-sr-only" role="status" aria-live="polite">
                      {slideAnnouncement}
                    </p>
                  </section>
                ) : null}

                {/* Authentic iOS Top Apps List with Indented Hairline Dividers */}
                <section className="space-y-4">
                  <div className="flex items-end justify-between border-t border-[#E5E5EA] pt-6">
                    <div>
                      <h2 className="text-[22px] font-bold tracking-[-0.025em] text-black">
                        Aplikasi Populer
                      </h2>
                      <p className="text-[13px] text-[#8E8E93]">
                        Diurutkan berdasarkan jumlah unduhan resmi
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab("apps")}
                      className="text-[15px] font-medium text-[#007AFF] hover:underline cursor-pointer ios-focus rounded"
                    >
                      Lihat Semua
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-x-10 md:grid-cols-2">
                    {rankedApps.map((app, idx) => {
                      const statusSlug = getStatusSlug(app);
                      const action = getIosActionLabel(app);
                      const downloadPath = getAppDownloadPath(app);
                      return (
                        <div
                          key={app.appSlug}
                          className="group relative flex items-center gap-3.5 py-3.5"
                        >
                          <Link
                            href={downloadPath}
                            className="flex flex-1 min-w-0 items-center gap-3.5 ios-focus rounded-xl"
                          >
                            <AppSquircleIcon app={app} size={62} />
                            <span className="w-5 shrink-0 text-[15px] font-semibold tabular-nums text-[#6E6E73]">
                              {idx + 1}
                            </span>
                            <div className="min-w-0 flex-1">
                              <h3 className="truncate text-[16px] font-semibold tracking-[-0.015em] text-black leading-snug">
                                {app.appName}
                              </h3>
                              <p className="truncate text-[13px] text-[#8E8E93] mt-0.5">
                                {getPlatformLabel(app.platform)} · {app.category}
                              </p>
                              <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#8E8E93]">
                                <span className="inline-flex items-center gap-0.5 font-medium text-[#6E6E73]">
                                  <Star className="h-3 w-3 fill-[#8E8E93] text-[#8E8E93]" />
                                  {app.ratingText || "4.9"}
                                </span>
                                <span>·</span>
                                <span className="font-mono">v{app.latestVersion}</span>
                                {statusSlug === "beta" ? (
                                  <span className="rounded bg-[#007AFF]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#007AFF]">
                                    BETA
                                  </span>
                                ) : statusSlug === "maintenance" ? (
                                  <span className="inline-flex items-center gap-0.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                    <Wrench className="h-2.5 w-2.5" />
                                    Maintenance
                                  </span>
                                ) : statusSlug === "coming-soon" ? (
                                  <span className="inline-flex items-center gap-0.5 rounded bg-[#F2F2F7] px-1.5 py-0.5 text-[10px] font-bold text-[#6E6E73]">
                                    <Clock className="h-2.5 w-2.5" />
                                    Segera
                                  </span>
                                ) : null}
                              </div>
                            </div>
                          </Link>

                          <div className="shrink-0 flex flex-col items-center pl-2">
                            {action.kind === "disabled" ? (
                              <span className="rounded-full bg-[#F2F2F7] px-4 py-1.5 text-[12px] font-bold text-[#8E8E93]">
                                {action.label}
                              </span>
                            ) : (
                              <Link
                                href={downloadPath}
                                className="ios-press ios-focus rounded-full bg-[#F2F2F7] px-4.5 py-1.5 text-[13px] font-bold text-[#007AFF] hover:bg-[#007AFF] hover:text-white"
                              >
                                {action.label}
                              </Link>
                            )}
                            <span className="mt-1 text-[10px] text-[#8E8E93]">
                              {app.fileSize || "Gratis"}
                            </span>
                          </div>

                          {/* Indented iOS hairline divider starting past icon */}
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute bottom-0 left-[76px] right-0 h-px bg-[#E5E5EA]"
                          />
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>
            ) : null}

            {/* ── TAB: APLIKASI / CARI (Clean iOS Ranked List) ── */}
            {activeTab === "apps" || activeTab === "search" ? (
              <section className="space-y-4">
                {activeTab === "search" ? (
                  <p className="text-[13px] font-medium text-[#8E8E93]">
                    {searchResults.length} hasil ditemukan
                    {query.trim() ? ` untuk “${query.trim()}”` : ""}
                  </p>
                ) : null}

                {searchResults.length === 0 ? (
                  <div className="rounded-[24px] bg-[#F2F2F7] py-16 text-center">
                    <Search className="mx-auto h-7 w-7 text-[#AEAEB2]" />
                    <p className="mt-3 text-[16px] font-semibold text-black">
                      Tidak Ada Hasil
                    </p>
                    <p className="mt-1 text-[13px] text-[#8E8E93]">
                      Coba kata kunci atau filter platform lain.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-x-10 md:grid-cols-2">
                    {searchResults.map((app) => {
                      const statusSlug = getStatusSlug(app);
                      const action = getIosActionLabel(app);
                      const downloadPath = getAppDownloadPath(app);
                      return (
                        <div
                          key={app.appSlug}
                          className="relative flex items-center gap-4 py-4"
                        >
                          <Link
                            href={downloadPath}
                            className="flex flex-1 min-w-0 items-center gap-4 ios-focus rounded-xl"
                          >
                            <AppSquircleIcon app={app} size={68} />
                            <div className="min-w-0 flex-1">
                              <h2 className="truncate text-[17px] font-semibold tracking-[-0.015em] text-black">
                                {app.appName}
                              </h2>
                              <p className="line-clamp-1 text-[13px] text-[#6E6E73] mt-0.5">
                                {app.tagline || app.category}
                              </p>
                              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12px] text-[#8E8E93]">
                                <span className="inline-flex items-center gap-1">
                                  <PlatformIcon platform={app.platform} className="h-3.5 w-3.5" />
                                  {getPlatformLabel(app.platform)}
                                </span>
                                <span>·</span>
                                <span className="font-mono text-[#3C3C43]">v{app.latestVersion}</span>
                                <span>·</span>
                                <span className="inline-flex items-center gap-0.5">
                                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                  {app.ratingText || "4.9"}
                                </span>
                                {statusSlug === "maintenance" ? (
                                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                    Maintenance
                                  </span>
                                ) : statusSlug === "beta" ? (
                                  <span className="rounded bg-[#007AFF]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#007AFF]">
                                    Beta
                                  </span>
                                ) : null}
                              </div>
                            </div>
                          </Link>

                          <div className="shrink-0 flex flex-col items-center">
                            {action.kind === "disabled" ? (
                              <span className="rounded-full bg-[#F2F2F7] px-4 py-1.5 text-[12px] font-bold text-[#8E8E93]">
                                {action.label}
                              </span>
                            ) : (
                              <Link
                                href={downloadPath}
                                className="ios-press ios-focus rounded-full bg-[#F2F2F7] px-4.5 py-1.5 text-[13px] font-bold text-[#007AFF] hover:bg-[#007AFF] hover:text-white"
                              >
                                {action.label}
                              </Link>
                            )}
                            <span className="mt-1 text-[10px] text-[#8E8E93]">
                              {app.downloadCount.toLocaleString("id-ID")} unduhan
                            </span>
                          </div>

                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute bottom-0 left-[84px] right-0 h-px bg-[#E5E5EA]"
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            ) : null}
          </>
        )}
      </main>

      {/* Authentic iOS Mobile Floating Translucent Tab Bar */}
      <nav
        aria-label="Tab App Store"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-black/[0.08] bg-white/82 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-xl saturate-150 md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4">
          {(
            [
              { id: "today", label: "Hari Ini", icon: Compass },
              { id: "apps", label: "Aplikasi", icon: Layers },
              { id: "search", label: "Cari", icon: Search },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => {
                  setActiveTab(tab.id);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className={`flex flex-col items-center gap-0.5 py-1 cursor-pointer ios-focus rounded-xl ${
                  active ? "text-[#007AFF]" : "text-[#8E8E93]"
                }`}
              >
                <Icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.25 : 1.75} />
                <span className="text-[10px] font-semibold">{tab.label}</span>
              </button>
            );
          })}
          <Link
            href="/admin"
            className="flex flex-col items-center gap-0.5 py-1 text-[#8E8E93] ios-focus rounded-xl"
          >
            <UserRound className="h-[22px] w-[22px]" strokeWidth={1.75} />
            <span className="text-[10px] font-semibold">Console</span>
          </Link>
        </div>
      </nav>

      {/* Clean Apple-style Footer */}
      <footer className="border-t border-[#E5E5EA] bg-[#F5F5F7]">
        <div className="mx-auto flex max-w-[1120px] flex-col items-center justify-between gap-2 px-5 py-6 text-[12px] text-[#8E8E93] sm:flex-row sm:px-8">
          <span>Hak Cipta &copy; {year} FX Developer. Seluruh hak cipta dilindungi.</span>
          <span>Distribusi resmi aplikasi FX Movie &amp; Ekosistem FX.</span>
        </div>
      </footer>
    </div>
  );
}
