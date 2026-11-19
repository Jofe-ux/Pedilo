import { Check, CreditCard, PauseCircle, PlayCircle, Settings, Trash2, Crown, type LucideIcon } from "lucide-react";
import { getDynamicClient } from "@/lib/supabase/server";

export const instant = false;

type Entry = {
  id: string;
  actor_email: string | null;
  action: string;
  store_label: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
};

const META: Record<string, { Icon: LucideIcon; tone: string; text: (e: Entry) => string }> = {
  plan_changed: { Icon: Crown, tone: "bg-brand-soft text-brand-ink", text: (e) => `cambió el plan de “${e.store_label}”: ${e.details?.from === "pro" ? "Pro" : "Gratis"} → ${e.details?.to === "pro" ? "Pro" : "Gratis"}` },
  store_suspended: { Icon: PauseCircle, tone: "bg-amber-soft text-amber-ink", text: (e) => `suspendió la tienda “${e.store_label}”` },
  store_reactivated: { Icon: PlayCircle, tone: "bg-green-soft text-green-ink", text: (e) => `reactivó la tienda “${e.store_label}”` },
  store_deleted: { Icon: Trash2, tone: "bg-red-soft text-red-ink", text: (e) => `eliminó la tienda “${e.store_label}”` },
  payment_approved: { Icon: Check, tone: "bg-green-soft text-green-ink", text: (e) => `aprobó el pago de “${e.store_label}” (Pro activado)` },
  payment_rejected: { Icon: CreditCard, tone: "bg-red-soft text-red-ink", text: (e) => `rechazó el pago de “${e.store_label}”${e.details?.note ? `: ${String(e.details.note)}` : ""}` },
  limits_saved: { Icon: Settings, tone: "bg-brand-soft text-brand-ink", text: (e) => `cambió los límites de los planes (Gratis: ${String(e.details?.free_products ?? "∞")} productos / ${String(e.details?.free_orders ?? "∞")} pedidos)` },
  account_changed: { Icon: Settings, tone: "bg-line text-ink-2", text: (e) => `actualizó su cuenta (${String(e.details?.what ?? "datos")})` },
  feedback_replied: { Icon: Check, tone: "bg-brand-soft text-brand-ink", text: (e) => `respondió un mensaje de “${e.store_label}”` },
  feedback_read: { Icon: Check, tone: "bg-line text-ink-2", text: (e) => `marcó como leído un mensaje de “${e.store_label}”` },
  feedback_resolved: { Icon: Check, tone: "bg-green-soft text-green-ink", text: (e) => `resolvió un mensaje de “${e.store_label}”` },
  legal_saved: { Icon: Settings, tone: "bg-brand-soft text-brand-ink", text: (e) => `publicó cambios en “${e.store_label}”` },
  settings_saved: { Icon: Settings, tone: "bg-line text-ink-2", text: (e) => `cambió los ajustes de la plataforma (Bs ${String(e.details?.price)} / ${String(e.details?.days)} días)` },
};

export default async function AuditPage() {
  const supabase = await getDynamicClient();
  const { data, error } = await supabase
    .from("audit_log")
    .select("id, actor_email, action, store_label, details, created_at")
    .order("created_at", { ascending: false })
    .limit(150);
  if (error) return <p role="alert" className="card bg-red-soft p-5 text-red-ink">No se pudo cargar: {error.message}. ¿Ejecutaste la migración 0003?</p>;
  const rows = (data ?? []) as Entry[];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="display text-4xl font-extrabold">Registro de acciones</h1>
        <p className="text-ink-2">Quién hizo qué en la plataforma, y cuándo.</p>
      </div>
      {rows.length === 0 ? (
        <p className="card border-dashed p-8 text-center text-ink-2">Aún no hay acciones registradas.</p>
      ) : (
        <ul className="card divide-y divide-line">
          {rows.map((e) => {
            const m = META[e.action] ?? { Icon: Settings, tone: "bg-line text-ink-2", text: () => e.action };
            return (
              <li key={e.id} className="flex items-start gap-3 px-4 py-3">
                <span className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${m.tone}`}><m.Icon size={18} aria-hidden /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm"><b>{e.actor_email ?? "Sistema"}</b> {m.text(e)}</p>
                  <p className="text-xs text-ink-3">{new Date(e.created_at).toLocaleString("es-BO", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "America/La_Paz" })}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
