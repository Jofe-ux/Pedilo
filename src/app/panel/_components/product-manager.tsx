"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Crown, Eye, EyeOff, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/browser";
import { uploadImage } from "@/lib/upload";
import { formatBs } from "@/lib/format";
import { useConfirm } from "@/components/confirm";
import type { Category, PlanUsage } from "@/lib/types";
import { ImagePicker } from "./image-picker";

export type OwnProduct = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  active: boolean;
  stock: number | null;
  compare_price: number | null;
  category_id: string | null;
};

export function ProductManager({
  storeId, userId, products, categories, usage,
}: {
  storeId: string; userId: string; products: OwnProduct[]; categories: Category[]; usage: PlanUsage | null;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<OwnProduct | "new" | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const atLimit = !!usage && usage.max_products !== null && usage.products_count >= usage.max_products;

  // Visible/oculto cambia al instante en pantalla; el guardado va por detrás.
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});

  async function toggle(p0: OwnProduct) {
    const p = { ...p0, active: flipped[p0.id] ?? p0.active };
    const next = !p.active;
    setFlipped((f) => ({ ...f, [p.id]: next }));
    setTogglingId(p.id);
    const { error } = await getBrowserClient().from("products").update({ active: next }).eq("id", p.id);
    setTogglingId(null);
    if (error) {
      setFlipped((f) => ({ ...f, [p.id]: !next }));
      return toast.error("No se pudo cambiar. Intenta de nuevo.");
    }
    toast.success(next ? `“${p.name}” ya se ve en tu tienda.` : `“${p.name}” ya no se ve en tu tienda.`, {
      action: { label: "Deshacer", onClick: () => { setFlipped((f) => ({ ...f, [p.id]: !next })); getBrowserClient().from("products").update({ active: !next }).eq("id", p.id).then(() => router.refresh()); } },
    });
    router.refresh();
  }

  const catName = (id: string | null) => categories.find((c) => c.id === id)?.name;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="display text-4xl font-extrabold">Productos</h1>
          <p className="text-ink-2">
            Lo que tus clientes ven y piden en tu tienda.
            {usage?.max_products != null && <span className="tnum"> · {usage.products_count} de {usage.max_products}</span>}
          </p>
        </div>
        {!editing && (
          <button onClick={() => setEditing("new")} disabled={atLimit} className="btn btn-primary">
            <Plus size={18} aria-hidden /> Nuevo producto
          </button>
        )}
      </div>

      {atLimit && (
        <div role="alert" className="card flex flex-wrap items-center justify-between gap-3 border-amber/50 bg-amber-soft p-4">
          <p className="font-medium text-amber-ink">Llegaste al límite de {usage?.max_products} productos del plan gratis.</p>
          <Link href="/panel/plan" className="btn btn-primary btn-sm"><Crown size={15} aria-hidden /> Pasar a Pro</Link>
        </div>
      )}

      <Categories storeId={storeId} categories={categories} />

      {editing && (
        <ProductForm
          key={editing === "new" ? "new" : editing.id}
          storeId={storeId}
          userId={userId}
          product={editing === "new" ? null : editing}
          categories={categories}
          onDone={() => { setEditing(null); router.refresh(); }}
          onCancel={() => setEditing(null)}
        />
      )}

      {products.length === 0 && !editing && (
        <div className="card border-dashed p-8 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-brand-soft text-brand"><Plus size={28} aria-hidden /></span>
          <p className="display mt-3 text-2xl font-bold">Tu catálogo está vacío</p>
          <p className="mx-auto mt-1 max-w-sm text-ink-2">Agrega tu primer producto con foto y precio. Tus clientes lo verán al abrir tu link.</p>
          <button onClick={() => setEditing("new")} className="btn btn-primary mt-5"><Plus size={18} aria-hidden /> Agregar mi primer producto</button>
        </div>
      )}

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {products.map((p0, i) => {
          const p = { ...p0, active: flipped[p0.id] ?? p0.active };
          return (
          <li key={p.id} className={`card lift rise flex flex-col overflow-hidden ${p.active ? "" : "opacity-70"}`} style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
            <div className="relative aspect-[4/3] bg-brand-soft">
              {p.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.image_url} alt={p.name} loading="lazy" className="size-full object-cover" />
              ) : (
                <div className="flex size-full items-center justify-center text-sm font-semibold text-brand-ink/60">Sin foto</div>
              )}
              <div className="absolute left-2 top-2 flex flex-col items-start gap-1">
                {!p.active && <span className="badge badge-mute">Oculto</span>}
                {p.stock === 0 && <span className="badge badge-red">Agotado</span>}
                {p.stock !== null && p.stock > 0 && p.stock <= 3 && <span className="badge badge-amber">Quedan {p.stock}</span>}
              </div>
            </div>
            <div className="flex flex-1 flex-col gap-2.5 p-3">
              <div className="min-w-0">
                <p className="truncate font-semibold">{p.name}</p>
                {catName(p.category_id) && <p className="truncate text-xs text-ink-2">{catName(p.category_id)}</p>}
                <p className="display text-xl font-extrabold">
                  {formatBs(p.price)}
                  {p.compare_price !== null && p.compare_price > p.price && <span className="ml-1.5 text-sm font-semibold text-ink-3 line-through">{formatBs(p.compare_price)}</span>}
                </p>
              </div>
              <div className="mt-auto flex items-center gap-2">
                <button onClick={() => toggle(p)} disabled={togglingId === p.id}
                  className={`btn btn-sm flex-1 ${p.active ? "btn-soft" : "btn-lime"}`}
                  aria-label={p.active ? `Ocultar ${p.name}` : `Mostrar ${p.name}`}>
                  {togglingId === p.id ? <Loader2 size={15} className="animate-spin" aria-hidden /> : p.active ? <Eye size={15} aria-hidden /> : <EyeOff size={15} aria-hidden />}
                  {p.active ? "Visible" : "Mostrar"}
                </button>
                <button onClick={() => { setEditing(p0); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="btn btn-soft btn-sm" aria-label={`Editar ${p.name}`}>
                  <Pencil size={15} aria-hidden />
                </button>
              </div>
            </div>
          </li>
          );
        })}
      </ul>
    </div>
  );
}

