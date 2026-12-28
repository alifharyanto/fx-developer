"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Ban,
  Bookmark,
  CheckCircle2,
  Clock,
  Heart,
  KeyRound,
  Loader2,
  LogOut,
  MapPin,
  Monitor,
  Save,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  ThumbsDown,
  ThumbsUp,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminShell";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  AdminApiError,
  apiRequest,
  clearAdminSession,
  formatDurationCompact,
  formatShortDate,
} from "@/lib/api";

interface UserDetailResponse {
  user: {
    id: string;
    email: string;
    fullName: string;
    avatarUrl: string | null;
    hasPassword: boolean;
    hasGoogleLinked: boolean;
    emailVerified: boolean;
    timezone: string;
    isBanned: boolean;
    bannedReason: string | null;
    accessStatus?: string | null;
    accessDurationText?: string | null;
    accessExpiresAt?: string | null;
    bannedAt: string | null;
    createdAt: string;
    updatedAt: string;
  };
  sessions: Array<{
    id: string;
    user_agent: string | null;
    ip: string | null;
    created_at: string;
    expires_at: string;
    device?: {
      deviceLabel: string;
      os: string;
      client: string;
      deviceType: "mobile" | "desktop" | "unknown";
    };
    location?: {
      ip: string;
      country: string | null;
      region: string | null;
      city: string | null;
      isp: string | null;
      label: string;
    };
  }>;
  watchHistory: Array<{
    mediaId: string;
    type: string;
    title: string;
    posterPath: string | null;
    season: string | null;
    episode: string | null;
    watchedSec: number;
    durationSec: number;
    percent: number;
    lastUpdated: number;
  }>;
  watchlist: Array<{
    mediaType: string;
    mediaId: number;
    title: string;
    posterPath: string | null;
    year: string;
    createdAt: string;
  }>;
  ratings: Array<{
    mediaType: string;
    mediaId: number;
    title: string;
    rating: "dislike" | "like" | "love";
    updatedAt: string;
  }>;
  personalization: {
    status: string;
    enabled: boolean;
    selectedGenres: Array<{ id?: string; label?: string }>;
    summary: string | null;
    updatedAt: string;
  } | null;
}

function AdminUserDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const userId = String(params?.id ?? "").trim();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<UserDetailResponse | null>(null);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [emailVerified, setEmailVerified] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);

  const [banOpen, setBanOpen] = useState(false);
  const [banReason, setBanReason] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [busyAction, setBusyAction] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const res = await apiRequest<UserDetailResponse>(`/admin/users/${userId}`, {
        adminAuth: true,
      });
      setData(res);
      setFullName(res.user.fullName);
      setEmail(res.user.email);
      setEmailVerified(res.user.emailVerified);
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 401) {
        clearAdminSession();
        router.replace("/admin/login");
        return;
      }
      toast.error(err instanceof Error ? err.message : "Gagal memuat detail pengguna.");
    } finally {
      setLoading(false);
    }
  }, [userId, router]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword && newPassword.length < 8) {
      toast.error("Password baru minimal 8 karakter.");
      return;
    }
    setSaving(true);
    try {
      await apiRequest(`/admin/users/${userId}`, {
        method: "PATCH",
        adminAuth: true,
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          emailVerified,
          ...(newPassword.trim() ? { newPassword } : {}),
        }),
      });
      setNewPassword("");
      toast.success(
        newPassword
          ? "Akun & password (hash bcrypt) diperbarui. Semua sesi lama dikeluarkan."
          : "Detail akun berhasil diperbarui.",
      );
      await loadDetail();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menyimpan akun.");
    } finally {
      setSaving(false);
    }
  };

  const handleBan = async () => {
    setBusyAction(true);
    try {
      await apiRequest(`/admin/users/${userId}/ban`, {
        method: "POST",
        adminAuth: true,
        body: JSON.stringify({ reason: banReason.trim() }),
      });
      toast.success("Pengguna berhasil dibanned.");
      setBanOpen(false);
      setBanReason("");
      await loadDetail();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal membanned pengguna.");
    } finally {
      setBusyAction(false);
    }
  };

  const handleUnban = async () => {
    setBusyAction(true);
    try {
      await apiRequest(`/admin/users/${userId}/unban`, {
        method: "POST",
        adminAuth: true,
      });
      toast.success("Ban pengguna dicabut.");
      await loadDetail();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mencabut ban.");
    } finally {
      setBusyAction(false);
    }
  };

  const handleRevokeSessions = async () => {
    setBusyAction(true);
    try {
      await apiRequest(`/admin/users/${userId}/sessions`, {
        method: "DELETE",
        adminAuth: true,
      });
      toast.success("Semua sesi aktif pengguna dikeluarkan.");
      await loadDetail();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengeluarkan sesi.");
    } finally {
      setBusyAction(false);
    }
  };

  const handleDeleteAccount = async () => {
    setBusyAction(true);
    try {
      await apiRequest(`/admin/users/${userId}`, {
        method: "DELETE",
        adminAuth: true,
      });
      toast.success("Akun pengguna dihapus permanen.");
      router.replace("/admin/users");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menghapus akun.");
    } finally {
      setBusyAction(false);
      setDeleteOpen(false);
    }
  };

  const user = data?.user;

  return (
    <AdminShell
      title={user?.fullName || "Detail Pengguna"}
      description={user ? `${user.email} · ID: ${user.id}` : userId}
      actions={
        <Button variant="outline" size="sm" asChild>
          <Link href="/admin/users">
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
            Daftar Pengguna
          </Link>
        </Button>
      }
    >
      {loading ? (
        <div className="flex min-h-[340px] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-zinc-500" />
        </div>
      ) : !user ? (
        <Card>
          <CardContent className="py-16 text-center text-sm text-zinc-500">
            Pengguna tidak ditemukan.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Top Account Banner */}
          <Card className={user.isBanned ? "border-red-200 bg-red-50/60" : ""}>
            <CardContent className="flex flex-wrap items-center justify-between gap-4 py-5">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-lg font-bold text-zinc-950">{user.fullName}</span>
                  {user.emailVerified ? (
                    <Badge className="gap-1 bg-emerald-100 text-emerald-800 hover:bg-emerald-100">
                      <CheckCircle2 className="h-3 w-3" />
                      Email Terverifikasi
                    </Badge>
                  ) : (
                    <Badge variant="outline">Belum Verifikasi</Badge>
                  )}
                  {user.isBanned ? (
                    <Badge variant="destructive" className="gap-1">
                      <Ban className="h-3 w-3" />
                      Dibanned
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="border-emerald-200 text-emerald-700">
                      Aktif
                    </Badge>
                  )}
                </div>
                <p className="font-mono text-[11px] text-zinc-500">UUID: {user.id}</p>
                <p className="text-xs text-zinc-500">
                  Terdaftar {formatShortDate(user.createdAt)} · Diperbarui {formatShortDate(user.updatedAt)}
                </p>
                {user.isBanned && user.bannedReason ? (
                  <p className="text-xs font-medium text-red-700">
                    Alasan Ban: {user.bannedReason}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" variant={user.isBanned ? "destructive" : "outline"} asChild>
                  <Link href={`/detail/access/${user.id}`}>
                    <ShieldAlert className="mr-1.5 h-3.5 w-3.5" />
                    Akses
                  </Link>
                </Button>
                <Button size="sm" variant="outline" disabled={busyAction} onClick={() => void handleRevokeSessions()}>
                  <LogOut className="mr-1.5 h-3.5 w-3.5" />
                  Keluarkan Semua Sesi
                </Button>
                <Button size="sm" variant="outline" className="border-red-200 text-red-600 hover:bg-red-50" disabled={busyAction} onClick={() => setDeleteOpen(true)}>
                  <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                  Hapus Akun
                </Button>
              </div>
            </CardContent>
          </Card>

          <Tabs defaultValue="activity" className="space-y-4">
            <TabsList>
              <TabsTrigger value="activity">
                Riwayat &amp; Aktivitas ({data.watchHistory.length})
              </TabsTrigger>
              <TabsTrigger value="watchlist">
                Daftar Saya ({data.watchlist.length})
              </TabsTrigger>
              <TabsTrigger value="ratings">
                Suka &amp; Rating ({data.ratings.length})
              </TabsTrigger>
              <TabsTrigger value="account">Kelola Akun</TabsTrigger>
              <TabsTrigger value="sessions">
                Sesi ({data.sessions.length})
              </TabsTrigger>
            </TabsList>

            {/* Tab Riwayat Tontonan */}
            <TabsContent value="activity" className="space-y-4">
              {data.personalization ? (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Preferensi Personalisasi</CardTitle>
                    <CardDescription>
                      Status: {data.personalization.enabled ? "Aktif" : "Nonaktif"} ({data.personalization.status})
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {data.personalization.selectedGenres.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {data.personalization.selectedGenres.map((g, i) => (
                          <Badge key={i} variant="secondary">
                            {g.label || g.id}
                          </Badge>
                        ))}
                      </div>
                    ) : null}
                    {data.personalization.summary ? (
                      <p className="text-xs text-zinc-600">{data.personalization.summary}</p>
                    ) : null}
                  </CardContent>
                </Card>
              ) : null}

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Riwayat Tontonan Terakhir</CardTitle>
                  <CardDescription>Durasi dan progres terakhir yang disimpan user.</CardDescription>
                </CardHeader>
                <CardContent>
                  {data.watchHistory.length === 0 ? (
                    <p className="py-8 text-center text-xs text-zinc-500">
                      Belum ada riwayat tontonan.
                    </p>
                  ) : (
                    <div className="divide-y divide-zinc-100">
                      {data.watchHistory.map((item) => (
                        <div key={`${item.type}-${item.mediaId}`} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="truncate text-sm font-semibold text-zinc-900">
                                {item.title}
                              </span>
                              <Badge variant="outline" className="text-[10px] uppercase">
                                {item.type}
                              </Badge>
                              {item.season && item.episode ? (
                                <span className="font-mono text-xs text-zinc-500">
                                  S{item.season}:E{item.episode}
                                </span>
                              ) : null}
                            </div>
                            <div className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-zinc-200">
                              <div className="h-full bg-[#E50914]" style={{ width: `${item.percent}%` }} />
                            </div>
                          </div>
                          <div className="shrink-0 text-right text-xs">
                            <div className="flex items-center justify-end gap-1 font-semibold text-zinc-800">
                              <Clock className="h-3.5 w-3.5 text-zinc-400" />
                              {formatDurationCompact(item.watchedSec)}
                              {item.durationSec > 0 ? ` / ${formatDurationCompact(item.durationSec)}` : ""}
                            </div>
                            <div className="text-[11px] text-zinc-400">{item.percent}% selesai</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Tab Daftar Saya */}
            <TabsContent value="watchlist">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Daftar Saya (Watchlist)</CardTitle>
                </CardHeader>
                <CardContent>
                  {data.watchlist.length === 0 ? (
                    <p className="py-8 text-center text-xs text-zinc-500">
                      Watchlist kosong.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {data.watchlist.map((w) => (
                        <div key={`${w.mediaType}-${w.mediaId}`} className="flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2.5">
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold">{w.title}</div>
                            <div className="text-[11px] text-zinc-500">
                              {w.mediaType.toUpperCase()} {w.year ? `· ${w.year}` : ""}
                            </div>
                          </div>
                          <Bookmark className="h-4 w-4 shrink-0 text-zinc-400" />
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Tab Ratings */}
            <TabsContent value="ratings">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Daftar Suka &amp; Penilaian</CardTitle>
                </CardHeader>
                <CardContent>
                  {data.ratings.length === 0 ? (
                    <p className="py-8 text-center text-xs text-zinc-500">
                      Belum ada penilaian dari pengguna ini.
                    </p>
                  ) : (
                    <div className="divide-y divide-zinc-100">
                      {data.ratings.map((r) => (
                        <div key={`${r.mediaType}-${r.mediaId}`} className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0">
                          <div>
                            <div className="text-sm font-semibold">{r.title}</div>
                            <div className="text-[11px] text-zinc-500">{formatShortDate(r.updatedAt)}</div>
                          </div>
                          {r.rating === "love" ? (
                            <Badge className="gap-1 bg-rose-100 text-rose-700 hover:bg-rose-100">
                              <Heart className="h-3 w-3 fill-rose-600" />
                              Suka Banget
                            </Badge>
                          ) : r.rating === "like" ? (
                            <Badge className="gap-1 bg-emerald-100 text-emerald-700 hover:bg-emerald-100">
                              <ThumbsUp className="h-3 w-3" />
                              Suka
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="gap-1 text-zinc-500">
                              <ThumbsDown className="h-3 w-3" />
                              Kurang Suka
                            </Badge>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Tab Kelola Akun (Edit Nama, Email, Verifikasi, Reset Password bcrypt) */}
            <TabsContent value="account">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Edit Akun &amp; Keamanan</CardTitle>
                  <CardDescription>
                    Perbarui profil, alamat email, status verifikasi, atau atur ulang password pengguna.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={(e) => void handleSaveAccount(e)} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label>Nama Lengkap</Label>
                        <Input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Alamat Email</Label>
                        <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                      </div>
                    </div>

                    <div className="flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3">
                      <div>
                        <div className="text-sm font-medium">Status Email Terverifikasi</div>
                        <div className="text-xs text-zinc-500">
                          Tandai email akun ini sudah melewati verifikasi OTP.
                        </div>
                      </div>
                      <Switch checked={emailVerified} onCheckedChange={setEmailVerified} />
                    </div>

                    <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 space-y-2.5">
                      <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
                        <KeyRound className="h-4 w-4 text-zinc-600" />
                        Keamanan Password
                      </div>
                      <p className="text-xs leading-relaxed text-zinc-600">
                        Status: <strong>{user.hasPassword ? "Password aktif (ter-enkripsi bcrypt)" : "Belum diatur (login Google)"}</strong>.
                        Demi keamanan pengguna, password <strong>tidak pernah disimpan sebagai plaintext</strong> dan tidak bisa dilihat kembali. Admin dapat mengatur ulang password baru di bawah ini.
                      </p>
                      <div className="space-y-1.5 pt-1">
                        <Label>Password Baru (opsional, min. 8 karakter)</Label>
                        <Input
                          type="password"
                          placeholder="Kosongkan jika tidak ingin mengubah password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                        />
                      </div>
                    </div>

                    <Button type="submit" disabled={saving}>
                      {saving ? (
                        <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                      ) : (
                        <Save className="mr-1.5 h-4 w-4" />
                      )}
                      Simpan Perubahan Akun
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Tab Sesi Aktif + Info Perangkat & Region IP */}
            <TabsContent value="sessions">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Perangkat &amp; Sesi Login Aktif</CardTitle>
                  <CardDescription>
                    Menampilkan model perangkat, sistem operasi, aplikasi, alamat IP, dan perkiraan region.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {data.sessions.length === 0 ? (
                    <p className="py-8 text-center text-xs text-zinc-500">
                      Tidak ada sesi aktif saat ini.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {data.sessions.map((s) => {
                        const DevIcon = s.device?.deviceType === "mobile" ? Smartphone : Monitor;
                        return (
                          <div key={s.id} className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 space-y-2">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700">
                                  <DevIcon className="h-4 w-4" />
                                </div>
                                <div className="min-w-0">
                                  <div className="truncate text-sm font-semibold text-zinc-950">
                                    {s.device?.deviceLabel || s.user_agent || "Perangkat tidak dikenal"}
                                  </div>
                                  <div className="text-xs text-zinc-500">
                                    {s.device?.client || "FX Movie"} · OS: {s.device?.os || "—"}
                                  </div>
                                </div>
                              </div>
                              <Badge variant="outline" className="shrink-0 font-mono text-[11px]">
                                {s.ip || "—"}
                              </Badge>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-zinc-200/80 pt-2 text-xs text-zinc-600">
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3.5 w-3.5 text-zinc-400" />
                                Region: <strong>{s.location?.label || "Tidak diketahui"}</strong>
                              </span>
                              {s.location?.isp ? (
                                <span className="text-zinc-500">ISP: {s.location.isp}</span>
                              ) : null}
                              <span className="text-zinc-500">
                                Login: {formatShortDate(s.created_at)}
                              </span>
                              <span className="text-zinc-500">
                                Berakhir: {formatShortDate(s.expires_at)}
                              </span>
                            </div>

                            {s.user_agent ? (
                              <p className="truncate font-mono text-[10px] text-zinc-400" title={s.user_agent}>
                                UA: {s.user_agent}
                              </p>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      )}

      {/* Ban Dialog */}
      <Dialog open={banOpen} onOpenChange={setBanOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ban Akun {user?.email}?</DialogTitle>
            <DialogDescription>
              Seluruh sesi aktif pengguna akan langsung dihentikan.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label>Alasan Ban (opsional)</Label>
            <Textarea
              rows={3}
              placeholder="Contoh: Aktivitas mencurigakan"
              value={banReason}
              onChange={(e) => setBanReason(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBanOpen(false)}>Batal</Button>
            <Button variant="destructive" disabled={busyAction} onClick={() => void handleBan()}>
              {busyAction ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
              Konfirmasi Ban
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Account Dialog */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hapus Akun Permanen?</DialogTitle>
            <DialogDescription>
              Akun <strong>{user?.email}</strong> beserta seluruh riwayat tontonan dan data akan dihapus permanen.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>Batal</Button>
            <Button variant="destructive" disabled={busyAction} onClick={() => void handleDeleteAccount()}>
              {busyAction ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
              Hapus Permanen
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}

export default function AdminUserDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-zinc-50">
          <Loader2 className="h-6 w-6 animate-spin text-zinc-500" />
        </div>
      }
    >
      <AdminUserDetailContent />
    </Suspense>
  );
}
