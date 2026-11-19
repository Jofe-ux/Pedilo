"use client";

import Link from "next/link";
import { BarChart3, CreditCard, History, Inbox, Scale, Settings, Store, UserCog } from "lucide-react";
import { useOptimisticPath } from "@/components/use-optimistic-path";

const TABS = [
  { href: "/admin", label: "Clientes", Icon: Store },
  { href: "/admin/pagos", label: "Pagos", Icon: CreditCard },
  { href: "/admin/mensajes", label: "Mensajes", Icon: Inbox },
  { href: "/admin/estadisticas", label: "Estadísticas", Icon: BarChart3 },
  { href: "/admin/registro", label: "Registro", Icon: History },
  { href: "/admin/legal", label: "Legal", Icon: Scale },
  { href: "/admin/ajustes", label: "Ajustes", Icon: Settings },
  { href: "/admin/cuenta", label: "Mi cuenta", Icon: UserCog },
];

export function AdminNav({ pending, messages }: { pending: number; messages: number }) {
  const { active: current, onNavigate } = useOptimisticPath();
  return (
    <nav aria-label="Administración" className="flex gap-1 overflow-x-auto">
      {TABS.map(({ href, label, Icon }) => {
        const active = current === href;
        return (
          <Link key={href} href={href} onClick={() => onNavigate(href)} aria-current={active ? "page" : undefined}
            className={`flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${active ? "bg-brand-soft text-brand-ink" : "text-ink-2 hover:bg-line hover:text-ink"}`}>
            <Icon size={18} aria-hidden /> {label}
            {href === "/admin/pagos" && pending > 0 && <span className="display pop flex size-5 items-center justify-center rounded-full bg-red text-xs font-extrabold text-white">{pending}</span>}
            {href === "/admin/mensajes" && messages > 0 && <span className="display pop flex size-5 items-center justify-center rounded-full bg-red text-xs font-extrabold text-white">{messages}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
