"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BarChart3, ChevronDown, Crown, LogOut, MessageSquareText, UserRound } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/browser";
import { StoreAvatar } from "@/components/store-avatar";

export function AccountMenu({ storeName, logoUrl, unseenReplies }: { storeName: string; logoUrl: string | null; unseenReplies: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  const item = "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors hover:bg-bg";

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} aria-label="Menú de tu cuenta"
        className="relative flex items-center gap-1 rounded-2xl border border-line-strong bg-surface p-1 pr-2 transition-colors hover:border-brand">
        <StoreAvatar name={storeName} logoUrl={logoUrl} className="size-8 rounded-xl text-sm" />
        <ChevronDown size={16} className={`text-ink-2 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
        {unseenReplies > 0 && <span className="pop absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-red text-[11px] font-extrabold text-white">{unseenReplies}</span>}
      </button>

      {open && (
        <div role="menu" className="pop absolute right-0 top-full z-40 mt-2 w-64 origin-top-right rounded-2xl border border-line bg-surface p-1.5 shadow-[0_24px_60px_-18px_rgba(17,17,43,.5)]">
          <Link role="menuitem" href="/panel/perfil" onClick={() => setOpen(false)} className={item}><UserRound size={18} className="text-ink-2" aria-hidden /> Mi perfil</Link>
          <Link role="menuitem" href="/panel/plan" onClick={() => setOpen(false)} className={item}><Crown size={18} className="text-ink-2" aria-hidden /> Mi plan</Link>
          <Link role="menuitem" href="/panel/estadisticas" onClick={() => setOpen(false)} className={item}><BarChart3 size={18} className="text-ink-2" aria-hidden /> Estadísticas</Link>
          <Link role="menuitem" href="/panel/sugerencias" onClick={() => setOpen(false)} className={item}>
            <MessageSquareText size={18} className="text-ink-2" aria-hidden /> Sugerencias y errores
            {unseenReplies > 0 && <span className="display ml-auto flex size-5 items-center justify-center rounded-full bg-red text-xs font-extrabold text-white">{unseenReplies}</span>}
          </Link>
          <div className="my-1 border-t border-line" />
          <button role="menuitem" className={`${item} text-red-ink`}
            onClick={async () => { await getBrowserClient().auth.signOut(); router.push("/login"); router.refresh(); }}>
            <LogOut size={18} aria-hidden /> Cerrar sesión
          </button>
        </div>
      )}
    </div>
  );
}
