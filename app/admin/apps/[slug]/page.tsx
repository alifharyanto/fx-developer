"use client";

import { useParams, useRouter } from "next/navigation";
import React, { Suspense, useEffect } from "react";
import { Loader2 } from "lucide-react";

function RedirectInner() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const slug = String(params?.slug ?? "").trim().toLowerCase();

  useEffect(() => {
    router.replace(slug ? `/admin/detail/apps/${slug}` : "/admin/apps");
  }, [slug, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50">
      <Loader2 className="h-6 w-6 animate-spin text-zinc-500" />
    </div>
  );
}

export default function LegacyAdminAppRedirect() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-zinc-50">
          <Loader2 className="h-6 w-6 animate-spin text-zinc-500" />
        </div>
      }
    >
      <RedirectInner />
    </Suspense>
  );
}
