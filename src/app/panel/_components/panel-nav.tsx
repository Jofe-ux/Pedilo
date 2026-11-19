"use client";

import Link from "next/link";
import { BarChart3, Crown, Package, ReceiptText, Store, Tag, Users } from "lucide-react";
import { useOptimisticPath } from "@/components/use-optimistic-path";

// Barra inferior (celular): las 5 secciones de uso diario. Estadísticas y Plan están en la barra de escritorio y en atajos.
const MOBILE = [
  { href: "/panel", label: "Hoy", Icon: ReceiptText },
  { href: "/panel/productos", label: "Productos", Icon: Package },
  { href: "/panel/promos", label: "Promos", Icon: Tag },
  { href: "/panel/clientes", label: "Clientes", Icon: Users },
  { href: "/panel/tienda", label: "Tienda", Icon: Store },
];

const DESKTOP = [
  { href: "/panel", label: "Hoy", Icon: ReceiptText },
  { href: "/panel/productos", label: "Productos", Icon: Package },
  { href: "/panel/promos", label: "Promos", Icon: Tag },
  { href: "/panel/clientes", label: "Clientes", Icon: Users },
  { href: "/panel/estadisticas", label: "Estadísticas", Icon: BarChart3 },
  { href: "/panel/tienda", label: "Mi tienda", Icon: Store },
  { href: "/panel/plan", label: "Plan", Icon: Crown },
];

export function PanelNav({ variant }: { variant: "top" | "bottom" }) {
  const { active: current, onNavigate } = useOptimisticPath();

  if (variant === "bottom") {
    return (
      <nav aria-label="Secciones" className="grid grid-cols-5 gap-0.5 p-1.5">
        {MOBILE.map(({ href, label, Icon }) => {
          const active = current === href;
          return (
            <Link key={href} href={href} onClick={() => onNavigate(href)} aria-current={active ? "page" : undefined}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-semibold transition-all ${active ? "bg-brand text-white shadow-[0_8px_18px_-8px_rgba(91,61,245,.8)]" : "text-ink-2 active:scale-95"}`}>
              <Icon size={20} aria-hidden /> {label}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav aria-label="Secciones" className="flex gap-1 overflow-x-auto">
      {DESKTOP.map(({ href, label, Icon }) => {
        const active = current === href;
        return (
          <Link key={href} href={href} onClick={() => onNavigate(href)} aria-current={active ? "page" : undefined}
            className={`flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${active ? "bg-brand-soft text-brand-ink" : "text-ink-2 hover:bg-line hover:text-ink"}`}>
            <Icon size={18} aria-hidden /> {label}
          </Link>
        );
      })}
    </nav>
  );
}
