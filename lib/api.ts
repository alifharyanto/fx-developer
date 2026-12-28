export type UpdateMode = "none" | "optional" | "pause";
export type AppPlatform = "android" | "windows" | "ios" | "macos" | "linux" | "web";
export type ReleaseStatus = "released" | "maintenance" | "coming_soon" | "beta";

export interface AppReleaseConfig {
  appSlug: string;
  appName: string;
  tagline: string;
  description: string;
  developerName: string;
  category: string;
  platform: AppPlatform;
  releaseStatus: ReleaseStatus;
  contactEmail: string;
  websiteUrl: string;
  licenseText: string;
  iconUrl: string | null;
  screenshots: string[];
  latestVersion: string;
  minVersion: string;
  buildNumber: string;
  fileSize: string;
  downloadUrl: string;
  releaseNotes: string;
  updateMode: UpdateMode;
  updateTitle: string;
  updateMessage: string;
  downloadCount: number;
  ratingText: string;
  ageRating: string;
  updatedAt: string;
  createdAt: string;
}

export interface AppReleaseHistoryItem {
  id: string;
  appSlug: string;
  version: string;
  buildNumber: string;
  fileSize: string;
  downloadUrl: string;
  releaseNotes: string;
  createdAt: string;
}

export interface AdminUserItem {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  emailVerified: boolean;
  isBanned: boolean;
  bannedReason: string | null;
  bannedAt: string | null;
  createdAt: string;
  activeSessions: number;
}

export interface AdminStats {
  totalUsers: number;
  bannedUsers: number;
}

export interface AdminOverviewStats {
  totalApps: number;
  pausedApps: number;
  optionalApps: number;
  activeApps: number;
  totalDownloads: number;
  totalUsers: number;
  bannedUsers: number;
  verifiedUsers: number;
  activeSessions: number;
}

export interface AdminRecentRelease extends AppReleaseHistoryItem {
  appName: string;
}

export interface AdminOverviewData {
  apps: AppReleaseConfig[];
  stats: AdminOverviewStats;
  recentReleases: AdminRecentRelease[];
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return "-";
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function formatDurationCompact(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) return `${h}j ${m}m`;
  if (m > 0) return `${m}m ${rem}d`;
  return `${rem}d`;
}

export function getPlatformLabel(platform?: string): string {
  const p = (platform ?? "").toLowerCase();
  if (p === "windows") return "Windows";
  if (p === "android") return "Android";
  if (p === "ios") return "iOS";
  if (p === "macos") return "macOS";
  if (p === "linux") return "Linux";
  if (p === "web") return "Web";
  return "Multi-Platform";
}

export function getStatusSlug(app: Pick<AppReleaseConfig, "releaseStatus" | "updateMode">): string {
  if (app.updateMode === "pause" || app.releaseStatus === "maintenance") return "maintenance";
  if (app.releaseStatus === "coming_soon") return "coming-soon";
  if (app.releaseStatus === "beta") return "beta";
  return "released";
}

export function getAppDownloadPath(
  app: Pick<AppReleaseConfig, "appSlug" | "platform" | "releaseStatus" | "updateMode">,
): string {
  const osSlug = (app.platform || (app.appSlug.includes("desktop") ? "windows" : "android")).toLowerCase();
  const statusSlug = getStatusSlug(app);
  return `/downloads/app/${osSlug}/${app.appSlug}/${statusSlug}/latest`;
}

export function detectPlatformBadge(appSlug: string, explicitPlatform?: string): {
  label: string;
  tone: "android" | "windows" | "generic";
} {
  const p = (explicitPlatform ?? "").toLowerCase();
  if (p === "windows" || (!p && (appSlug.includes("desktop") || appSlug.includes("win") || appSlug.includes("exe")))) {
    return { label: "Windows", tone: "windows" };
  }
  if (p === "android" || (!p && (appSlug.includes("apk") || appSlug.includes("android") || appSlug.includes("mobile")))) {
    return { label: "Android", tone: "android" };
  }
  return { label: getPlatformLabel(p), tone: "generic" };
}

const ADMIN_TOKEN_KEY = "fx_admin_token";
const ADMIN_EMAIL_KEY = "fx_admin_email";

export const APP_SLUG = "fx-movie-apk";

export function getApiBaseUrl(): string {
  const fromEnv = (process.env.NEXT_PUBLIC_API_URL ?? "").trim().replace(/\/+$/, "");
  if (fromEnv) {
    return fromEnv.replace(/\/api\/v1$/i, "");
  }
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1") {
      return "http://localhost:3000";
    }
  }
  return "https://fxdev-fxintelligence.vercel.app";
}

export function getAdminToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(ADMIN_TOKEN_KEY);
}

export function getAdminEmail(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(ADMIN_EMAIL_KEY);
}

export function saveAdminSession(token: string, email: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(ADMIN_TOKEN_KEY, token);
  window.localStorage.setItem(ADMIN_EMAIL_KEY, email);
}

export function clearAdminSession(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(ADMIN_TOKEN_KEY);
  window.localStorage.removeItem(ADMIN_EMAIL_KEY);
}

export class AdminApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

interface Envelope<T> {
  success: boolean;
  data?: T;
  error?: { code?: string; message?: string };
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit & { adminAuth?: boolean } = {},
): Promise<T> {
  const { adminAuth = false, headers, ...rest } = init;
  const mergedHeaders: Record<string, string> = {};

  if (headers instanceof Headers) {
    headers.forEach((v, k) => {
      mergedHeaders[k] = v;
    });
  } else if (headers && !Array.isArray(headers)) {
    Object.assign(mergedHeaders, headers);
  }

  if (rest.body && !(rest.body instanceof FormData) && !mergedHeaders["Content-Type"]) {
    mergedHeaders["Content-Type"] = "application/json";
  }

  if (adminAuth) {
    const token = getAdminToken();
    if (token) {
      mergedHeaders.Authorization = `Bearer ${token}`;
    }
  }

  const res = await fetch(`${getApiBaseUrl()}/api/v1${path}`, {
    ...rest,
    headers: mergedHeaders,
    cache: "no-store",
  });

  let json: Envelope<T> | null = null;
  try {
    json = (await res.json()) as Envelope<T>;
  } catch {
    throw new AdminApiError(res.status, "INVALID_RESPONSE", "Respons server tidak valid.");
  }

  if (!res.ok || !json.success) {
    throw new AdminApiError(
      res.status,
      json.error?.code ?? "REQUEST_FAILED",
      json.error?.message ?? "Permintaan gagal diproses.",
    );
  }

  return json.data as T;
}

export async function uploadToBlob(file: File, folder = "fx-movie-apk"): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  form.append("folder", folder);

  const data = await apiRequest<{ url: string }>("/admin/upload", {
    method: "POST",
    body: form,
    adminAuth: true,
  });

  return data.url;
}
