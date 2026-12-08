"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { AuthModal } from "@/components/AuthModal";

export default function LoginPage() {
  const router = useRouter();

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <AuthModal
        isOpen={true}
        standalone={true}
        onSuccess={() => router.push("/")}
      />
    </div>
  );
}