// ───────── Categorías ─────────
function Categories({ storeId, categories }: { storeId: string; categories: Category[] }) {
  const router = useRouter();
  const confirm = useConfirm();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const n = name.trim();
    if (!n) return;
    setBusy(true);
    const { error } = await getBrowserClient().from("categories").insert({ store_id: storeId, name: n, position: categories.length });
    setBusy(false);
    if (error) return toast.error("No se pudo crear la categoría.");
    setName("");
    toast.success(`Categoría “${n}” creada.`);
    router.refresh();
  }

  async function remove(c: Category) {
    const { ok } = await confirm({
      title: `¿Eliminar la categoría “${c.name}”?`,
      description: "Sus productos no se borran: solo se quedan sin categoría.",
      tone: "danger", confirmLabel: "Eliminar categoría",
    });
    if (!ok) return;
    const { error } = await getBrowserClient().from("categories").delete().eq("id", c.id);
    if (error) return toast.error("No se pudo eliminar.");
    toast.success("Categoría eliminada.");
    router.refresh();
  }

  return (
    <section className="card p-4" aria-labelledby="cats">
      <h2 id="cats" className="display text-xl font-extrabold">Categorías</h2>
      <p className="mb-3 text-sm text-ink-2">Agrupa tus productos (ej. “Bebidas”, “Postres”). Tus clientes podrán filtrar por ellas.</p>
      <div className="flex flex-wrap gap-2">
        {categories.map((c) => (
          <span key={c.id} className="inline-flex items-center gap-1 rounded-full bg-brand-soft py-1 pl-3.5 pr-1.5 text-sm font-semibold text-brand-ink">
            {c.name}
            <button onClick={() => remove(c)} aria-label={`Eliminar categoría ${c.name}`} className="flex size-6 items-center justify-center rounded-full hover:bg-brand/15"><X size={14} aria-hidden /></button>
          </span>
        ))}
        <form onSubmit={add} className="flex items-center gap-1.5">
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Nueva categoría" aria-label="Nombre de la nueva categoría" className="input !min-h-9 !w-44 !rounded-full !px-3.5 !py-1 text-sm" />
          <button disabled={busy || !name.trim()} className="btn btn-soft btn-sm !rounded-full" aria-label="Agregar categoría"><Plus size={16} aria-hidden /></button>
        </form>
      </div>
    </section>
  );
}

