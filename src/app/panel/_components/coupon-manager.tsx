"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Copy, Loader2, Plus, Tag, Trash2 } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/browser";
import { formatBs } from "@/lib/format";
import { useConfirm } from "@/components/confirm";

export type Coupon = {
  id: string;
  code: string;
  kind: "percent" | "fixed" | "bogo";
  value: number;
  min_total: number;
  max_uses: number | null;
  uses: number;
  expires_at: string | null;
  active: boolean;
};

const KIND_LABEL = { percent: "Porcentaje", fixed: "Monto fijo", bogo: "2x1 (lleva 2, paga 1)" } as const;

function describe(c: Coupon) {
  const what = c.kind === "percent" ? `${c.value}% de descuento` : c.kind === "fixed" ? `${formatBs(c.value)} de descuento` : "Lleva 2, paga 1 (mismo producto)";
  return c.min_total > 0 ? `${what} · compra mínima ${formatBs(c.min_total)}` : what;
}

export function CouponManager({ storeId, coupons }: { storeId: string; coupons: Coupon[] }) {
  const router = useRouter();
  const confirm = useConfirm();
  const [open, setOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [flipped, setFlipped] = useState<Record<string, boolean>>({}); // cambio visible al instante

  async function toggle(c: Coupon) {
    const next = !(flipped[c.id] ?? c.active);
    setFlipped((f) => ({ ...f, [c.id]: next }));
    setBusyId(c.id);
    const { error } = await getBrowserClient().from("coupons").update({ active: next }).eq("id", c.id);
    setBusyId(null);
    if (error) {
      setFlipped((f) => ({ ...f, [c.id]: !next }));
      return toast.error("No se pudo cambiar.");
    }
    toast.success(next ? `Cupón ${c.code} activado.` : `Cupón ${c.code} pausado.`, {
      action: { label: "Deshacer", onClick: () => { setFlipped((f) => ({ ...f, [c.id]: !next })); getBrowserClient().from("coupons").update({ active: !next }).eq("id", c.id).then(() => router.refresh()); } },
    });
    router.refresh();
  }

  async function remove(c: Coupon) {
    const { ok } = await confirm({
      title: `¿Eliminar el cupón ${c.code}?`,
      description: "Dejará de funcionar para tus clientes. Los pedidos que ya lo usaron no cambian.",
      tone: "danger", confirmLabel: "Eliminar cupón",
    });
    if (!ok) return;
    const { error } = await getBrowserClient().from("coupons").delete().eq("id", c.id);
    if (error) return toast.error("No se pudo eliminar.");
    toast.success("Cupón eliminado.");
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="display text-4xl font-extrabold">Promos</h1>
          <p className="text-ink-2">Cupones que tus clientes escriben al hacer su pedido.</p>
        </div>
        {!open && <button onClick={() => setOpen(true)} className="btn btn-primary"><Plus size={18} aria-hidden /> Nuevo cupón</button>}
      </div>

      {open && <CouponForm storeId={storeId} onDone={() => { setOpen(false); router.refresh(); }} onCancel={() => setOpen(false)} />}

      {coupons.length === 0 && !open && (
        <div className="card border-dashed p-8 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-brand-soft text-brand"><Tag size={26} aria-hidden /></span>
          <p className="display mt-3 text-2xl font-bold">Aún no tienes cupones</p>
          <p className="mx-auto mt-1 max-w-sm text-ink-2">Crea uno como <b>BIENVENIDO10</b> (10% de descuento) o un <b>2x1</b> y compártelo en tu estado de WhatsApp.</p>
          <button onClick={() => setOpen(true)} className="btn btn-primary mt-5"><Plus size={18} aria-hidden /> Crear mi primer cupón</button>
        </div>
      )}

      <ul className="space-y-3">
        {coupons.map((c0) => {
          const c = { ...c0, active: flipped[c0.id] ?? c0.active };
          const expired = c.expires_at && new Date(c.expires_at) < new Date();
          const exhausted = c.max_uses !== null && c.uses >= c.max_uses;
          return (
            <li key={c.id} className={`card p-4 ${c.active && !expired && !exhausted ? "" : "opacity-70"}`}>
              <div className="flex flex-wrap items-center gap-3">
                <button onClick={async () => { await navigator.clipboard.writeText(c.code).catch(() => {}); toast.success(`Código ${c.code} copiado.`); }}
                  className="display inline-flex items-center gap-2 rounded-xl border-2 border-dashed border-brand/50 bg-brand-soft px-3.5 py-1.5 text-xl font-extrabold tracking-wider text-brand-ink" aria-label={`Copiar código ${c.code}`}>
                  {c.code} <Copy size={15} aria-hidden />
                </button>
                {expired ? <span className="badge badge-red">Vencido</span> : exhausted ? <span className="badge badge-amber">Agotado</span> : c.active ? <span className="badge badge-green">Activo</span> : <span className="badge badge-mute">Pausado</span>}
                <span className="ml-auto flex items-center gap-2">
                  <button onClick={() => toggle(c)} disabled={busyId === c.id} className="btn btn-soft btn-sm">
                    {busyId === c.id && <Loader2 size={14} className="animate-spin" aria-hidden />}
                    {c.active ? "Pausar" : "Activar"}
                  </button>
                  <button onClick={() => remove(c)} className="btn btn-ghost btn-sm text-red-ink" aria-label={`Eliminar ${c.code}`}><Trash2 size={16} aria-hidden /></button>
                </span>
              </div>
              <p className="mt-2 font-medium">{describe(c)}</p>
              <p className="text-sm text-ink-2">
                Usado {c.uses}{c.max_uses !== null ? ` de ${c.max_uses}` : ""} veces
                {c.expires_at && ` · vence el ${new Date(c.expires_at).toLocaleDateString("es-BO", { day: "numeric", month: "short", timeZone: "America/La_Paz" })}`}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function CouponForm({ storeId, onDone, onCancel }: { storeId: string; onDone: () => void; onCancel: () => void }) {
  const [code, setCode] = useState("");
  const [kind, setKind] = useState<Coupon["kind"]>("percent");
  const [value, setValue] = useState("10");
  const [minTotal, setMinTotal] = useState("");
  const [maxUses, setMaxUses] = useState("");
  const [expires, setExpires] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const v = kind === "bogo" ? 0 : Number(value.replace(",", "."));
    if (!/^[A-Z0-9]{3,20}$/.test(code)) return setError("El código debe tener de 3 a 20 letras o números, sin espacios.");
    if (kind !== "bogo" && (!Number.isFinite(v) || v <= 0)) return setError("Escribe cuánto descuenta.");
    if (kind === "percent" && v > 100) return setError("El porcentaje no puede pasar de 100.");

    setBusy(true);
    const { error } = await getBrowserClient().from("coupons").insert({
      store_id: storeId, code, kind, value: v,
      min_total: minTotal ? Number(minTotal.replace(",", ".")) : 0,
      max_uses: maxUses ? Math.floor(Number(maxUses)) : null,
      expires_at: expires ? new Date(`${expires}T23:59:59-04:00`).toISOString() : null,
    });
    setBusy(false);
    if (error) return setError(error.code === "23505" ? "Ya tienes un cupón con ese código." : "No se pudo crear el cupón.");
    toast.success(`Cupón ${code} creado.`);
    onDone();
  }

  return (
    <form onSubmit={save} className="card rise space-y-4 p-5">
      <h2 className="display text-2xl font-extrabold">Nuevo cupón</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="c-code" className="label">Código</label>
          <input id="c-code" required value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} maxLength={20} placeholder="BIENVENIDO10" className="input display text-lg font-bold tracking-wider" />
        </div>
        <div>
          <label htmlFor="c-kind" className="label">Tipo de promo</label>
          <select id="c-kind" value={kind} onChange={(e) => setKind(e.target.value as Coupon["kind"])} className="input">
            {Object.entries(KIND_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </div>
        {kind !== "bogo" && (
          <div>
            <label htmlFor="c-val" className="label">{kind === "percent" ? "Porcentaje de descuento" : "Monto a descontar (Bs)"}</label>
            <input id="c-val" value={value} onChange={(e) => setValue(e.target.value)} inputMode="decimal" className="input" />
          </div>
        )}
        <div>
          <label htmlFor="c-min" className="label">Compra mínima en Bs <span className="font-normal text-ink-2">(opcional)</span></label>
          <input id="c-min" value={minTotal} onChange={(e) => setMinTotal(e.target.value)} inputMode="decimal" placeholder="Sin mínimo" className="input" />
        </div>
        <div>
          <label htmlFor="c-uses" className="label">Veces que se puede usar <span className="font-normal text-ink-2">(opcional)</span></label>
          <input id="c-uses" value={maxUses} onChange={(e) => setMaxUses(e.target.value.replace(/\D/g, ""))} inputMode="numeric" placeholder="Sin límite" className="input" />
        </div>
        <div>
          <label htmlFor="c-exp" className="label">Vence el <span className="font-normal text-ink-2">(opcional)</span></label>
          <input id="c-exp" type="date" value={expires} onChange={(e) => setExpires(e.target.value)} className="input" />
        </div>
      </div>
      {kind === "bogo" && <p className="rounded-2xl bg-brand-soft px-4 py-3 text-sm text-brand-ink">Por cada 2 unidades del mismo producto, la segunda es gratis.</p>}
      {error && <p role="alert" className="rounded-2xl bg-red-soft px-4 py-3 text-sm font-medium text-red-ink">{error}</p>}
      <div className="flex gap-2">
        <button disabled={busy} className="btn btn-primary">{busy && <Loader2 size={18} className="animate-spin" aria-hidden />} Crear cupón</button>
        <button type="button" onClick={onCancel} className="btn btn-soft">Cancelar</button>
      </div>
    </form>
  );
}
