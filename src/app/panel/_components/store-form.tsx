"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/browser";
import { uploadImage } from "@/lib/upload";
import type { OwnStore } from "@/lib/panel";
import { SITE_HOST } from "@/lib/site";
import { ImagePicker } from "./image-picker";

const RESERVED = ["login", "panel", "api", "admin", "app", "www"];

const slugify = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);

// Acepta 71234567 o +591 71234567 y devuelve 59171234567.
function normalizePhone(raw: string) {
  const d = raw.replace(/\D/g, "");
  return d.length === 8 ? `591${d}` : d;
}

export function StoreForm({ userId, store }: { userId: string; store?: OwnStore }) {
  const router = useRouter();
  const [name, setName] = useState(store?.name ?? "");
  const [slug, setSlug] = useState(store?.slug ?? "");
  const [description, setDescription] = useState(store?.description ?? "");
  const [phone, setPhone] = useState(store?.whatsapp ?? "");
  const [qrFile, setQrFile] = useState<File | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const whatsapp = normalizePhone(phone);
    if (!/^[0-9]{8,15}$/.test(whatsapp)) return setError("Tu WhatsApp debe tener 8 dígitos, por ejemplo 71234567.");
    if (!/^[a-z0-9][a-z0-9-]{2,39}$/.test(slug) || RESERVED.includes(slug))
      return setError("El link debe tener de 3 a 40 letras minúsculas, números o guiones, y no puede ser una palabra reservada.");

    setBusy(true);
    try {
      const supabase = getBrowserClient();
      const qr_url = qrFile ? await uploadImage(qrFile, userId) : (store?.qr_url ?? null);
      const logo_url = logoFile ? await uploadImage(logoFile, userId, 512) : (store?.logo_url ?? null);
      const row = { name: name.trim(), slug, description: description.trim() || null, whatsapp, qr_url, logo_url };
      const { error } = store
        ? await supabase.from("stores").update(row).eq("id", store.id)
        : await supabase.from("stores").insert({ ...row, owner_id: userId });
      if (error) {
        setError(error.code === "23505" ? "Ese link ya lo usa otra tienda. Prueba con otro nombre." : error.message);
      } else {
        toast.success(store ? "Datos de la tienda guardados." : "¡Tu tienda está lista!");
        setQrFile(null);
        setLogoFile(null);
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar. Intenta de nuevo.");
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <ImagePicker
        label="Logo de tu tienda"
        hint="Aparece en tu tienda y como ícono de la pestaña del navegador. Mejor si es cuadrado."
        currentUrl={store?.logo_url ?? null} file={logoFile} onChange={setLogoFile} aspect="aspect-square"
      />

      <div>
        <label htmlFor="s-name" className="label">Nombre de tu tienda</label>
        <input id="s-name" required value={name} placeholder="Ej. Salteñas Doña Rosa" className="input"
          onChange={(e) => { setName(e.target.value); if (!store) setSlug(slugify(e.target.value)); }} />
      </div>

      <div>
        <label htmlFor="s-slug" className="label">Tu link</label>
        <div className="flex items-stretch overflow-hidden rounded-[0.875rem] border border-line-strong bg-surface transition-shadow focus-within:border-brand focus-within:shadow-[0_0_0_4px_var(--brand-soft)]">
          <span className="flex items-center border-r border-line-strong bg-bg px-3.5 text-sm font-semibold text-ink-2">{SITE_HOST}/</span>
          <input id="s-slug" required value={slug} onChange={(e) => setSlug(slugify(e.target.value))}
            className="min-h-12 w-full bg-transparent px-3.5 text-base outline-none" />
        </div>
        <p className="hint">Es la dirección que compartirás con tus clientes. Solo letras, números y guiones.</p>
      </div>

      <div>
        <label htmlFor="s-phone" className="label">Tu WhatsApp</label>
        <div className="relative">
          <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 flex w-16 items-center justify-center rounded-l-[0.875rem] border-r border-line-strong bg-bg text-sm font-bold text-ink-2">+591</span>
          <input id="s-phone" required value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel"
            placeholder="71234567" className="input display pl-[4.75rem] text-xl font-bold" />
        </div>
        <p className="hint">Aquí te llegan los pedidos. Escribe solo tu número de 8 dígitos.</p>
      </div>

      <div>
        <label htmlFor="s-desc" className="label">Descripción <span className="font-normal text-ink-2">(opcional)</span></label>
        <textarea id="s-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={2}
          placeholder="Ej. Salteñas calientes todos los días, de 8 a 12" className="input" />
      </div>

      <ImagePicker
        label="QR de cobro de tu banco"
        hint="Sube la captura del QR que usas para cobrar. Tus clientes lo verán al hacer su pedido."
        currentUrl={store?.qr_url ?? null} file={qrFile} onChange={setQrFile} aspect="aspect-square"
      />

      {error && <p role="alert" className="rounded-2xl bg-red-soft px-4 py-3 text-sm font-medium text-red-ink">{error}</p>}

      <button disabled={busy} className="btn btn-primary w-full !min-h-12 text-base sm:w-auto">
        {busy && <Loader2 size={18} className="animate-spin" aria-hidden />}
        {busy ? "Guardando…" : store ? "Guardar cambios" : "Crear mi tienda"}
      </button>
    </form>
  );
}
