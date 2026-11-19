"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/browser";
import { DAYS, type DayKey, type Hours } from "@/lib/hours";
import type { OwnStore } from "@/lib/panel";
import { PushToggle } from "./push-toggle";

type DayState = { on: boolean; open: string; close: string };

const switchCls =
  "relative h-7 w-12 shrink-0 cursor-pointer appearance-none rounded-full bg-line-strong transition-colors before:absolute before:left-0.5 before:top-0.5 before:size-6 before:rounded-full before:bg-white before:shadow before:transition-transform before:content-[''] checked:bg-brand checked:before:translate-x-5";

export function StoreSettings({ store }: { store: OwnStore }) {
  const router = useRouter();
  const [accepting, setAccepting] = useState(store.accepting_orders);
  const [useHours, setUseHours] = useState(store.hours !== null);
  const [days, setDays] = useState<Record<DayKey, DayState>>(() =>
    Object.fromEntries(
      DAYS.map(([k]) => {
        const h = store.hours?.[k];
        return [k, { on: store.hours ? !!h : k !== "sun", open: h?.open ?? "08:00", close: h?.close ?? "18:00" }];
      }),
    ) as Record<DayKey, DayState>,
  );
  const [pickup, setPickup] = useState(store.pickup_enabled);
  const [delivery, setDelivery] = useState(store.delivery_enabled);
  const [fee, setFee] = useState(String(store.delivery_fee ?? 0));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setDay = (k: DayKey, patch: Partial<DayState>) => setDays((d) => ({ ...d, [k]: { ...d[k], ...patch } }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!pickup && !delivery) return setError("Activa al menos una forma de entrega: recojo o envío.");
    const feeN = Number(fee.replace(",", ".") || 0);
    if (delivery && (!Number.isFinite(feeN) || feeN < 0)) return setError("El costo de envío no es válido.");

    let hours: Hours | null = null;
    if (useHours) {
      hours = {};
      for (const [k, label] of DAYS) {
        const d = days[k];
        if (!d.on) continue;
        if (d.open >= d.close) return setError(`${label}: la hora de apertura debe ser antes del cierre.`);
        hours[k] = { open: d.open, close: d.close };
      }
    }

    setBusy(true);
    const { error } = await getBrowserClient().from("stores").update({
      accepting_orders: accepting, hours, pickup_enabled: pickup, delivery_enabled: delivery, delivery_fee: delivery ? feeN : 0,
    }).eq("id", store.id);
    setBusy(false);
    if (error) return setError("No se pudo guardar. Intenta de nuevo.");
    toast.success("Horario y entregas guardados.");
    router.refresh();
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <fieldset className="space-y-3">
        <legend className="display text-xl font-extrabold">Recibir pedidos</legend>
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-bg px-4 py-3.5">
          <span>
            <span className="block font-semibold">Estoy recibiendo pedidos</span>
            <span className="block text-sm text-ink-2">Apágalo para pausar la tienda (vacaciones, se acabó todo).</span>
          </span>
          <input type="checkbox" role="switch" checked={accepting} onChange={(e) => setAccepting(e.target.checked)} className={switchCls} />
        </label>
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-bg px-4 py-3.5">
          <span>
            <span className="block font-semibold">Usar horario de atención</span>
            <span className="block text-sm text-ink-2">Fuera de horario la tienda muestra “Cerrado” y no recibe pedidos.</span>
          </span>
          <input type="checkbox" role="switch" checked={useHours} onChange={(e) => setUseHours(e.target.checked)} className={switchCls} />
        </label>

        {useHours && (
          <ul className="divide-y divide-line rounded-2xl border border-line">
            {DAYS.map(([k, label]) => {
              const d = days[k];
              return (
                <li key={k} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
                  <label className="flex w-32 cursor-pointer items-center gap-2.5 font-semibold">
                    <input type="checkbox" checked={d.on} onChange={(e) => setDay(k, { on: e.target.checked })} className="size-5 accent-[var(--brand)]" />
                    {label}
                  </label>
                  {d.on ? (
                    <span className="flex items-center gap-2 text-sm">
                      <input type="time" value={d.open} onChange={(e) => setDay(k, { open: e.target.value })} aria-label={`${label}: abre`} className="input !min-h-10 !w-auto !py-1" />
                      <span aria-hidden>a</span>
                      <input type="time" value={d.close} onChange={(e) => setDay(k, { close: e.target.value })} aria-label={`${label}: cierra`} className="input !min-h-10 !w-auto !py-1" />
                    </span>
                  ) : <span className="text-sm text-ink-3">Cerrado</span>}
                </li>
              );
            })}
          </ul>
        )}
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="display text-xl font-extrabold">Entrega</legend>
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-bg px-4 py-3.5">
          <span className="font-semibold">Recojo en el local</span>
          <input type="checkbox" role="switch" checked={pickup} onChange={(e) => setPickup(e.target.checked)} className={switchCls} />
        </label>
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-bg px-4 py-3.5">
          <span className="font-semibold">Envío a domicilio</span>
          <input type="checkbox" role="switch" checked={delivery} onChange={(e) => setDelivery(e.target.checked)} className={switchCls} />
        </label>
        {delivery && (
          <div>
            <label htmlFor="fee" className="label">Costo del envío</label>
            <div className="relative max-w-xs">
              <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 flex w-14 items-center justify-center rounded-l-[0.875rem] border-r border-line-strong bg-bg text-sm font-bold text-ink-2">Bs</span>
              <input id="fee" value={fee} onChange={(e) => setFee(e.target.value)} inputMode="decimal" className="input display pl-[4.25rem] text-xl font-bold" />
            </div>
            <p className="hint">Se suma al total del pedido. Pon 0 si el envío es gratis.</p>
          </div>
        )}
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="display text-xl font-extrabold">Avisos</legend>
        <PushToggle variant="row" storeId={store.id} />
      </fieldset>

      {error && <p role="alert" className="rounded-2xl bg-red-soft px-4 py-3 text-sm font-medium text-red-ink">{error}</p>}
      <button disabled={busy} className="btn btn-primary w-full !min-h-12 text-base sm:w-auto">
        {busy && <Loader2 size={18} className="animate-spin" aria-hidden />}
        {busy ? "Guardando…" : "Guardar horario y entregas"}
      </button>
    </form>
  );
}
