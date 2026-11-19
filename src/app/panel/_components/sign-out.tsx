"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { getBrowserClient } from "@/lib/supabase/browser";

export function SignOutButton() {
  const router = useRouter();
  return (
    <button
      className="btn btn-soft btn-sm"
      aria-label="Cerrar sesión"
      onClick={async () => {
        await getBrowserClient().auth.signOut();
        router.push("/login");
        router.refresh();
      }}
    >
      <LogOut size={16} aria-hidden />
      <span className="hidden sm:inline">Salir</span>
    </button>
  );
}
