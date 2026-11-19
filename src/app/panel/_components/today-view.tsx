"use client";

import { useEffect, useOptimistic, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BarChart3, BookCheck, Check, ChevronRight, Clock, Loader2, MapPin, Send, Share2, Tag, Truck, X } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/browser";
import { formatBs } from "@/lib/format";
import { Money } from "@/components/money";
import { useConfirm } from "@/components/confirm";
import { UsageMeters } from "@/components/usage-meters";
import type { PlanUsage } from "@/lib/types";
import { PushToggle } from "./push-toggle";

export type OrderRow = {
  id: string;
  number: number;
  customer_name: string;
  customer_phone: string | null;
  note: string | null;
  total: number;
  status: "pending" | "delivered" | "cancelled";
  paid: boolean;
  created_at: string;
  delivery_type: "pickup" | "delivery";
  delivery_address: string | null;
  delivery_fee: number;
  discount: number;
  coupon_code: string | null;
  order_items: { name: string; quantity: number; unit_price: number }[];
};

export type Closing = {
  day: string;
  orders_count: number;
  total_sales: number;
  total_paid: number;
  total_pending: number;
};

type Filter = "all" | "unpaid" | "paid";
type Patch = Partial<Pick<OrderRow, "paid" | "status">>;

export function TodayView({
  storeName, whatsapp, storeId, day, productCount, hasQr, usage, orders, closings,
}: {
  storeName: string; whatsapp: string; storeId: string; day: string;
  productCount: number; hasQr: boolean; usage: PlanUsage | null; orders: OrderRow[]; closings: Closing[];
}) {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>("all");
  const [closing, startClosing] = useTransition();
  const [, startUpdate] = useTransition();

  // Aviso en vivo: cuando entra un pedido nuevo, suena, avisa y se actualiza la lista.
  useEffect(() => {
    const supabase = getBrowserClient();
    const channel = supabase
      .channel(`orders-${storeId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "orders", filter: `store_id=eq.${storeId}` }, (payload) => {
        const o = payload.new as { number?: number; customer_name?: string };
        toast.success(`Nuevo pedido #${o.number ?? ""} de ${o.customer_name ?? "un cliente"}`, { duration: 8000 });
        try {
          const ctx = new AudioContext();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.frequency.value = 880;
          gain.gain.setValueAtTime(0.15, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
          osc.connect(gain).connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 0.4);
        } catch { /* el navegador puede bloquear el sonido hasta que haya interacción */ }
        router.refresh();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [storeId, router]);

  // Cambios inmediatos en pantalla; si falla el guardado, vuelven solos.
  const [view, applyPatch] = useOptimistic(orders, (state, p: { id: string; patch: Patch }) =>
    state.map((o) => (o.id === p.id ? { ...o, ...p.patch } : o)),
  );

  const valid = view.filter((o) => o.status !== "cancelled");
  const sales = valid.reduce((s, o) => s + o.total, 0);
  const paid = valid.filter((o) => o.paid).reduce((s, o) => s + o.total, 0);
  const pending = sales - paid;
  const pct = sales > 0 ? Math.round((paid / sales) * 100) : 0;

  const shown = view.filter((o) => (filter === "unpaid" ? !o.paid && o.status !== "cancelled" : filter === "paid" ? o.paid : true));
  const closedToday = closings.some((c) => c.day === day);

  function update(id: string, patch: Patch, okMsg: string) {
    startUpdate(async () => {
      applyPatch({ id, patch });
      const { error } = await getBrowserClient().from("orders").update(patch).eq("id", id);
      if (error) toast.error("No se pudo guardar. Revisa tu conexión.");
      else toast.success(okMsg);
      router.refresh();
    });
  }

  function closeDay() {
    startClosing(async () => {
      const { error } = await getBrowserClient().rpc("close_day", { p_store_id: storeId, p_day: day });
      if (error) toast.error("No se pudo cerrar el día. Intenta de nuevo.");
      else toast.success("Día cerrado y guardado en tu libro de ventas.");
      router.refresh();
    });
  }

  const summaryText = [
    `*Cierre ${day} — ${storeName}*`,
    `Pedidos: ${valid.length}`,
    `Ventas: ${formatBs(sales)}`,
    `Cobrado: ${formatBs(paid)}`,
    `Por cobrar: ${formatBs(pending)}`,
  ].join("\n");

  const steps = [
    { done: productCount > 0, title: "Agrega tus productos", text: "Con foto y precio.", href: "/panel/productos", cta: "Agregar" },
    { done: hasQr, title: "Sube el QR de tu banco", text: "Para que tus clientes te paguen.", href: "/panel/tienda", cta: "Subir QR" },
    { done: orders.length > 0 || closings.length > 0, title: "Comparte tu link", text: "En tu estado de WhatsApp o Facebook.", href: "/panel/tienda", cta: "Ver link" },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  const allDone = doneCount === steps.length;

  const checklist = allDone ? null : (
    <section className="card rise p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="display text-xl font-bold">Empieza aquí</h2>
          <p className="text-sm text-ink-2">Tres pasos y tu tienda está lista para vender.</p>
        </div>
        <span className="badge badge-brand">{doneCount} de {steps.length}</span>
      </div>
      <ul className="mt-3 divide-y divide-line">
        {steps.map((s, i) => (
          <li key={s.title} className="flex items-center gap-3 py-3">
            <span className={`display flex size-9 shrink-0 items-center justify-center rounded-full text-base font-bold transition-colors ${s.done ? "bg-green text-white" : "bg-brand-soft text-brand-ink"}`}>
              {s.done ? <Check size={18} aria-hidden /> : i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className={`font-semibold ${s.done ? "text-ink-3 line-through" : ""}`}>{s.title}</p>
              <p className="text-sm text-ink-2">{s.text}</p>
            </div>
            {!s.done && <Link href={s.href} className="btn btn-primary btn-sm">{s.cta} <ChevronRight size={16} aria-hidden /></Link>}
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <div className="space-y-6">
      {/* Saldo del día */}
      <section aria-label="Resumen de hoy" className="space-y-3">
        <div className="rise relative overflow-hidden rounded-[1.75rem] bg-ink p-5 text-white sm:p-6">
          <div aria-hidden className="pointer-events-none absolute -right-12 -top-16 size-56 rounded-full bg-brand/60 blur-3xl" />
          <p className="relative text-sm font-medium text-white/70">Ventas de hoy</p>
          <Money value={sales} className="display relative block text-5xl font-extrabold leading-tight sm:text-6xl" />
          <div className="relative mt-4">
            <div className="h-2.5 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Porcentaje cobrado">
              <div className="h-full rounded-full bg-lime transition-[width] duration-700 ease-out" style={{ width: `${pct}%` }} />
            </div>
            <p className="mt-2 text-sm text-white/70">
              {sales === 0 ? "Todavía no hay ventas hoy." : `Ya cobraste el ${pct}% de lo vendido.`}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="card rise p-4" style={{ animationDelay: "60ms" }}>
            <p className="flex items-center gap-1.5 text-sm font-semibold text-green-ink"><span className="size-2 rounded-full bg-green" />Cobrado</p>
            <Money value={paid} className="display block text-3xl font-extrabold" />
          </div>
          <div className="card rise p-4" style={{ animationDelay: "120ms" }}>
            <p className="flex items-center gap-1.5 text-sm font-semibold text-amber-ink"><span className="size-2 rounded-full bg-amber" />Por cobrar</p>
            <Money value={pending} className="display block text-3xl font-extrabold" />
          </div>
        </div>
      </section>

      {/* Tienda nueva sin pedidos: la guía va primero. Con pedidos, ellos van primero. */}
      {orders.length === 0 && checklist}

      <section aria-labelledby="pedidos">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="pedidos" className="display text-2xl font-extrabold">Pedidos de hoy</h2>
            <p className="text-sm text-ink-2">
              Marca “Pagado” al recibir el dinero y “Entregado” al enviarlo.{" "}
              <Link href="/panel/estadisticas" className="inline-flex items-center gap-1 font-semibold text-brand-ink hover:underline"><BarChart3 size={14} aria-hidden /> Ver estadísticas</Link>
            </p>
          </div>
          {orders.length > 0 && (
            <div role="tablist" aria-label="Filtrar pedidos" className="flex gap-1 rounded-2xl bg-line p-1 text-sm font-semibold">
              {([["all", "Todos"], ["unpaid", "Por cobrar"], ["paid", "Pagados"]] as const).map(([k, l]) => (
                <button key={k} role="tab" aria-selected={filter === k} onClick={() => setFilter(k)}
                  className={`rounded-xl px-3 py-1.5 transition-all ${filter === k ? "bg-surface shadow-sm" : "text-ink-2 hover:text-ink"}`}>{l}</button>
              ))}
            </div>
          )}
        </div>

        {orders.length === 0 ? (
          <div className="card border-dashed p-8 text-center">
            <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-brand-soft text-brand"><Share2 size={26} aria-hidden /></span>
            <p className="display mt-3 text-2xl font-bold">Aún no hay pedidos hoy</p>
            <p className="mx-auto mt-1 max-w-sm text-ink-2">Cuando un cliente compre desde tu link, su pedido aparecerá aquí al instante.</p>
            <Link href="/panel/tienda" className="btn btn-primary mt-5"><Share2 size={18} aria-hidden /> Compartir mi link</Link>
          </div>
        ) : shown.length === 0 ? (
          <p className="card p-5 text-center text-ink-2">No hay pedidos en este filtro.</p>
        ) : (
          <ul className="space-y-3">
            {shown.map((o, i) => (
              <li key={o.id} className="rise" style={{ animationDelay: `${Math.min(i, 6) * 50}ms` }}>
                <OrderCard order={o} onUpdate={update} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {orders.length > 0 && checklist}

      {usage && <UsageMeters usage={usage} compact />}

      <PushToggle variant="card" storeId={storeId} />

      <section className="card p-5" aria-labelledby="cierre">
        <h2 id="cierre" className="display text-2xl font-extrabold">Cerrar el día</h2>
        <p className="mb-4 mt-1 text-sm text-ink-2">
          {closedToday ? "Hoy ya está guardado. Si cambias algún pedido, ciérralo otra vez para actualizar." : "Guarda el resumen de hoy en tu libro de ventas al terminar de vender."}
        </p>
        <div className="flex flex-wrap gap-2">
          <button onClick={closeDay} disabled={closing} className="btn btn-dark">
            {closing ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <BookCheck size={18} aria-hidden />}
            {closing ? "Guardando…" : closedToday ? "Volver a cerrar" : "Cerrar día"}
          </button>
          <a href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(summaryText)}`} target="_blank" rel="noreferrer" className="btn btn-soft">
            <Send size={18} aria-hidden /> Enviar resumen a mi WhatsApp
          </a>
        </div>
      </section>

      {closings.length > 0 && (
        <section aria-labelledby="libro">
          <h2 id="libro" className="display mb-3 text-2xl font-extrabold">Libro de ventas</h2>
          <div className="card overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="bg-bg text-ink-2">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Día</th>
                  <th className="px-2 py-2.5 font-semibold">Pedidos</th>
                  <th className="px-2 py-2.5 text-right font-semibold">Ventas</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Cobrado</th>
                </tr>
              </thead>
              <tbody className="tnum">
                {closings.map((c) => (
                  <tr key={c.day} className="border-t border-line">
                    <td className="px-4 py-3 font-semibold capitalize">{formatDay(c.day)}</td>
                    <td className="px-2 py-3">{c.orders_count}</td>
                    <td className="px-2 py-3 text-right">{formatBs(c.total_sales)}</td>
                    <td className="px-4 py-3 text-right font-semibold text-green-ink">{formatBs(c.total_paid)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

function formatDay(d: string) {
  return new Date(`${d}T12:00:00-04:00`).toLocaleDateString("es-BO", { weekday: "short", day: "numeric", month: "short", timeZone: "America/La_Paz" });
}

const initials = (n: string) => n.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";

function OrderCard({ order: o, onUpdate }: { order: OrderRow; onUpdate: (id: string, p: Patch, msg: string) => void }) {
  const confirm = useConfirm();
  const void_ = o.status === "cancelled";
  const time = new Date(o.created_at).toLocaleTimeString("es-BO", { hour: "2-digit", minute: "2-digit", timeZone: "America/La_Paz" });
  return (
    <article className={`card p-4 transition-opacity ${void_ ? "opacity-60" : ""}`}>
      <div className="flex items-start gap-3">
        <span className="display flex size-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-base font-extrabold text-brand-ink">{initials(o.customer_name)}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold">{o.customer_name}</p>
          <p className="flex flex-wrap items-center gap-x-2 text-sm text-ink-2">
            <span className="inline-flex items-center gap-1"><Clock size={13} aria-hidden /> {time}</span>
            <span>Pedido #{o.number}</span>
            {o.customer_phone && <a className="underline decoration-line-strong underline-offset-2 hover:text-brand" href={`https://wa.me/${o.customer_phone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer">{o.customer_phone}</a>}
          </p>
        </div>
        <p className="display shrink-0 text-2xl font-extrabold">{formatBs(o.total)}</p>
      </div>

      <ul className="mt-3 space-y-1 rounded-2xl bg-bg px-3.5 py-3 text-sm">
        {o.order_items.map((i, idx) => (
          <li key={idx} className="flex justify-between gap-3">
            <span><span className="font-semibold">{i.quantity}×</span> {i.name}</span>
            <span className="tnum text-ink-2">{formatBs(i.unit_price * i.quantity)}</span>
          </li>
        ))}
      </ul>
      {(o.discount > 0 || o.delivery_fee > 0) && (
        <p className="mt-2 flex flex-wrap gap-x-4 text-sm text-ink-2">
          {o.discount > 0 && <span className="inline-flex items-center gap-1"><Tag size={13} aria-hidden /> Cupón {o.coupon_code}: −{formatBs(o.discount)}</span>}
          {o.delivery_fee > 0 && <span>Envío: +{formatBs(o.delivery_fee)}</span>}
        </p>
      )}
      {o.delivery_type === "delivery" && (
        <p className="mt-2 flex items-start gap-1.5 rounded-2xl bg-brand-soft px-3.5 py-2.5 text-sm font-medium text-brand-ink">
          <MapPin size={16} className="mt-0.5 shrink-0" aria-hidden /> Envío a: {o.delivery_address}
        </p>
      )}
      {o.note && <p className="mt-2 rounded-2xl bg-amber-soft px-3.5 py-2.5 text-sm text-amber-ink">Nota del cliente: {o.note}</p>}

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {void_ ? <span key="v" className="badge badge-red pop">Anulado</span>
          : o.paid ? <span key="p" className="badge badge-green pop"><Check size={12} aria-hidden /> Pagado</span>
          : <span key="u" className="badge badge-amber">Por cobrar</span>}
        {!void_ && (o.status === "delivered" ? <span className="badge badge-brand"><Truck size={12} aria-hidden /> Entregado</span> : <span className="badge badge-mute">Por entregar</span>)}
      </div>

      {!void_ && (
        <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
          <button onClick={() => onUpdate(o.id, { paid: !o.paid }, o.paid ? "Pago deshecho." : `Pedido #${o.number} marcado como pagado.`)}
            className={`btn btn-sm ${o.paid ? "btn-soft" : "btn-primary"}`}>
            <Check size={16} aria-hidden /> {o.paid ? "Deshacer pago" : "Marcar pagado"}
          </button>
          {o.status === "pending" && (
            <button onClick={() => onUpdate(o.id, { status: "delivered" }, "Marcado como entregado.")} className="btn btn-soft btn-sm">
              <Truck size={16} aria-hidden /> Entregado
            </button>
          )}
          <button onClick={async () => {
              const { ok } = await confirm({
                title: `¿Anular el pedido #${o.number}?`,
                description: "Dejará de contar en tus ventas y, si controlas stock, los productos vuelven a estar disponibles.",
                tone: "danger", confirmLabel: "Anular pedido", cancelLabel: "No, volver",
              });
              if (ok) onUpdate(o.id, { status: "cancelled" }, "Pedido anulado.");
            }}
            className="btn btn-ghost btn-sm ml-auto text-red-ink hover:!bg-red-soft">
            <X size={16} aria-hidden /> Anular
          </button>
        </div>
      )}
    </article>
  );
}
