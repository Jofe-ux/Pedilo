"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, Clock, Crown, Infinity as InfinityIcon, Loader2, X } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/browser";
import { uploadImage } from "@/lib/upload";
import { formatBs } from "@/lib/format";
import type { PlanUsage } from "@/lib/types";
import { UsageMeters } from "@/components/usage-meters";
import { ImagePicker } from "./image-picker";

export type SubRequest = {
  id: string;
  status: "pending" | "approved" | "rejected";
  admin_note: string | null;
  created_at: string;
  receipt_url: string;
};

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("es-BO", { day: "numeric", month: "short", year: "numeric", timeZone: "America/La_Paz" });

type PlanLimits = { products: number | null; orders: number | null };

export function PlanView({
  storeId, plan, planUntil, usage, price, days, qrUrl, requests, limits,
}: {
  storeId: string; plan: "free" | "pro"; planUntil: string | null; usage: PlanUsage | null;
  price: number; days: number; qrUrl: string | null; requests: SubRequest[];
  limits: { free: PlanLimits; pro: PlanLimits };
}) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const pending = requests.find((r) => r.status === "pending");
  const last = requests[0];

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return toast.error("Sube primero la captura de tu comprobante.");
    setBusy(true);
    try {
      const { data: { user } } = await getBrowserClient().auth.getUser();
      if (!user) throw new Error("Sesión vencida");
      const receipt_url = await uploadImage(file, user.id, 1280);
      const { error } = await getBrowserClient().from("subscription_requests").insert({ store_id: storeId, receipt_url, amount: price });
      if (error) throw error;
      toast.success("Comprobante enviado. Lo revisaremos y activaremos tu plan.");
      setFile(null);
      router.refresh();
    } catch {
      toast.error("No se pudo enviar el comprobante. Intenta de nuevo.");
    }
    setBusy(false);
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="display text-4xl font-extrabold">Tu plan</h1>
        <p className="text-ink-2">
          {plan === "pro"
            ? <>Plan <b>Pro</b> activo{planUntil ? ` hasta el ${fmtDate(planUntil)}` : " sin vencimiento"}.</>
            : "Estás en el plan Gratis. Pasa a Pro para vender sin topes."}
        </p>
      </div>

      {usage && <UsageMeters usage={usage} />}

      <section className="grid gap-3 sm:grid-cols-2" aria-label="Comparar planes">
        <div className={`card p-5 ${plan === "free" ? "border-brand" : ""}`}>
          <p className="display text-xl font-extrabold">Gratis</p>
          <p className="display text-3xl font-extrabold">Bs 0</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-green" aria-hidden /> {limits.free.products === null ? "Productos sin límite" : `Hasta ${limits.free.products} productos`}</li>
            <li className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-green" aria-hidden /> {limits.free.orders === null ? "Pedidos sin límite" : `Hasta ${limits.free.orders} pedidos al mes`}</li>
            <li className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-green" aria-hidden /> Tienda, QR de cobro, cupones y estadísticas</li>
          </ul>
        </div>
        <div className={`card relative overflow-hidden p-5 ${plan === "pro" ? "border-brand" : "border-brand/40"}`}>
          <p className="display flex items-center gap-2 text-xl font-extrabold"><Crown size={18} className="text-brand" aria-hidden /> Pro</p>
          <p className="display text-3xl font-extrabold">{formatBs(price)}<span className="text-base font-semibold text-ink-2"> / {days} días</span></p>
          <ul className="mt-3 space-y-2 text-sm">
            <li className="flex gap-2"><InfinityIcon size={16} className="mt-0.5 shrink-0 text-brand" aria-hidden /> {limits.pro.products === null ? "Productos sin límite" : `Hasta ${limits.pro.products} productos`}</li>
            <li className="flex gap-2"><InfinityIcon size={16} className="mt-0.5 shrink-0 text-brand" aria-hidden /> {limits.pro.orders === null ? "Pedidos sin límite cada mes" : `Hasta ${limits.pro.orders} pedidos al mes`}</li>
            <li className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-green" aria-hidden /> Todo lo del plan Gratis</li>
          </ul>
        </div>
      </section>

      {pending ? (
        <section className="card flex items-start gap-3 border-amber/50 bg-amber-soft p-5" role="status">
          <Clock size={22} className="mt-0.5 shrink-0 text-amber-ink" aria-hidden />
          <div>
            <p className="font-bold text-amber-ink">Tu pago está en revisión</p>
            <p className="text-sm text-amber-ink">Lo enviaste el {fmtDate(pending.created_at)}. Cuando lo aprobemos, tu plan Pro se activa solo.</p>
          </div>
        </section>
      ) : (
        <section className="card space-y-4 p-5">
          <h2 className="display text-2xl font-extrabold">{plan === "pro" ? "Renovar tu plan Pro" : "Pasar a Pro"}</h2>
          {last?.status === "rejected" && (
            <p role="alert" className="rounded-2xl bg-red-soft px-4 py-3 text-sm font-medium text-red-ink">
              Tu último comprobante no fue aprobado{last.admin_note ? `: ${last.admin_note}` : "."} Puedes volver a enviarlo.
            </p>
          )}
          <ol className="space-y-4">
            <li className="flex gap-3">
              <span className="display flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-soft font-extrabold text-brand-ink">1</span>
              <div className="min-w-0">
                <p className="font-semibold">Paga {formatBs(price)} con este QR</p>
                {qrUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={qrUrl} alt="QR para pagar el plan Pro" className="mt-2 w-52 rounded-2xl border border-line bg-white p-2" />
                ) : (
                  <p className="mt-1 rounded-xl bg-bg px-3 py-2 text-sm text-ink-2">Todavía no hay un QR de pago configurado. Escríbenos para coordinar tu pago.</p>
                )}
              </div>
            </li>
            <li className="flex gap-3">
              <span className="display flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-soft font-extrabold text-brand-ink">2</span>
              <form onSubmit={send} className="min-w-0 flex-1 space-y-3">
                <ImagePicker label="Sube la captura de tu comprobante" hint="Debe verse el monto y la fecha." currentUrl={null} file={file} onChange={setFile} />
                <button disabled={busy || !file || !qrUrl} className="btn btn-primary">
                  {busy && <Loader2 size={18} className="animate-spin" aria-hidden />} Enviar comprobante
                </button>
              </form>
            </li>
          </ol>
        </section>
      )}

      {requests.length > 0 && (
        <section aria-labelledby="hist">
          <h2 id="hist" className="display mb-2 text-xl font-extrabold">Tus pagos</h2>
          <ul className="card divide-y divide-line">
            {requests.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <span className="font-semibold">{fmtDate(r.created_at)}</span>
                {r.status === "approved" ? <span className="badge badge-green"><Check size={12} aria-hidden /> Aprobado</span>
                  : r.status === "rejected" ? <span className="badge badge-red"><X size={12} aria-hidden /> Rechazado</span>
                  : <span className="badge badge-amber">En revisión</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
