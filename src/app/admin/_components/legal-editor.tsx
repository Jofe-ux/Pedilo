"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ExternalLink, Loader2, Save, Undo2 } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/browser";
import { useConfirm } from "@/components/confirm";
import { LegalContent } from "@/components/legal-content";

export type LegalDocRow = { slug: "terminos" | "privacidad"; title: string; content: string; updated_at: string };

const TABS = [
  { slug: "terminos", label: "Términos y condiciones", href: "/terminos" },
  { slug: "privacidad", label: "Política de privacidad", href: "/privacidad" },
] as const;

export function LegalEditor({ docs }: { docs: LegalDocRow[] }) {
  const router = useRouter();
  const confirm = useConfirm();
  const [active, setActive] = useState<"terminos" | "privacidad">("terminos");
  const [drafts, setDrafts] = useState<Record<string, { title: string; content: string }>>(() =>
    Object.fromEntries(docs.map((d) => [d.slug, { title: d.title, content: d.content }])),
  );
  const [view, setView] = useState<"edit" | "preview">("edit");
  const [busy, setBusy] = useState(false);

  const saved = docs.find((d) => d.slug === active);
  const draft = drafts[active] ?? { title: "", content: "" };
  const dirty = !!saved && (draft.title !== saved.title || draft.content !== saved.content);
  const tab = TABS.find((t) => t.slug === active)!;

  const setDraft = (patch: Partial<{ title: string; content: string }>) => setDrafts((d) => ({ ...d, [active]: { ...draft, ...patch } }));

  async function switchTo(slug: typeof active) {
    if (slug === active) return;
    if (dirty) {
      const { ok } = await confirm({
        title: "Tienes cambios sin guardar",
        description: "Si cambias de documento ahora, se conservan en pantalla pero aún no están publicados.",
        confirmLabel: "Cambiar igual", cancelLabel: "Seguir editando", tone: "warning",
      });
      if (!ok) return;
    }
    setActive(slug);
  }

  async function save() {
    if (!dirty) return;
    const { ok } = await confirm({
      title: `¿Publicar “${draft.title}”?`,
      description: "Los cambios se verán de inmediato en la página pública, para todos los visitantes.",
      confirmLabel: "Publicar cambios", tone: "primary",
    });
    if (!ok) return;
    setBusy(true);
    const { error } = await getBrowserClient().rpc("admin_save_legal", { p_slug: active, p_title: draft.title, p_content: draft.content });
    setBusy(false);
    if (error) return toast.error("No se pudo guardar", { description: error.message.includes("corto") ? "El texto es demasiado corto." : error.message });
    toast.success("Documento publicado", { description: "Ya está visible en la página pública.", action: { label: "Ver página", onClick: () => window.open(tab.href, "_blank") } });
    router.refresh();
  }

  function discard() {
    if (saved) setDrafts((d) => ({ ...d, [active]: { title: saved.title, content: saved.content } }));
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="display text-4xl font-extrabold">Legal</h1>
        <p className="text-ink-2">Edita los Términos y la Política de privacidad que ve el público.</p>
      </div>

      <p className="rounded-2xl bg-amber-soft px-4 py-3 text-sm font-medium text-amber-ink">
        Estos textos son una plantilla de partida. Te recomendamos que un abogado los revise y los adapte a tu negocio antes de lanzar.
      </p>

      <div role="tablist" aria-label="Documento" className="flex flex-wrap gap-1 rounded-2xl bg-line p-1 text-sm font-semibold sm:w-fit">
        {TABS.map((t) => (
          <button key={t.slug} role="tab" aria-selected={active === t.slug} onClick={() => switchTo(t.slug)}
            className={`rounded-xl px-4 py-2 transition-all ${active === t.slug ? "bg-surface shadow-sm" : "text-ink-2 hover:text-ink"}`}>
            {t.label}{drafts[t.slug] && saved && t.slug === active && dirty && <span className="ml-1.5 inline-block size-2 rounded-full bg-amber align-middle" aria-label="Sin guardar" />}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={`card space-y-4 p-5 ${view === "preview" ? "hidden lg:block" : ""}`}>
          <div>
            <label htmlFor="legal-title" className="label">Título</label>
            <input id="legal-title" value={draft.title} onChange={(e) => setDraft({ title: e.target.value })} maxLength={120} className="input" />
          </div>
          <div>
            <label htmlFor="legal-body" className="label">Texto</label>
            <textarea id="legal-body" value={draft.content} onChange={(e) => setDraft({ content: e.target.value })} rows={22} spellCheck className="input min-h-96 font-mono text-sm leading-relaxed" />
          </div>
          <details className="rounded-2xl bg-bg p-4 text-sm">
            <summary className="cursor-pointer font-semibold">¿Cómo doy formato al texto?</summary>
            <ul className="mt-2 space-y-1 text-ink-2">
              <li><code className="rounded bg-surface px-1.5">## Título de sección</code> → título grande</li>
              <li><code className="rounded bg-surface px-1.5">### Subtítulo</code> → título pequeño</li>
              <li><code className="rounded bg-surface px-1.5">- elemento</code> → lista con viñetas</li>
              <li><code className="rounded bg-surface px-1.5">**texto**</code> → <b>negrita</b></li>
              <li>Una línea en blanco separa los párrafos.</li>
            </ul>
          </details>
        </section>

        <section className={`card p-5 ${view === "edit" ? "hidden lg:block" : ""}`} aria-label="Vista previa">
          <p className="mb-3 text-xs font-bold uppercase tracking-wide text-ink-3">Así lo verá el público</p>
          <h2 className="display text-3xl font-extrabold">{draft.title || "Sin título"}</h2>
          <div className="mt-4"><LegalContent content={draft.content} /></div>
        </section>
      </div>

      {/* Barra de acciones (en celular también alterna editar / vista previa) */}
      <div className="sticky bottom-3 z-20 flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-surface/95 p-3 shadow-[0_18px_40px_-14px_rgba(17,17,43,.4)] backdrop-blur">
        <div className="flex gap-1 rounded-xl bg-line p-1 text-sm font-semibold lg:hidden" role="tablist" aria-label="Vista">
          <button role="tab" aria-selected={view === "edit"} onClick={() => setView("edit")} className={`rounded-lg px-3 py-1.5 ${view === "edit" ? "bg-surface shadow-sm" : "text-ink-2"}`}>Editar</button>
          <button role="tab" aria-selected={view === "preview"} onClick={() => setView("preview")} className={`rounded-lg px-3 py-1.5 ${view === "preview" ? "bg-surface shadow-sm" : "text-ink-2"}`}>Vista previa</button>
        </div>
        <a href={tab.href} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm"><ExternalLink size={15} aria-hidden /> Ver página pública</a>
        <span className="ml-auto" />
        {dirty && <button onClick={discard} className="btn btn-soft btn-sm"><Undo2 size={15} aria-hidden /> Descartar</button>}
        <button onClick={save} disabled={!dirty || busy} className="btn btn-primary">
          {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Save size={16} aria-hidden />} {dirty ? "Publicar cambios" : "Sin cambios"}
        </button>
      </div>
    </div>
  );
}
