"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ExternalLink,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  Monitor,
  Smartphone,
  Store,
  Users,
  X,
} from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { Button } from "@/components/ui/button";
import {
  AdminApiError,
  apiRequest,
  clearAdminSession,
  detectPlatformBadge,
  getAdminEmail,
  getAdminToken,
  type AppReleaseConfig,
} from "@/lib/api";

interface AdminShellProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function AdminShell({
  title,
  description,
  actions,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [adminEmail, setAdminEmail] = useState("");
  const [apps, setApps] = useState<AppReleaseConfig[]>([]);
  const [mobileOpen, setMobileOpen] = useState(false);

  const loadSidebarApps = useCallback(async () => {
    try {
      const data = await apiRequest<{ apps: AppReleaseConfig[] }>("/admin/apps", {
        adminAuth: true,
      });
      setApps(data.apps ?? []);
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 401) {
        clearAdminSession();
        router.replace("/admin/login");
      }
    }
  }, [router]);

  useEffect(() => {
    const token = getAdminToken();
    if (!token) {
      router.replace("/admin/login");
      return;
    }
    setAdminEmail(getAdminEmail() ?? "admin@fxdeveloper.com");
    void loadSidebarApps();
  }, [router, loadSidebarApps, pathname]);

  const handleLogout = () => {
    clearAdminSession();
    router.replace("/admin/login");
  };

  const navItems = [
    {
      href: "/admin",
      label: "Ringkasan",
      icon: LayoutDashboard,
      active: pathname === "/admin",
    },
    {
      href: "/admin/apps",
      label: "Semua Aplikasi",
      icon: Layers,
      active:
        pathname === "/admin/apps" ||
        pathname.startsWith("/admin/detail/apps/") ||
        pathname.startsWith("/add/app"),
    },
    {
      href: "/admin/users",
      label: "Pengguna",
      icon: Users,
      active:
        pathname.startsWith("/admin/users") ||
        pathname.startsWith("/detail/akun/user/") ||
        pathname.startsWith("/detail/access/"),
    },
  ];

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white">
      <div className="space-y-6 p-4">
        {/* Brand */}
        <Link
          href="/admin"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-3 px-2 py-1"
        >
          <BrandMark size={34} />
          <div className="min-w-0">
            <div className="truncate text-sm font-bold tracking-tight text-zinc-950">
              FX Developer
            </div>
            <div className="truncate text-[11px] font-medium text-zinc-500">
              Admin Console
            </div>
          </div>
        </Link>

        {/* Primary Nav */}
        <div className="space-y-1">
          <div className="px-2 pb-1 text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">
            Menu Utama
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition ${
                  item.active
                    ? "bg-zinc-950 text-white shadow-xs"
                    : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>

        {/* Registered Apps Quick Switcher */}
        <div className="space-y-1">
          <div className="px-2 pb-1 text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">
            Aplikasi Terdaftar
          </div>
          {apps.length === 0 ? (
            <p className="px-2 py-1 text-xs text-zinc-400">Memuat aplikasi...</p>
          ) : (
            apps.map((appItem) => {
              const href = `/admin/detail/apps/${appItem.appSlug}`;
              const active = pathname === href;
              const plat = detectPlatformBadge(appItem.appSlug, appItem.platform);
              const PlatIcon = plat.tone === "windows" ? Monitor : Smartphone;
              const dotColor =
                appItem.updateMode === "pause"
                  ? "bg-red-500"
                  : appItem.updateMode === "optional"
                    ? "bg-amber-500"
                    : "bg-emerald-500";

              return (
                <Link
                  key={appItem.appSlug}
                  href={href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-medium transition ${
                    active
                      ? "bg-zinc-100 text-zinc-950 ring-1 ring-zinc-200"
                      : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <PlatIcon className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                    <span className="truncate">{appItem.appName}</span>
                  </span>
                  <span
                    title={
                      appItem.updateMode === "pause"
                        ? "Update Pause"
                        : appItem.updateMode === "optional"
                          ? "Update Opsional"
                          : "Aktif"
                    }
                    className={`h-2 w-2 shrink-0 rounded-full ${dotColor}`}
                  />
                </Link>
              );
            })
          )}
        </div>

        {/* Storefront link */}
        <div className="space-y-1 border-t border-zinc-100 pt-4">
          <Link
            href="/"
            target="_blank"
            className="flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-950"
          >
            <span className="flex items-center gap-2">
              <Store className="h-4 w-4 text-zinc-500" />
              App Store Publik
            </span>
            <ExternalLink className="h-3.5 w-3.5 text-zinc-400" />
          </Link>
        </div>
      </div>

      {/* Footer Admin Session */}
      <div className="border-t border-zinc-200 p-4">
        <div className="mb-3 truncate px-1 text-xs font-medium text-zinc-600">
          {adminEmail || "Admin"}
        </div>
        <Button
          variant="outline"
          size="sm"
          className="w-full justify-start gap-2 text-zinc-700"
          onClick={handleLogout}
        >
          <LogOut className="h-3.5 w-3.5" />
          Keluar
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-950 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-zinc-200 bg-white lg:sticky lg:top-0 lg:block lg:h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] border-r border-zinc-200 bg-white shadow-xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100"
              aria-label="Tutup menu"
            >
              <X className="h-4 w-4" />
            </button>
            {SidebarContent}
          </aside>
        </div>
      ) : null}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/90 backdrop-blur-sm">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-lg border border-zinc-200 p-2 text-zinc-600 hover:bg-zinc-100 lg:hidden"
                aria-label="Buka menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-lg font-bold tracking-tight text-zinc-950 sm:text-xl">
                  {title}
                </h1>
                {description ? (
                  <p className="truncate text-xs text-zinc-500 sm:text-sm">
                    {description}
                  </p>
                ) : null}
              </div>
            </div>
            {actions ? (
              <div className="flex shrink-0 items-center gap-2">{actions}</div>
            ) : null}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
