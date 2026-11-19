"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Crown, Gift, Loader2 } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/browser";
import { uploadImage } from "@/lib/upload";
import { ImagePicker } from "../../panel/_components/image-picker";

type Limits = { products: number | null; orders: number | null };

const toStr = (n: number | null) => (n === null ? "" : String(n));
const toNum = (s: string): number | null => (s.trim() === "" ? null : Math.floor(Number(s)));

export function SettingsForm({
  userId, price, days, qrUrl, free, pro,
}: { userId: string; price: number; days: number; qrUrl: string | null; free: Limits; pro: Limits }) {
  const router = useRouter();
  const [fp, setFp] = useState(toStr(free.products));
  const [fo, setFo] = useState(toStr(free.orders));
  const [pp, setPp] = useState(toStr(pro.products));
  const [po, setPo] = useState(toStr(pro.orders));
  const [p, setP] = useState(String(price));
  const [d, setD] = useState(String(days));
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const priceN = Number(p.replace(",", "."));
    const daysN = Math.floor(Number(d));
    const lim = [fp, fo, pp, po].map(toNum);
    if (lim.some((n) => n !== null && (!Number.isFinite(n) || n < 1))) return setError("Los límites deben ser 1 o más. Déjalos vacíos para “sin límite”.");
    if (!Number.isFinite(priceN) || priceN < 0) return setError("El precio no es válido.");
    if (!Number.isFinite(daysN) || daysN < 1) return setError("Los días deben ser 1 o más.");

    setBusy(true);
    try {
      const supabase = getBrowserClient();
      const url = file ? await uploadImage(file, userId, 900) : (qrUrl ?? "");
      const [a, b] = await Promise.all([
        supabase.rpc("admin_save_plan_limits", { p_free_products: lim[0], p_free_orders: lim[1], p_pro_products: lim[2], p_pro_orders: lim[3] }),
        supabase.rpc("admin_save_settings", { p_price: priceN, p_days: daysN, p_qr: url }),
      ]);
      if (a.error || b.error) throw a.error ?? b.error;
      toast.success("Ajustes guardados", { description: "Los nuevos límites ya se aplican a todas las tiendas." });
      setFile(null);
      router.refresh();
    } catch {
      setError("No se pudo guardar. ¿Ejecutaste la migración 0004?");
    }
    setBusy(false);
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <div>
        <h1 className="display text-4xl font-extrabold">Ajustes</h1>
        <p className="text-ink-2">Define qué incluye cada plan y cuánto cuesta. Los cambios se aplican a todas las tiendas.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="card space-y-4 p-5" aria-labelledby="free-h">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-line text-ink-2"><Gift size={22} aria-hidden /></span>
            <div>
              <h2 id="free-h" className="display text-2xl font-extrabold">Plan Gratis</h2>
              <p className="text-sm text-ink-2">Bs 0</p>
            </div>
          </div>
          <LimitField id="fp" label="Máximo de productos" value={fp} onChange={setFp} />
          <LimitField id="fo" label="Máximo de pedidos al mes" value={fo} onChange={setFo} />
        </section>

        <section className="card space-y-4 border-brand/40 p-5" aria-labelledby="pro-h">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-brand-soft text-brand"><Crown size={22} aria-hidden /></span>
            <div>
              <h2 id="pro-h" className="display text-2xl font-extrabold">Plan Pro</h2>
              <p className="text-sm text-ink-2">De pago</p>
            </div>
          </div>
          <LimitField id="pp" label="Máximo de productos" value={pp} onChange={setPp} />
          <LimitField id="po" label="Máximo de pedidos al mes" value={po} onChange={setPo} />
          <div className="grid grid-cols-2 gap-3 border-t border-line pt-4">
            <div>
              <label htmlFor="price" className="label">Precio</label>
              <div className="relative">
                <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 flex w-12 items-center justify-center rounded-l-[0.875rem] border-r border-line-strong bg-bg text-sm font-bold text-ink-2">Bs</span>
                <input id="price" value={p} onChange={(e) => setP(e.target.value)} inputMode="decimal" className="input display pl-14 text-lg font-bold" />
              </div>
            </div>
            <div>
              <label htmlFor="days" className="label">Dura (días)</label>
              <input id="days" value={d} onChange={(e) => setD(e.target.value.replace(/\D/g, ""))} inputMode="numeric" className="input display text-lg font-bold" />
            </div>
          </div>
        </section>
      </div>

      <section className="card p-5">
        <ImagePicker label="QR para cobrar las suscripciones" hint="Es el QR de tu banco. Los vendedores lo ven en su pantalla “Plan”." currentUrl={qrUrl} file={file} onChange={setFile} aspect="aspect-square" />
      </section>

      {error && <p role="alert" className="rounded-2xl bg-red-soft px-4 py-3 text-sm font-medium text-red-ink">{error}</p>}
      <button disabled={busy} className="btn btn-primary !min-h-12 px-8 text-base">
        {busy && <Loader2 size={18} className="animate-spin" aria-hidden />} Guardar ajustes
      </button>
    </form>
  );
}

function LimitField({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <input id={id} value={value} onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))} inputMode="numeric"
        placeholder="Sin límite" className="input display text-xl font-bold" />
      <p className="hint">{value === "" ? "Sin límite" : `Hasta ${value}`} · déjalo vacío para quitar el tope.</p>
    </div>
  );
}
