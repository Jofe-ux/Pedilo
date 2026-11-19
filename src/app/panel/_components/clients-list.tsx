"use client";

import { useMemo, useState } from "react";
import { Crown, Search, Users } from "lucide-react";
import { formatBs } from "@/lib/format";
import { siteOrigin } from "@/lib/site";
import { WhatsAppIcon } from "@/components/whatsapp-icon";

export type ClientRow = {
  key: string;
  name: string;
  phone: string | null;
  orders: number;
  spent: number;
  last: string; // YYYY-MM-DD
};

const initials = (n: string) => n.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";

function ago(day: string) {
  const days = Math.round((Date.now() - new Date(`${day}T12:00:00-04:00`).getTime()) / 864e5);
  return days <= 0 ? "hoy" : days === 1 ? "ayer" : days < 30 ? `hace ${days} días` : `hace ${Math.round(days / 30)} mes${Math.round(days / 30) > 1 ? "es" : ""}`;
}

export function ClientsList({ clients, storeName, slug }: { clients: ClientRow[]; storeName: string; slug: string }) {
  const [q, setQ] = useState("");
  const [onlyFrequent, setOnlyFrequent] = useState(false);

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return clients.filter((c) => (!onlyFrequent || c.orders >= 3) && (!t || c.name.toLowerCase().includes(t) || (c.phone ?? "").includes(t)));
  }, [clients, q, onlyFrequent]);

  const frequent = clients.filter((c) => c.orders >= 3).length;

  function wa(c: ClientRow) {
    const phone = c.phone && c.phone.length === 8 ? `591${c.phone}` : c.phone;
    const text = `Hola ${c.name.split(" ")[0]}, gracias por comprar en ${storeName}. Mira nuestras novedades aquí: ${siteOrigin()}/${slug}`;
    return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="display text-4xl font-extrabold">Clientes</h1>
        <p className="text-ink-2">Quiénes te compran más. Escríbeles para que vuelvan.</p>
      </div>

      {clients.length === 0 ? (
        <div className="card border-dashed p-8 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-brand-soft text-brand"><Users size={26} aria-hidden /></span>
          <p className="display mt-3 text-2xl font-bold">Aún no tienes clientes</p>
          <p className="mx-auto mt-1 max-w-sm text-ink-2">Cuando lleguen tus primeros pedidos, aquí verás quién compra más y cuándo volvió por última vez.</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-3">
            <Stat label="Clientes" value={String(clients.length)} />
            <Stat label="Frecuentes" value={String(frequent)} hint="3 o más pedidos" />
            <Stat label="Mejor cliente" value={formatBs(clients[0].spent)} hint={clients[0].name.split(" ")[0]} />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-52 flex-1">
              <Search size={18} aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre o celular" aria-label="Buscar clientes" className="input pl-10" />
            </div>
            <button onClick={() => setOnlyFrequent((v) => !v)} aria-pressed={onlyFrequent}
              className={`btn btn-sm ${onlyFrequent ? "btn-primary" : "btn-soft"}`}><Crown size={15} aria-hidden /> Solo frecuentes</button>
          </div>

          <ul className="space-y-2.5">
            {shown.map((c, i) => (
              <li key={c.key} className="card rise flex items-center gap-3 p-3.5" style={{ animationDelay: `${Math.min(i, 8) * 35}ms` }}>
                <span className="display flex size-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-base font-extrabold text-brand-ink">{initials(c.name)}</span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 font-bold">
                    <span className="truncate">{c.name}</span>
                    {c.orders >= 3 && <span className="badge badge-brand shrink-0"><Crown size={11} aria-hidden /> Frecuente</span>}
                  </p>
                  <p className="text-sm text-ink-2">{c.orders} pedido{c.orders > 1 ? "s" : ""} · última compra {ago(c.last)}{c.phone ? ` · ${c.phone}` : ""}</p>
                </div>
                <div className="text-right">
                  <p className="display text-lg font-extrabold">{formatBs(c.spent)}</p>
                  {c.phone ? (
                    <a href={wa(c)} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1.5 rounded-xl bg-[#25d366] px-2.5 py-1.5 text-xs font-bold text-white hover:brightness-95">
                      <WhatsAppIcon size={14} /> Escribir
                    </a>
                  ) : <p className="text-xs text-ink-3">Sin celular</p>}
                </div>
              </li>
            ))}
            {shown.length === 0 && <li className="card p-5 text-center text-ink-2">Ningún cliente coincide.</li>}
          </ul>
        </>
      )}
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="card p-3.5">
      <p className="text-xs font-semibold text-ink-2 sm:text-sm">{label}</p>
      <p className="display truncate text-2xl font-extrabold">{value}</p>
      {hint && <p className="truncate text-xs text-ink-3">{hint}</p>}
    </div>
  );
}
