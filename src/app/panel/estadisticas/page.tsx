import Link from "next/link";
import { BarChart } from "@/components/bar-chart";
import { dayRange, getContext, lastDays, laPazDate } from "@/lib/panel";
import { formatBs } from "@/lib/format";

export const instant = false;

const RANGES = [7, 14, 30] as const;

export default async function StatsPage(props: PageProps<"/panel/estadisticas">) {
  const sp = await props.searchParams;
  const requested = Number(Array.isArray(sp.dias) ? sp.dias[0] : sp.dias);
  const days = (RANGES as readonly number[]).includes(requested) ? requested : 14;

  const { supabase, store } = await getContext();
  if (!store) return null;

  const list = lastDays(days);
  const since = dayRange(list[0]).start;

  const [{ data: orders }, { data: items }] = await Promise.all([
    supabase
      .from("orders")
      .select("total, paid, delivery_type, created_at")
      .eq("store_id", store.id)
      .neq("status", "cancelled")
      .gte("created_at", since)
      .limit(5000),
    supabase
      .from("order_items")
      .select("name, quantity, unit_price, orders!inner(store_id, status, created_at)")
      .eq("orders.store_id", store.id)
      .neq("orders.status", "cancelled")
      .gte("orders.created_at", since)
      .limit(10000),
  ]);

  const sales = new Map(list.map((d) => [d, 0]));
  const count = new Map(list.map((d) => [d, 0]));
  let total = 0, paid = 0, delivery = 0;
  for (const o of orders ?? []) {
    const d = laPazDate(o.created_at);
    const t = Number(o.total);
    sales.set(d, (sales.get(d) ?? 0) + t);
    count.set(d, (count.get(d) ?? 0) + 1);
    total += t;
    if (o.paid) paid += t;
    if (o.delivery_type === "delivery") delivery += 1;
  }
  const n = orders?.length ?? 0;

  const label = (d: string) => new Date(`${d}T12:00:00-04:00`).toLocaleDateString("es-BO", { weekday: "short", day: "numeric", month: "short", timeZone: "America/La_Paz" });
  const short = (d: string) => `${Number(d.slice(8))}/${d.slice(5, 7)}`;
  const salesData = list.map((d) => ({ label: label(d), short: short(d), value: sales.get(d) ?? 0 }));
  const countData = list.map((d) => ({ label: label(d), short: short(d), value: count.get(d) ?? 0 }));

  const prod = new Map<string, { qty: number; revenue: number }>();
  for (const it of items ?? []) {
    const cur = prod.get(it.name) ?? { qty: 0, revenue: 0 };
    cur.qty += it.quantity;
    cur.revenue += it.quantity * Number(it.unit_price);
    prod.set(it.name, cur);
  }
  const top = [...prod.entries()].sort((a, b) => b[1].qty - a[1].qty).slice(0, 5);
  const topMax = top[0]?.[1].qty ?? 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="display text-4xl font-extrabold">Estadísticas</h1>
          <p className="text-ink-2">Cómo te va en los últimos {days} días.</p>
        </div>
        <nav aria-label="Rango de días" className="flex gap-1 rounded-2xl bg-line p-1 text-sm font-semibold">
          {RANGES.map((r) => (
            <Link key={r} href={`/panel/estadisticas?dias=${r}`} aria-current={r === days ? "page" : undefined}
              className={`rounded-xl px-3.5 py-1.5 transition-all ${r === days ? "bg-surface shadow-sm" : "text-ink-2 hover:text-ink"}`}>{r} días</Link>
          ))}
        </nav>
      </div>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-4" aria-label="Resumen">
        <Kpi label="Ventas" value={formatBs(total)} />
        <Kpi label="Pedidos" value={String(n)} />
        <Kpi label="Ticket promedio" value={n ? formatBs(total / n) : "—"} />
        <Kpi label="Cobrado" value={total ? `${Math.round((paid / total) * 100)}%` : "—"} hint={formatBs(paid)} />
      </section>

      <section className="card p-5">
        <h2 className="display text-xl font-extrabold">Ventas por día</h2>
        <p className="mb-4 text-sm text-ink-2">Pasa el cursor o toca una barra para ver el monto.</p>
        <BarChart data={salesData} format={formatBs} label="Ventas por día" />
      </section>

      <section className="card p-5">
        <h2 className="display text-xl font-extrabold">Pedidos por día</h2>
        <div className="mt-4"><BarChart data={countData} tone="bg-green" label="Pedidos por día" /></div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="card p-5">
          <h2 className="display text-xl font-extrabold">Lo más vendido</h2>
          {top.length === 0 ? <p className="mt-2 text-ink-2">Aún no hay ventas en este período.</p> : (
            <ol className="mt-3 space-y-3">
              {top.map(([name, v], i) => (
                <li key={name}>
                  <p className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="truncate font-semibold">{i + 1}. {name}</span>
                    <span className="tnum shrink-0 text-ink-2">{v.qty} u · {formatBs(v.revenue)}</span>
                  </p>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-brand" style={{ width: `${(v.qty / topMax) * 100}%` }} /></div>
                </li>
              ))}
            </ol>
          )}
        </section>
        <section className="card p-5">
          <h2 className="display text-xl font-extrabold">Cómo te compran</h2>
          {n === 0 ? <p className="mt-2 text-ink-2">Aún no hay pedidos en este período.</p> : (
            <div className="mt-3 space-y-3 text-sm">
              <Split label="Recojo en local" value={n - delivery} total={n} tone="bg-brand" />
              <Split label="Envío a domicilio" value={delivery} total={n} tone="bg-lime" />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function Kpi({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="card p-4">
      <p className="text-sm font-semibold text-ink-2">{label}</p>
      <p className="display text-2xl font-extrabold sm:text-3xl">{value}</p>
      {hint && <p className="text-xs text-ink-3">{hint}</p>}
    </div>
  );
}

function Split({ label, value, total, tone }: { label: string; value: number; total: number; tone: string }) {
  const pct = Math.round((value / total) * 100);
  return (
    <div>
      <p className="flex justify-between font-semibold"><span>{label}</span><span className="tnum text-ink-2">{value} · {pct}%</span></p>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-line"><div className={`h-full rounded-full ${tone}`} style={{ width: `${pct}%` }} /></div>
    </div>
  );
}
