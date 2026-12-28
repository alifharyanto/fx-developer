"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Plus,
  Save,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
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
  AdminApiError,
  apiRequest,
  clearAdminSession,
  formatShortDate,
} from "@/lib/api";

const DEFAULT_STATUS_PRESETS = [
  "Dilarang akses",
  "Ditangguhkan",
  "Banned",
  "Akun anda tidak valid",
];

interface AccessUserInfo {
  user: {
    id: string;
    email: string;
    fullName: string;
    isBanned: boolean;
    bannedReason: string | null;
    accessStatus?: string | null;
    accessDurationText?: string | null;
    accessExpiresAt?: string | null;
  };
}

function AccessControlContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const userId = String(params?.id ?? "").trim();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [user, setUser] = useState<AccessUserInfo["user"] | null>(null);

  const [presets, setPresets] = useState<string[]>(DEFAULT_STATUS_PRESETS);
  const [customStatus, setCustomStatus] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("Dilarang akses");
  const [message, setMessage] = useState("");
  const [durationText, setDurationText] = useState("");
  const [expiresAtInput, setExpiresAtInput] = useState("");

  const toLocalDateTimeInput = (iso?: string | null): string => {
    if (!iso) return "";
    const d = new Date(iso);
    if (!Number.isFinite(d.getTime())) return "";
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const formatFullDateTime = (iso?: string | null): string | null => {
    if (!iso) return null;
    const d = new Date(iso);
    if (!Number.isFinite(d.getTime())) return null;
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(d);
  };

  const loadUser = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const res = await apiRequest<AccessUserInfo>(`/admin/users/${userId}`, {
        adminAuth: true,
      });
      setUser(res.user);
      const currentLabel = res.user.accessStatus;
      if (currentLabel && currentLabel !== "active") {
        setSelectedStatus(currentLabel);
        setPresets((prev) => (prev.includes(currentLabel) ? prev : [...prev, currentLabel]));
      }
      setMessage(res.user.bannedReason ?? "");
      setDurationText(res.user.accessDurationText ?? "");
      setExpiresAtInput(toLocalDateTimeInput(res.user.accessExpiresAt));
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 401) {
        clearAdminSession();
        router.replace("/admin/login");
        return;
      }
      toast.error(err instanceof Error ? err.message : "Gagal memuat data akses.");
    } finally {
      setLoading(false);
    }
  }, [userId, router]);

  useEffect(() => {
    void loadUser();
  }, [loadUser]);

  const handleAddCustomStatus = () => {
    const clean = customStatus.trim();
    if (!clean) return;
    if (!presets.includes(clean)) {
      setPresets((prev) => [...prev, clean]);
    }
    setSelectedStatus(clean);
    setCustomStatus("");
  };

  const handleSaveRestriction = async () => {
    setSaving(true);
    try {
      const expiresIso = expiresAtInput.trim()
        ? new Date(expiresAtInput.trim()).toISOString()
        : null;
      await apiRequest(`/admin/users/${userId}/access`, {
        method: "POST",
        adminAuth: true,
        body: JSON.stringify({
          restricted: true,
          statusLabel: selectedStatus,
          message: message.trim(),
          durationText: durationText.trim(),
          expiresAt: expiresIso,
        }),
      });
      toast.success(`Akses user diubah menjadi "${selectedStatus}". Sesi tetap tersimpan.`);
      await loadUser();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menyimpan pembatasan.");
    } finally {
      setSaving(false);
    }
  };

  const handleRestoreAccess = async () => {
    setSaving(true);
    try {
      await apiRequest(`/admin/users/${userId}/access`, {
        method: "POST",
        adminAuth: true,
        body: JSON.stringify({ restricted: false }),
      });
      setMessage("");
      setDurationText("");
      toast.success("Akses akun dipulihkan. User dapat langsung lanjut tanpa login ulang.");
      await loadUser();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal memulihkan akses.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      title="Kontrol Akses Pengguna"
      description={user ? `${user.fullName} · ${user.email}` : userId}
      actions={
        <Button variant="outline" size="sm" asChild>
          <Link href={`/detail/akun/user/${userId}`}>
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
            Detail Akun
          </Link>
        </Button>
      }
    >
      {loading ? (
        <div className="flex min-h-[300px] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-zinc-500" />
        </div>
      ) : !user ? (
        <Card>
          <CardContent className="py-16 text-center text-sm text-zinc-500">
            Akun tidak ditemukan.
          </CardContent>
        </Card>
      ) : (
        <div className="mx-auto max-w-2xl space-y-6">
          {/* Status saat ini */}
          <Card className={user.isBanned ? "border-red-200 bg-red-50/60" : "border-emerald-200 bg-emerald-50/50"}>
            <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
              <div className="flex items-center gap-3">
                {user.isBanned ? (
                  <ShieldAlert className="h-5 w-5 shrink-0 text-red-600" />
                ) : (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                )}
                <div>
                  <div className="text-sm font-bold text-zinc-950">
                    {user.isBanned
                      ? user.accessStatus && user.accessStatus !== "active"
                        ? user.accessStatus
                        : "Dilarang akses"
                      : "Akses Normal (Aktif)"}
                  </div>
                  <p className="text-xs text-zinc-600">
                    {user.isBanned
                      ? user.accessExpiresAt
                        ? `Berakhir otomatis pada ${formatFullDateTime(user.accessExpiresAt)}`
                        : user.accessDurationText
                          ? `Durasi: ${user.accessDurationText}`
                          : "Berlaku permanen hingga dipulihkan admin."
                      : "Pengguna dapat membuka seluruh halaman dan menonton seperti biasa."}
                  </p>
                </div>
              </div>

              {user.isBanned ? (
                <Button size="sm" variant="outline" className="bg-white" disabled={saving} onClick={() => void handleRestoreAccess()}>
                  <ShieldCheck className="mr-1.5 h-3.5 w-3.5 text-emerald-600" />
                  Pulihkan Akses
                </Button>
              ) : null}
            </CardContent>
          </Card>

          {/* Form Pembatasan */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Atur Status Akses</CardTitle>
              <CardDescription>
                Saat disimpan, pengguna langsung tidak dapat mengakses aplikasi. Sesi login mereka tetap disimpan agar bisa langsung melanjutkan saat akses dipulihkan.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* Pilihan status + tambah status kustom */}
              <div className="space-y-2.5">
                <Label>Jenis Pembatasan</Label>
                <div className="flex flex-wrap gap-2">
                  {presets.map((label) => {
                    const active = selectedStatus === label;
                    return (
                      <Button
                        key={label}
                        type="button"
                        size="sm"
                        variant={active ? "destructive" : "outline"}
                        onClick={() => setSelectedStatus(label)}
                      >
                        {label}
                      </Button>
                    );
                  })}
                </div>

                <div className="flex gap-2 pt-1">
                  <Input
                    value={customStatus}
                    onChange={(e) => setCustomStatus(e.target.value)}
                    placeholder="Tambah status sendiri (mis. Verifikasi ulang diperlukan)"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddCustomStatus();
                      }
                    }}
                  />
                  <Button type="button" variant="outline" size="sm" onClick={handleAddCustomStatus}>
                    <Plus className="mr-1 h-3.5 w-3.5" />
                    Tambah
                  </Button>
                </div>
              </div>

              {/* 1 Text Area Tunggal untuk Pesan */}
              <div className="space-y-1.5">
                <Label htmlFor="accessMessage">Pesan Informasi untuk Pengguna</Label>
                <Textarea
                  id="accessMessage"
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tulis informasi yang akan dilihat pengguna pada layar pembatasan..."
                />
              </div>

              {/* Pilih tanggal & jam pasti ATAU durasi teks cepat */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="expiresAtInput">Berakhir Pada (Tanggal &amp; Jam)</Label>
                  <Input
                    id="expiresAtInput"
                    type="datetime-local"
                    value={expiresAtInput}
                    onChange={(e) => {
                      setExpiresAtInput(e.target.value);
                      if (e.target.value) setDurationText("");
                    }}
                  />
                  <p className="text-[11px] text-zinc-500">
                    Otomatis hitung mundur sampai waktu ini lalu terbuka sendiri.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="durationText">Atau Durasi Cepat (Teks)</Label>
                  <Input
                    id="durationText"
                    value={durationText}
                    onChange={(e) => {
                      setDurationText(e.target.value);
                      if (e.target.value) setExpiresAtInput("");
                    }}
                    placeholder="Contoh: 30 MENIT, 2 JAM, 1 HARI"
                  />
                  <p className="text-[11px] text-zinc-500">
                    Kosongkan keduanya untuk pembatasan permanen.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-zinc-100 pt-4">
                {user.isBanned ? (
                  <Button type="button" variant="outline" disabled={saving} onClick={() => void handleRestoreAccess()}>
                    Pulihkan Akses Sekarang
                  </Button>
                ) : null}
                <Button type="button" variant="destructive" disabled={saving} onClick={() => void handleSaveRestriction()}>
                  {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Save className="mr-1.5 h-4 w-4" />}
                  Simpan &amp; Terapkan
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </AdminShell>
  );
}

export default function AccessControlPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-zinc-50">
          <Loader2 className="h-6 w-6 animate-spin text-zinc-500" />
        </div>
      }
    >
      <AccessControlContent />
    </Suspense>
  );
}
