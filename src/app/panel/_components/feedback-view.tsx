"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Bug, Check, ExternalLink, Lightbulb, Loader2, MessageCircle, MessageSquare, Send } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/browser";
import { uploadImage } from "@/lib/upload";
import { ImagePicker } from "./image-picker";

export type FeedbackItem = {
  id: string;
  kind: "idea" | "bug" | "other";
  message: string;
  image_url: string | null;
  status: "new" | "read" | "resolved";
  admin_reply: string | null;
  replied_at: string | null;
  reply_seen: boolean;
  created_at: string;
};

const KINDS = [
  { id: "idea", label: "Tengo una idea", hint: "Una mejora o algo nuevo", Icon: Lightbulb },
  { id: "bug", label: "Algo no funciona", hint: "Encontré un error", Icon: Bug },
  { id: "other", label: "Otra cosa", hint: "Una pregunta o comentario", Icon: MessageSquare },
] as const;

const KIND_BADGE = { idea: "badge-brand", bug: "badge-red", other: "badge-mute" } as const;
const KIND_LABEL = { idea: "Idea", bug: "Error", other: "Mensaje" } as const;
const STATUS = {
  new: { label: "Enviado", cls: "badge-amber" },
  read: { label: "Leído por el equipo", cls: "badge-brand" },
  resolved: { label: "Resuelto", cls: "badge-green" },
} as const;

const fmt = (iso: string) => new Date(iso).toLocaleString("es-BO", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/La_Paz" });

export function FeedbackView({ storeId, userId, items }: { storeId: string; userId: string; items: FeedbackItem[] }) {
  const router = useRouter();
  const [kind, setKind] = useState<FeedbackItem["kind"]>("idea");
  const [message, setMessage] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Al abrir esta pantalla, las respuestas nuevas se marcan como vistas (se quita el aviso del menú).
  const hasUnseen = items.some((i) => !i.reply_seen);
  useEffect(() => {
    if (!hasUnseen) return;
    getBrowserClient().rpc("mark_feedback_seen").then(() => router.refresh());
  }, [hasUnseen, router]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (message.trim().length < 3) return setError("Cuéntanos un poco más (al menos 3 letras).");
    setBusy(true);
    try {
      const image_url = file ? await uploadImage(file, userId, 1280) : null;
      const { error } = await getBrowserClient().from("feedback").insert({ store_id: storeId, kind, message: message.trim(), image_url });
      if (error) throw error;
      toast.success("¡Gracias! Tu mensaje llegó al equipo de Pedilo", { description: "Te responderemos aquí mismo." });
      setMessage(""); setFile(null);
      router.refresh();
    } catch {
      setError("No se pudo enviar. Revisa tu conexión e intenta de nuevo.");
    }
    setBusy(false);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="display text-4xl font-extrabold">Sugerencias</h1>
        <p className="text-ink-2">Cuéntanos qué mejorar, qué agregar o qué error encontraste. Lo leemos todo.</p>
      </div>

      <form onSubmit={send} className="card space-y-5 p-5">
        <fieldset>
          <legend className="label">¿Sobre qué quieres escribirnos?</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {KINDS.map(({ id, label, hint, Icon }) => (
              <label key={id} className={`flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-3 transition-colors ${kind === id ? "border-brand bg-brand-soft" : "border-line-strong hover:border-ink-3"}`}>
                <input type="radio" name="kind" value={id} checked={kind === id} onChange={() => setKind(id)} className="sr-only" />
                <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${kind === id ? "bg-brand text-white" : "bg-bg text-ink-2"}`}><Icon size={20} aria-hidden /></span>
                <span className="min-w-0"><span className="block text-sm font-bold">{label}</span><span className="block text-xs text-ink-2">{hint}</span></span>
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="fb-msg" className="label">Tu mensaje</label>
          <textarea id="fb-msg" required rows={5} maxLength={2000} value={message} onChange={(e) => setMessage(e.target.value)}
            placeholder={kind === "bug" ? "¿Qué estabas haciendo y qué pasó? Si puedes, cuéntanos en qué pantalla." : kind === "idea" ? "Me gustaría que Pedilo pudiera…" : "Escribe aquí…"} className="input" />
          <p className="hint text-right tnum">{message.length} / 2000</p>
        </div>

        <ImagePicker label="Captura de pantalla (opcional)" hint="Ayuda mucho cuando es un error." currentUrl={null} file={file} onChange={setFile} aspect="aspect-video" />

        {error && <p role="alert" className="rounded-2xl bg-red-soft px-4 py-3 text-sm font-medium text-red-ink">{error}</p>}
        <button disabled={busy} className="btn btn-primary !min-h-12 px-8 text-base">
          {busy ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Send size={18} aria-hidden />} Enviar mensaje
        </button>
      </form>

      <section aria-labelledby="mine">
        <h2 id="mine" className="display mb-3 text-2xl font-extrabold">Tus mensajes</h2>
        {items.length === 0 ? (
          <p className="card border-dashed p-6 text-center text-ink-2">Aún no nos has escrito. ¡Anímate, tu opinión mejora Pedilo!</p>
        ) : (
          <ul className="space-y-3">
            {items.map((i) => (
              <li key={i.id} className="card p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`badge ${KIND_BADGE[i.kind]}`}>{KIND_LABEL[i.kind]}</span>
                  <span className={`badge ${STATUS[i.status].cls}`}>{i.status === "resolved" && <Check size={11} aria-hidden />}{STATUS[i.status].label}</span>
                  {!i.reply_seen && <span className="badge pop" style={{ background: "var(--lime)", color: "var(--ink)" }}>Respuesta nueva</span>}
                  <span className="ml-auto text-xs text-ink-3">{fmt(i.created_at)}</span>
                </div>
                <p className="mt-2 whitespace-pre-wrap">{i.message}</p>
                {i.image_url && (
                  <a href={i.image_url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand-ink hover:underline">
                    Ver captura <ExternalLink size={13} aria-hidden />
                  </a>
                )}
                {i.admin_reply && (
                  <div className="mt-3 rounded-2xl bg-brand-soft p-3.5">
                    <p className="flex items-center gap-1.5 text-sm font-bold text-brand-ink"><MessageCircle size={15} aria-hidden /> Respuesta de Pedilo{i.replied_at && <span className="font-normal text-ink-2"> · {fmt(i.replied_at)}</span>}</p>
                    <p className="mt-1 whitespace-pre-wrap text-sm">{i.admin_reply}</p>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
