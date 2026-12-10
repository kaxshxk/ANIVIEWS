"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getCurrentUser } from "@/lib/koma-store";
import { Loader2 } from "lucide-react";

export default function WatchlistRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    getCurrentUser()
      .then((user) => {
        if (!user) {
          router.replace("/login");
          return;
        }
        router.replace(`/u/${encodeURIComponent(user.username)}?tab=watchlist`);
      })
      .catch(() => router.replace("/login"));
  }, [router]);

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 font-mono text-xs text-[#9AB0C2]">
      <Loader2 className="w-5 h-5 text-[#00E054] animate-spin" />
      <span>OPENING WATCHLIST...</span>
    </div>
  );
}
