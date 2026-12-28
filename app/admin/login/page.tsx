"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Lock, Mail, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { BrandMark } from "@/components/BrandMark";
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
import {
  apiRequest,
  getAdminToken,
  saveAdminSession,
} from "@/lib/api";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (getAdminToken()) {
      router.replace("/admin");
    }
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.error("Email admin dan password wajib diisi.");
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest<{
        token: string;
        email: string;
        expiresIn: number;
      }>("/admin/login", {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), password }),
      });
      saveAdminSession(data.token, data.email);
      toast.success("Berhasil masuk ke FX Developer Admin.");
      router.replace("/admin");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Login admin gagal.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 px-4 py-10">
      <div className="mb-6 w-full max-w-sm">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 transition-colors hover:text-zinc-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke App Store
        </Link>
      </div>

      <Card className="w-full max-w-sm border-zinc-200 bg-white shadow-sm">
        <CardHeader className="items-center text-center">
          <BrandMark size={48} className="mb-2" />
          <CardTitle className="text-xl font-bold tracking-tight">
            Admin Developer Console
          </CardTitle>
          <CardDescription>
            Masuk dengan kredensial admin untuk mengelola{" "}
            <span className="font-medium text-zinc-900">fx-movie-apk</span>.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="admin-email">Email Admin</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                <Input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  placeholder="admin@fxdeveloper.com"
                  className="pl-9"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-password">Password Admin</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                <Input
                  id="admin-password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="pl-9"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShieldCheck className="h-4 w-4" />
              )}
              Masuk Dashboard Admin
            </Button>
          </form>

          <p className="mt-4 text-center text-[11px] leading-relaxed text-zinc-400">
            Kredensial admin dikonfigurasi melalui{" "}
            <code className="rounded bg-zinc-100 px-1 py-0.5 font-mono text-zinc-600">
              ADMIN_EMAIL
            </code>{" "}
            dan{" "}
            <code className="rounded bg-zinc-100 px-1 py-0.5 font-mono text-zinc-600">
              ADMIN_PASSWORD
            </code>{" "}
            di backend.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
