"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Bug, Check, ExternalLink, Inbox, Lightbulb, Loader2, MessageSquare, RotateCcw, Send } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/browser";
import { WhatsAppIcon } from "@/components/whatsapp-icon";

export type MessageRow = {
  id: string;
  kind: "idea" | "bug" | "other";
  message: string;
  image_url: string | null;
  status: "new" | "read" | "resolved";
  admin_reply: string | null;
  replied_at: string | null;
  created_at: string;
  store: { name: string; slug: string; whatsapp: string } | null;
};

type Filter = "open" | "all" | "resolved";

const KIND = {
  idea: { label: "Idea", Icon: Lightbulb, cls: "badge-brand" },
  bug: { label: "Error", Icon: Bug, cls: "badge-red" },
  other: { label: "Mensaje", Icon: MessageSquare, cls: "badge-mute" },
} as const;
const STATUS = { new: { label: "Nuevo", cls: "badge-amber" }, read: { label: "Leído", cls: "badge-brand" }, resolved: { label: "Resuelto", cls: "badge-green" } } as const;

const fmt = (iso: string) => new Date(iso).toLocaleString("es-BO", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/La_Paz" });

export function MessagesInbox({ rows }: { rows: MessageRow[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>("open");
  const [local, setLocal] = useState<Record<string, Partial<MessageRow>>>({});
  const [replying, setReplying] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [resolveToo, setResolveToo] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const view = useMemo(() => rows.map((r) => ({ ...r, ...local[r.id] })), [rows, local]);
  const shown = view.filter((r) => (filter === "open" ? r.status !== "resolved" : filter === "resolved" ? r.status === "resolved" : true));
  const counts = { open: view.filter((r) => r.status !== "resolved").length, news: view.filter((r) => r.status === "new").length };

  async function update(r: MessageRow, status: MessageRow["status"], reply?: string, msg?: string) {
    const before = { status: r.status, admin_reply: r.admin_reply };
    setLocal((l) => ({ ...l, [r.id]: { status, ...(reply ? { admin_reply: reply, replied_at: new Date().toISOString() } : {}) } }));
    setBusyId(r.id);
    const { error } = await getBrowserClient().rpc("admin_update_feedback", { p_id: r.id, p_status: status, p_reply: reply ?? null });
    setBusyId(null);
    if (error) {
      setLocal((l) => ({ ...l, [r.id]: before }));
      return toast.error("No se pudo guardar el cambio.");
    }
    if (msg) toast.success(msg);
    router.refresh();
  }

  async function sendReply(r: MessageRow) {
    const reply = text.trim();
    if (!reply) return;
    await update(r, resolveToo ? "resolved" : r.status === "new" ? "read" : r.status, reply, "Respuesta enviada. El vendedor la verá en su panel.");
    setReplying(null);
    setText("");
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="display text-4xl font-extrabold">Mensajes</h1>
          <p className="text-ink-2">Sugerencias, ideas y errores que te escriben los vendedores. {counts.news > 0 && <b className="text-amber-ink">{counts.news} sin leer.</b>}</p>
        </div>
        <div role="tablist" aria-label="Filtrar mensajes" className="flex gap-1 rounded-2xl bg-line p-1 text-sm font-semibold">
          {([["open", `Pendientes (${counts.open})`], ["resolved", "Resueltos"], ["all", "Todos"]] as const).map(([k, l]) => (
            <button key={k} role="tab" aria-selected={filter === k} onClick={() => setFilter(k)}
              className={`rounded-xl px-3 py-1.5 transition-all ${filter === k ? "bg-surface shadow-sm" : "text-ink-2 hover:text-ink"}`}>{l}</button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="card border-dashed p-8 text-center text-ink-2">
          <Inbox size={28} className="mx-auto mb-2 text-brand" aria-hidden />
          {filter === "open" ? "No hay mensajes pendientes." : "No hay mensajes en este filtro."}
        </div>
      ) : (
        <ul className="space-y-3">
          {shown.map((r) => {
            const K = KIND[r.kind];
            return (
              <li key={r.id} className={`card p-4 ${r.status === "new" ? "border-amber/60" : ""}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`badge ${K.cls}`}><K.Icon size={12} aria-hidden /> {K.label}</span>
                  <span className={`badge ${STATUS[r.status].cls}`}>{r.status === "resolved" && <Check size={11} aria-hidden />}{STATUS[r.status].label}</span>
                  <b className="truncate">{r.store?.name ?? "Tienda eliminada"}</b>
                  <span className="ml-auto text-xs text-ink-3">{fmt(r.created_at)}</span>
                </div>
                <p className="mt-2 whitespace-pre-wrap">{r.message}</p>
                {r.image_url && (
                  <a href={r.image_url} target="_blank" rel="noreferrer" className="mt-2 block w-fit">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={r.image_url} alt="Captura enviada por el vendedor" className="max-h-48 rounded-2xl border border-line object-cover" />
                    <span className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-brand-ink">Abrir captura <ExternalLink size={12} aria-hidden /></span>
                  </a>
                )}
                {r.admin_reply && (
                  <div className="mt-3 rounded-2xl bg-brand-soft p-3.5 text-sm">
                    <p className="font-bold text-brand-ink">Tu respuesta{r.replied_at && <span className="font-normal text-ink-2"> · {fmt(r.replied_at)}</span>}</p>
                    <p className="mt-1 whitespace-pre-wrap">{r.admin_reply}</p>
                  </div>
                )}

                {replying === r.id ? (
                  <div className="rise mt-3 space-y-3">
                    <label htmlFor={`reply-${r.id}`} className="label">Tu respuesta</label>
                    <textarea id={`reply-${r.id}`} autoFocus rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Escribe una respuesta clara y amable…" className="input" />
                    <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
                      <input type="checkbox" checked={resolveToo} onChange={(e) => setResolveToo(e.target.checked)} className="size-5 accent-[var(--brand)]" /> Marcar como resuelto al enviar
                    </label>
                    <div className="flex gap-2">
                      <button onClick={() => sendReply(r)} disabled={!text.trim() || busyId === r.id} className="btn btn-primary btn-sm">
                        {busyId === r.id ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Send size={15} aria-hidden />} Enviar respuesta
                      </button>
                      <button onClick={() => { setReplying(null); setText(""); }} className="btn btn-soft btn-sm">Cancelar</button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                    <button onClick={() => { setReplying(r.id); setText(""); }} className="btn btn-primary btn-sm"><Send size={15} aria-hidden /> {r.admin_reply ? "Responder otra vez" : "Responder"}</button>
                    {r.status === "new" && <button onClick={() => update(r, "read", undefined, "Marcado como leído.")} disabled={busyId === r.id} className="btn btn-soft btn-sm">Marcar leído</button>}
                    {r.status !== "resolved"
                      ? <button onClick={() => update(r, "resolved", undefined, "Marcado como resuelto.")} disabled={busyId === r.id} className="btn btn-soft btn-sm"><Check size={15} aria-hidden /> Resuelto</button>
                      : <button onClick={() => update(r, "read", undefined, "Reabierto.")} disabled={busyId === r.id} className="btn btn-soft btn-sm"><RotateCcw size={15} aria-hidden /> Reabrir</button>}
                    {r.store?.whatsapp && (
                      <a href={`https://wa.me/${r.store.whatsapp}`} target="_blank" rel="noreferrer" className="btn btn-sm ml-auto bg-[#25d366] text-white hover:brightness-95">
                        <WhatsAppIcon size={15} /> WhatsApp
                      </a>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
