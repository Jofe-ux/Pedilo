"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, ExternalLink, Loader2, X } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/browser";
import { formatBs } from "@/lib/format";
import { useConfirm } from "@/components/confirm";

export type PaymentRow = {
  id: string;
  status: "pending" | "approved" | "rejected";
  admin_note: string | null;
  created_at: string;
  reviewed_at: string | null;
  receipt_url: string;
  amount: number | null;
  store: { name: string; slug: string; whatsapp: string } | null;
};

const fmt = (iso: string) => new Date(iso).toLocaleString("es-BO", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/La_Paz" });

export function PaymentsList({ rows, price, days }: { rows: PaymentRow[]; price: number; days: number }) {
  const router = useRouter();
  const confirm = useConfirm();
  const [busyId, setBusyId] = useState<string | null>(null);
  const pending = rows.filter((r) => r.status === "pending");
  const done = rows.filter((r) => r.status !== "pending");

  async function review(r: PaymentRow, approve: boolean) {
    const res = approve
      ? await confirm({
          title: `¿Aprobar el pago de “${r.store?.name}”?`,
          description: `Se activará el plan Pro por ${days} días. Verifica en tu banco que el monto y la fecha coincidan.`,
          tone: "primary", confirmLabel: "Aprobar y activar Pro",
        })
      : await confirm({
          title: "¿Rechazar este comprobante?",
          description: "El vendedor verá el motivo y podrá enviar otro comprobante.",
          tone: "danger", confirmLabel: "Rechazar pago",
          input: { label: "Motivo", placeholder: "Ej. El monto no coincide", defaultValue: "El comprobante no se ve claro", required: true },
        });
    if (!res.ok) return;
    const note: string | null = approve ? null : res.value;

    setBusyId(r.id);
    const { error } = await getBrowserClient().rpc("admin_review_subscription", { p_request_id: r.id, p_approve: approve, p_note: note });
    setBusyId(null);
    if (error) return toast.error(error.message.includes("ya fue revisada") ? "Esta solicitud ya fue revisada." : "No se pudo guardar.");
    toast.success(approve ? `Pro activado para “${r.store?.name}”.` : "Pago rechazado.");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="display text-4xl font-extrabold">Pagos</h1>
        <p className="text-ink-2">Comprobantes de vendedores que quieren pasar a Pro ({formatBs(price)} por {days} días).</p>
      </div>

      <section aria-labelledby="pend">
        <h2 id="pend" className="display mb-3 text-xl font-extrabold">Por revisar ({pending.length})</h2>
        {pending.length === 0 ? (
          <p className="card border-dashed p-6 text-center text-ink-2">No hay pagos pendientes por revisar.</p>
        ) : (
          <ul className="space-y-3">
            {pending.map((r) => (
              <li key={r.id} className="card flex flex-col gap-4 p-4 sm:flex-row">
                <a href={r.receipt_url} target="_blank" rel="noreferrer" className="group relative block shrink-0" aria-label="Abrir comprobante en grande">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={r.receipt_url} alt={`Comprobante de ${r.store?.name ?? "tienda"}`} className="h-48 w-full rounded-2xl border border-line object-cover sm:w-40" />
                  <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-lg bg-ink/85 px-2 py-1 text-xs font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100"><ExternalLink size={12} aria-hidden /> Ampliar</span>
                </a>
                <div className="flex min-w-0 flex-1 flex-col">
                  <p className="display text-xl font-extrabold">{r.store?.name ?? "Tienda eliminada"}</p>
                  <p className="text-sm text-ink-2">Enviado el {fmt(r.created_at)} · {r.amount !== null ? formatBs(r.amount) : "—"} · +{r.store?.whatsapp}</p>
                  <p className="mt-2 text-sm text-ink-2">Verifica en tu banco que el monto y la fecha coincidan antes de aprobar.</p>
                  <div className="mt-auto flex flex-wrap gap-2 pt-3">
                    <button onClick={() => review(r, true)} disabled={busyId === r.id} className="btn btn-primary">
                      {busyId === r.id ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Check size={16} aria-hidden />} Aprobar y activar Pro
                    </button>
                    <button onClick={() => review(r, false)} disabled={busyId === r.id} className="btn btn-danger"><X size={16} aria-hidden /> Rechazar</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {done.length > 0 && (
        <section aria-labelledby="hist">
          <h2 id="hist" className="display mb-3 text-xl font-extrabold">Historial</h2>
          <ul className="card divide-y divide-line">
            {done.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                <span className="min-w-0"><b>{r.store?.name ?? "Tienda eliminada"}</b> <span className="text-ink-2">· {fmt(r.created_at)}</span>{r.admin_note && <span className="block text-ink-2">Nota: {r.admin_note}</span>}</span>
                {r.status === "approved" ? <span className="badge badge-green"><Check size={12} aria-hidden /> Aprobado</span> : <span className="badge badge-red"><X size={12} aria-hidden /> Rechazado</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
