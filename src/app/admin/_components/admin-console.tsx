"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ExternalLink, Search, Store as StoreIcon, Trash2 } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/browser";
import { formatBs } from "@/lib/format";
import { StoreAvatar } from "@/components/store-avatar";
import { useConfirm } from "@/components/confirm";

export type AdminStore = {
  id: string;
  slug: string;
  name: string;
  logo_url: string | null;
  plan: "free" | "pro";
  plan_until: string | null;
  active: boolean;
  created_at: string;
  owner_email: string;
  whatsapp: string;
  products_count: number;
  orders_count: number;
  sales_total: number;
};

type Filter = "all" | "pro" | "free" | "suspended";

const fmt = (iso: string) => new Date(iso).toLocaleDateString("es-BO", { day: "numeric", month: "short", year: "numeric", timeZone: "America/La_Paz" });

export function AdminConsole({ stores }: { stores: AdminStore[] }) {
  const router = useRouter();
  const confirm = useConfirm();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  // Cambios que se ven al instante; si falla el guardado, vuelven atrás.
  const [local, setLocal] = useState<Record<string, Partial<AdminStore>>>({});

  const view = useMemo(() => stores.map((s) => ({ ...s, ...local[s.id] })), [stores, local]);

  const stats = useMemo(() => ({
    total: view.length,
    active: view.filter((s) => s.active).length,
    pro: view.filter((s) => s.plan === "pro").length,
    orders: view.reduce((n, s) => n + s.orders_count, 0),
    sales: view.reduce((n, s) => n + s.sales_total, 0),
  }), [view]);

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return view.filter((s) => {
      if (filter === "pro" && s.plan !== "pro") return false;
      if (filter === "free" && s.plan !== "free") return false;
      if (filter === "suspended" && s.active) return false;
      return !term || [s.name, s.slug, s.owner_email, s.whatsapp].some((v) => v.toLowerCase().includes(term));
    });
  }, [view, q, filter]);

  async function setStore(s: AdminStore, plan: "free" | "pro", active: boolean, msg: string, undoable = true) {
    const before = { plan: s.plan, active: s.active };
    setLocal((l) => ({ ...l, [s.id]: { plan, active } }));
    const { error } = await getBrowserClient().rpc("admin_set_store", { p_store_id: s.id, p_plan: plan, p_active: active });
    if (error) {
      setLocal((l) => ({ ...l, [s.id]: before }));
      return toast.error("No se pudo guardar el cambio.");
    }
    toast.success(msg, undoable ? {
      duration: 7000,
      action: { label: "Deshacer", onClick: () => setStore({ ...s, ...{ plan, active } }, before.plan, before.active, "Cambio deshecho.", false) },
    } : undefined);
    router.refresh();
  }

  async function toggleActive(s: AdminStore) {
    if (s.active) {
      const { ok } = await confirm({
        title: `¿Suspender “${s.name}”?`,
        description: "Su tienda dejará de verse y de recibir pedidos. Podrás reactivarla cuando quieras.",
        tone: "warning", confirmLabel: "Suspender tienda",
      });
      if (!ok) return;
    }
    await setStore(s, s.plan, !s.active, s.active ? `“${s.name}” suspendida.` : `“${s.name}” reactivada.`);
  }

  async function remove(s: AdminStore) {
    const { ok } = await confirm({
      title: `¿Eliminar “${s.name}”?`,
      description: "Se borran la tienda, sus productos y todos sus pedidos. Esta acción no se puede deshacer.",
      tone: "danger", confirmLabel: "Eliminar para siempre", requireText: s.name,
    });
    if (!ok) return;
    setBusyId(s.id);
    const { error } = await getBrowserClient().rpc("admin_delete_store", { p_store_id: s.id });
    setBusyId(null);
    if (error) return toast.error("No se pudo eliminar.");
    toast.success(`Tienda “${s.name}” eliminada.`);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="display text-4xl font-extrabold">Clientes</h1>
        <p className="text-ink-2">Las tiendas que usan Pedilo. Cambia su plan, suspéndelas o elimínalas.</p>
      </div>

      <section aria-label="Resumen de la plataforma" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Tiendas" value={String(stats.total)} sub={`${stats.active} activas`} />
        <Stat label="Plan Pro" value={String(stats.pro)} sub={`${stats.total - stats.pro} gratis`} />
        <Stat label="Pedidos" value={String(stats.orders)} sub="sin anulados" />
        <Stat label="Ventas" value={formatBs(stats.sales)} sub="en toda la plataforma" />
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-56 flex-1">
            <Search size={18} aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por tienda, correo o WhatsApp" aria-label="Buscar tiendas" className="input pl-10" />
          </div>
          <div role="tablist" aria-label="Filtrar tiendas" className="flex gap-1 rounded-2xl bg-line p-1 text-sm font-semibold">
            {([["all", "Todas"], ["pro", "Pro"], ["free", "Gratis"], ["suspended", "Suspendidas"]] as const).map(([k, l]) => (
              <button key={k} role="tab" aria-selected={filter === k} onClick={() => setFilter(k)}
                className={`rounded-xl px-3 py-1.5 transition-all ${filter === k ? "bg-surface shadow-sm" : "text-ink-2 hover:text-ink"}`}>{l}</button>
            ))}
          </div>
        </div>

        {shown.length === 0 ? (
          <div className="card border-dashed p-8 text-center text-ink-2">
            <StoreIcon size={28} className="mx-auto mb-2 text-brand" aria-hidden />
            {stores.length === 0 ? "Aún no hay tiendas registradas." : "No hay tiendas que coincidan."}
          </div>
        ) : (
          <ul className="space-y-3">
            {shown.map((s) => (
              <li key={s.id} className={`card p-4 transition-opacity ${s.active ? "" : "opacity-75"}`}>
                <div className="flex items-start gap-3">
                  <StoreAvatar name={s.name} logoUrl={s.logo_url} className="size-12 rounded-2xl text-xl" />
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2">
                      <span className="truncate font-bold">{s.name}</span>
                      {s.plan === "pro" && <span className="badge badge-brand pop">Pro{s.plan_until ? ` hasta ${fmt(s.plan_until)}` : ""}</span>}
                      {!s.active && <span className="badge badge-red pop">Suspendida</span>}
                    </p>
                    <p className="truncate text-sm text-ink-2">{s.owner_email} · +{s.whatsapp}</p>
                    <a href={`/${s.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-brand-ink hover:underline">
                      /{s.slug} <ExternalLink size={12} aria-hidden />
                    </a>
                    <span className="text-sm text-ink-3"> · desde {fmt(s.created_at)}</span>
                  </div>
                  <div className="hidden shrink-0 text-right sm:block">
                    <p className="display text-xl font-extrabold">{formatBs(s.sales_total)}</p>
                    <p className="text-xs text-ink-2">{s.orders_count} pedidos · {s.products_count} productos</p>
                  </div>
                </div>
                <p className="mt-2 text-xs text-ink-2 sm:hidden">{formatBs(s.sales_total)} · {s.orders_count} pedidos · {s.products_count} productos</p>

                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                  <label className="flex items-center gap-2 text-sm font-semibold">
                    Plan
                    <select value={s.plan} disabled={busyId === s.id}
                      onChange={(e) => setStore(s, e.target.value as "free" | "pro", s.active, `“${s.name}” ahora tiene plan ${e.target.value === "pro" ? "Pro" : "Gratis"}.`)}
                      className="input !min-h-9 !w-auto !py-1 text-sm">
                      <option value="free">Gratis</option>
                      <option value="pro">Pro</option>
                    </select>
                  </label>
                  <button disabled={busyId === s.id} onClick={() => toggleActive(s)} className={`btn btn-sm ml-auto ${s.active ? "btn-soft" : "btn-primary"}`}>
                    {s.active ? "Suspender" : "Reactivar"}
                  </button>
                  <button disabled={busyId === s.id} onClick={() => remove(s)} className="btn btn-danger btn-sm" aria-label={`Eliminar ${s.name}`}>
                    <Trash2 size={15} aria-hidden /> Eliminar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="card p-4">
      <p className="text-sm font-semibold text-ink-2">{label}</p>
      <p className="display text-3xl font-extrabold">{value}</p>
      <p className="text-xs text-ink-3">{sub}</p>
    </div>
  );
}
