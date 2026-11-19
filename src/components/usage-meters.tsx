import Link from "next/link";
import { ArrowRight, Infinity as InfinityIcon } from "lucide-react";
import type { PlanUsage } from "@/lib/types";

function Meter({ label, used, max }: { label: string; used: number; max: number | null }) {
  if (max === null) {
    return (
      <div>
        <p className="flex items-center justify-between text-sm font-semibold"><span>{label}</span><span className="inline-flex items-center gap-1 text-green-ink"><InfinityIcon size={16} aria-hidden /> Sin límite</span></p>
      </div>
    );
  }
  const pct = Math.min(100, Math.round((used / max) * 100));
  const tone = pct >= 100 ? "bg-red" : pct >= 80 ? "bg-amber" : "bg-brand";
  return (
    <div>
      <p className="flex items-center justify-between text-sm font-semibold">
        <span>{label}</span>
        <span className={`tnum ${pct >= 100 ? "text-red-ink" : pct >= 80 ? "text-amber-ink" : "text-ink-2"}`}>{used} de {max}</span>
      </p>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={used} aria-valuemin={0} aria-valuemax={max} aria-label={label}>
        <div className={`h-full rounded-full transition-[width] duration-700 ease-out ${tone}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/** Medidores del plan. `compact` los muestra con aviso solo cuando se acerca el límite. */
export function UsageMeters({ usage, compact = false }: { usage: PlanUsage; compact?: boolean }) {
  const pctP = usage.max_products ? usage.products_count / usage.max_products : 0;
  const pctO = usage.max_orders_month ? usage.orders_month / usage.max_orders_month : 0;
  const near = Math.max(pctP, pctO) >= 0.8;
  const full = Math.max(pctP, pctO) >= 1;

  if (compact && usage.plan === "pro") return null;

  return (
    <section className={`card p-4 ${full ? "border-red/40" : near ? "border-amber/50" : ""}`} aria-label="Uso de tu plan">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="display text-lg font-extrabold">Tu plan {usage.plan === "pro" ? "Pro" : "Gratis"}</h2>
        {usage.plan === "free" && (
          <Link href="/panel/plan" className="btn btn-primary btn-sm">Pasar a Pro <ArrowRight size={15} aria-hidden /></Link>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Meter label="Productos" used={usage.products_count} max={usage.max_products} />
        <Meter label="Pedidos este mes" used={usage.orders_month} max={usage.max_orders_month} />
      </div>
      {full ? (
        <p role="alert" className="mt-3 rounded-xl bg-red-soft px-3 py-2 text-sm font-medium text-red-ink">
          Llegaste al límite de tu plan gratis. Pasa a Pro para seguir vendiendo sin límites.
        </p>
      ) : near ? (
        <p className="mt-3 rounded-xl bg-amber-soft px-3 py-2 text-sm font-medium text-amber-ink">
          Te estás acercando al límite de tu plan gratis. Con Pro no tendrás topes.
        </p>
      ) : null}
    </section>
  );
}
