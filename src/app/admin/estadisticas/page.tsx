import Link from "next/link";
import { BarChart } from "@/components/bar-chart";
import { formatBs } from "@/lib/format";
import { getDynamicClient } from "@/lib/supabase/server";

export const instant = false;

const RANGES = [7, 14, 30] as const;

type DayRow = { day: string; orders: number | string; sales: number | string; new_stores: number | string };

export default async function AdminStatsPage(props: PageProps<"/admin/estadisticas">) {
  const sp = await props.searchParams;
  const requested = Number(Array.isArray(sp.dias) ? sp.dias[0] : sp.dias);
  const days = (RANGES as readonly number[]).includes(requested) ? requested : 30;

  const supabase = await getDynamicClient();
  const { data, error } = await supabase.rpc("admin_daily_stats", { p_days: days });
  if (error) return <p role="alert" className="card bg-red-soft p-5 text-red-ink">No se pudo cargar: {error.message}. ¿Ejecutaste la migración 0003?</p>;

  const rows = ((data ?? []) as DayRow[]).map((r) => ({ day: r.day, orders: Number(r.orders), sales: Number(r.sales), stores: Number(r.new_stores) }));
  const label = (d: string) => new Date(`${d}T12:00:00-04:00`).toLocaleDateString("es-BO", { weekday: "short", day: "numeric", month: "short", timeZone: "America/La_Paz" });
  const short = (d: string) => `${Number(d.slice(8, 10))}/${d.slice(5, 7)}`;
  const mk = (pick: (r: (typeof rows)[number]) => number) => rows.map((r) => ({ label: label(r.day), short: short(r.day), value: pick(r) }));

  const sum = (f: (r: (typeof rows)[number]) => number) => rows.reduce((s, r) => s + f(r), 0);
  const sales = sum((r) => r.sales), orders = sum((r) => r.orders), stores = sum((r) => r.stores);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="display text-4xl font-extrabold">Estadísticas</h1>
          <p className="text-ink-2">Toda la plataforma, últimos {days} días.</p>
        </div>
        <nav aria-label="Rango de días" className="flex gap-1 rounded-2xl bg-line p-1 text-sm font-semibold">
          {RANGES.map((r) => (
            <Link key={r} href={`/admin/estadisticas?dias=${r}`} aria-current={r === days ? "page" : undefined}
              className={`rounded-xl px-3.5 py-1.5 transition-all ${r === days ? "bg-surface shadow-sm" : "text-ink-2 hover:text-ink"}`}>{r} días</Link>
          ))}
        </nav>
      </div>

      <section className="grid grid-cols-3 gap-3" aria-label="Resumen">
        <Kpi label="Ventas" value={formatBs(sales)} />
        <Kpi label="Pedidos" value={String(orders)} />
        <Kpi label="Tiendas nuevas" value={String(stores)} />
      </section>

      <section className="card p-5">
        <h2 className="display mb-4 text-xl font-extrabold">Ventas por día</h2>
        <BarChart data={mk((r) => r.sales)} format={formatBs} label="Ventas por día de la plataforma" />
      </section>
      <div className="grid gap-4 md:grid-cols-2">
        <section className="card p-5">
          <h2 className="display mb-4 text-xl font-extrabold">Pedidos por día</h2>
          <BarChart data={mk((r) => r.orders)} tone="bg-green" label="Pedidos por día" />
        </section>
        <section className="card p-5">
          <h2 className="display mb-4 text-xl font-extrabold">Tiendas nuevas por día</h2>
          <BarChart data={mk((r) => r.stores)} tone="bg-ink" label="Tiendas nuevas por día" />
        </section>
      </div>
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-4">
      <p className="text-sm font-semibold text-ink-2">{label}</p>
      <p className="display truncate text-2xl font-extrabold sm:text-3xl">{value}</p>
    </div>
  );
}