// ───────── Formulario de producto ─────────
function ProductForm({
  storeId, userId, product, categories, onDone, onCancel,
}: {
  storeId: string; userId: string; product: OwnProduct | null; categories: Category[];
  onDone: () => void; onCancel: () => void;
}) {
  const confirm = useConfirm();
  const [name, setName] = useState(product?.name ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [price, setPrice] = useState(product ? String(product.price) : "");
  const [oldPrice, setOldPrice] = useState(product?.compare_price != null ? String(product.compare_price) : "");
  const [stock, setStock] = useState(product?.stock != null ? String(product.stock) : "");
  const [categoryId, setCategoryId] = useState(product?.category_id ?? "");
  const [active, setActive] = useState(product?.active ?? true);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const num = (v: string) => Number(v.replace(",", "."));
    const numeric = num(price);
    if (!Number.isFinite(numeric) || numeric < 0) return setError("Escribe un precio válido, por ejemplo 12 o 12,50.");
    const compare = oldPrice.trim() === "" ? null : num(oldPrice);
    if (compare !== null && (!Number.isFinite(compare) || compare < 0)) return setError("El precio anterior no es válido.");
    const stockN = stock.trim() === "" ? null : Math.floor(Number(stock));
    if (stockN !== null && (!Number.isFinite(stockN) || stockN < 0)) return setError("El stock debe ser 0 o más. Déjalo vacío si no lo controlas.");

    setBusy(true);
    setError(null);
    try {
      const supabase = getBrowserClient();
      const image_url = file ? await uploadImage(file, userId) : (product?.image_url ?? null);
      const row = {
        name: name.trim(), description: description.trim() || null, price: numeric, image_url, active,
        compare_price: compare, stock: stockN, category_id: categoryId || null,
      };
      const { error } = product
        ? await supabase.from("products").update(row).eq("id", product.id)
        : await supabase.from("products").insert({ ...row, store_id: storeId });
      if (error) throw error;
      toast.success(product ? "Cambios guardados." : "Producto agregado a tu tienda.");
      onDone();
    } catch (err) {
      const msg = err instanceof Error ? err.message : (err as { message?: string })?.message ?? "";
      setError(/LIMIT_PRODUCTS/.test(msg) ? "Llegaste al límite de productos de tu plan gratis. Pasa a Pro para agregar más." : msg || "No se pudo guardar. Intenta de nuevo.");
      setBusy(false);
    }
  }

  async function remove() {
    if (!product) return;
    const { ok } = await confirm({
      title: `¿Eliminar “${product.name}”?`,
      description: "Se quita de tu tienda. Los pedidos anteriores que lo incluyen se conservan.",
      tone: "danger", confirmLabel: "Eliminar producto",
    });
    if (!ok) return;
    setBusy(true);
    const { error } = await getBrowserClient().from("products").delete().eq("id", product.id);
    if (error) { setError(error.message); setBusy(false); return; }
    toast.success("Producto eliminado.");
    onDone();
  }

  const prefix = "pointer-events-none absolute inset-y-0 left-0 flex w-14 items-center justify-center rounded-l-[0.875rem] border-r border-line-strong bg-bg text-sm font-bold text-ink-2";

  return (
    <form onSubmit={save} className="card rise space-y-5 p-5">
      <h2 className="display text-2xl font-extrabold">{product ? "Editar producto" : "Nuevo producto"}</h2>

      <div className="grid gap-5 sm:grid-cols-2">
        <ImagePicker label="Foto" hint="Una foto clara vende más. Se reduce sola para ahorrar datos." currentUrl={product?.image_url ?? null} file={file} onChange={setFile} />
        <div className="space-y-4">
          <div>
            <label htmlFor="p-name" className="label">Nombre</label>
            <input id="p-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej. Salteña de pollo" className="input" />
          </div>
          <div>
            <label htmlFor="p-price" className="label">Precio</label>
            <div className="relative">
              <span aria-hidden className={prefix}>Bs</span>
              <input id="p-price" required value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder="0,00" className="input display pl-[4.25rem] text-xl font-bold" />
            </div>
          </div>
          <div>
            <label htmlFor="p-old" className="label">Precio anterior <span className="font-normal text-ink-2">(oferta, opcional)</span></label>
            <div className="relative">
              <span aria-hidden className={prefix}>Bs</span>
              <input id="p-old" value={oldPrice} onChange={(e) => setOldPrice(e.target.value)} inputMode="decimal" placeholder="Si lo pones, se muestra tachado" className="input pl-[4.25rem]" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="p-stock" className="label">Stock disponible <span className="font-normal text-ink-2">(opcional)</span></label>
          <input id="p-stock" value={stock} onChange={(e) => setStock(e.target.value.replace(/\D/g, ""))} inputMode="numeric" placeholder="Vacío = sin control" className="input" />
          <p className="hint">Al llegar a 0 se muestra “Agotado”. Si anulas un pedido, el stock vuelve solo.</p>
        </div>
        {categories.length > 0 && (
          <div>
            <label htmlFor="p-cat" className="label">Categoría</label>
            <select id="p-cat" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="input">
              <option value="">Sin categoría</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        )}
      </div>

      <div>
        <label htmlFor="p-desc" className="label">Descripción <span className="font-normal text-ink-2">(opcional)</span></label>
        <input id="p-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ej. Se vende por unidad" className="input" />
      </div>

      <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-bg px-4 py-3.5 text-sm font-semibold">
        Mostrar en mi tienda
        <input type="checkbox" role="switch" checked={active} onChange={(e) => setActive(e.target.checked)}
          className="relative h-7 w-12 shrink-0 cursor-pointer appearance-none rounded-full bg-line-strong transition-colors before:absolute before:left-0.5 before:top-0.5 before:size-6 before:rounded-full before:bg-white before:shadow before:transition-transform before:content-[''] checked:bg-brand checked:before:translate-x-5" />
      </label>

      {error && <p role="alert" className="rounded-2xl bg-red-soft px-4 py-3 text-sm font-medium text-red-ink">{error}</p>}

      <div className="flex flex-wrap gap-2">
        <button disabled={busy} className="btn btn-primary">
          {busy && <Loader2 size={18} className="animate-spin" aria-hidden />}
          {busy ? "Guardando…" : "Guardar producto"}
        </button>
        <button type="button" onClick={onCancel} disabled={busy} className="btn btn-soft">Cancelar</button>
        {product && (
          <button type="button" onClick={remove} disabled={busy} className="btn btn-danger ml-auto">
            <Trash2 size={16} aria-hidden /> Eliminar
          </button>
        )}
      </div>
    </form>
  );
}
