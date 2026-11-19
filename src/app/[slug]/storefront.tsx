"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { ChevronDown, Clock, Loader2, MapPin, Minus, Plus, Search, ShoppingBag, Store as StoreIcon, Tag, Trash2, X } from "lucide-react";
import { formatBs } from "@/lib/format";
import { openStatus } from "@/lib/hours";
import type { Category, Product, Store } from "@/lib/types";
import { LogoMark } from "@/components/logo";
import { Money } from "@/components/money";
import { StoreAvatar } from "@/components/store-avatar";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { checkCoupon, placeOrder } from "./actions";

export function Storefront({ store, products, categories }: { store: Store; products: Product[]; categories: Category[] }) {
  const [cart, setCart] = useState<Record<string, number>>({});
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [delivery, setDelivery] = useState<"pickup" | "delivery">(store.pickup_enabled ? "pickup" : "delivery");
  const [address, setAddress] = useState("");
  const [couponInput, setCouponInput] = useState("");
  const [applied, setApplied] = useState<string | null>(null);
  const [discount, setDiscount] = useState(0);
  const [couponMsg, setCouponMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const status = useMemo(() => openStatus(store.hours, store.accepting_orders), [store.hours, store.accepting_orders]);

  const lines = useMemo(
    () => Object.entries(cart).filter(([, q]) => q > 0).map(([productId, quantity]) => ({ productId, quantity })),
    [cart],
  );
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const subtotal = lines.reduce((s, l) => s + (byId.get(l.productId)?.price ?? 0) * l.quantity, 0);
  const count = lines.reduce((s, l) => s + l.quantity, 0);
  const fee = delivery === "delivery" ? store.delivery_fee : 0;
  const total = Math.max(subtotal - discount, 0) + fee;

  // Si cambia el pedido con un cupón puesto, se recalcula el descuento.
  useEffect(() => {
    if (!applied) return;
    let alive = true;
    const t = setTimeout(async () => {
      const r = await checkCoupon({ slug: store.slug, code: applied, lines });
      if (!alive) return;
      if (r.ok) setDiscount(r.discount);
      else { setApplied(null); setDiscount(0); setCouponMsg({ ok: false, text: r.error }); }
    }, 250);
    return () => { alive = false; clearTimeout(t); };
  }, [applied, lines, store.slug]);

  const maxFor = (p: Product) => (p.stock === null ? 99 : Math.min(99, p.stock));
  const openCart = () => dialogRef.current?.showModal();
  const closeCart = () => dialogRef.current?.close();

  const change = (p: Product, delta: number) =>
    setCart((c) => ({ ...c, [p.id]: Math.max(0, Math.min(maxFor(p), (c[p.id] ?? 0) + delta)) }));

  function add(p: Product) {
    if (count === 0) toast("Agregado a tu pedido", { duration: 3500, action: { label: "Ver pedido", onClick: openCart } });
    change(p, 1);
    if (navigator.vibrate) navigator.vibrate(12);
  }

  async function applyCoupon() {
    setChecking(true);
    setCouponMsg(null);
    const r = await checkCoupon({ slug: store.slug, code: couponInput, lines });
    setChecking(false);
    if (!r.ok) return setCouponMsg({ ok: false, text: r.error });
    setApplied(couponInput.trim().toUpperCase());
    setDiscount(r.discount);
    setCouponMsg({
      ok: true,
      text: r.discount > 0 ? `Cupón aplicado: −${formatBs(r.discount)}` : "Cupón válido, pero aún no aplica a tu pedido (ej. 2x1 pide 2 del mismo producto).",
    });
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!status.open) return setError(`${status.label}. No podemos recibir pedidos ahora.`);
    if (!name.trim()) return setError("Escribe tu nombre para que el vendedor sepa de quién es el pedido.");
    if (delivery === "delivery" && !address.trim()) return setError("Escribe la dirección donde entregamos tu pedido.");
    startTransition(async () => {
      const res = await placeOrder({
        slug: store.slug, customerName: name, customerPhone: phone, note, lines,
        deliveryType: delivery, deliveryAddress: address, coupon: applied ?? "",
      });
      if (res.ok) {
        setSent(true);
        toast.success("Pedido registrado. Abriendo WhatsApp…");
        window.location.href = res.whatsappUrl;
      } else {
        setError(res.error);
      }
    });
  }

  const shown = useMemo(() => {
    const t = query.trim().toLowerCase();
    return products.filter((p) => (!cat || p.category_id === cat) && (!t || p.name.toLowerCase().includes(t) || (p.description ?? "").toLowerCase().includes(t)));
  }, [products, cat, query]);

  const waHello = `https://wa.me/${store.whatsapp}?text=${encodeURIComponent(`Hola, vi tu tienda ${store.name} en Pedilo.`)}`;
  const showSearch = products.length > 8;

  return (
    <div className="min-h-dvh pb-28">
      {/* Barra superior fija: tienda + pedido */}
      <header className="glass sticky top-0 z-30">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <StoreAvatar name={store.name} logoUrl={store.logo_url} className="size-9 rounded-xl text-base" />
            <p className="display truncate text-lg font-extrabold">{store.name}</p>
          </div>
          <button onClick={openCart} className="btn btn-dark btn-sm relative" aria-label={`Ver mi pedido, ${count} productos`}>
            <ShoppingBag size={17} aria-hidden />
            <span className="hidden sm:inline">Mi pedido</span>
            {count > 0 && (
              <>
                <span key={count} className="pop display flex size-5 items-center justify-center rounded-full bg-lime text-xs font-extrabold text-ink">{count}</span>
                <Money value={subtotal} className="display font-extrabold" />
              </>
            )}
          </button>
        </div>
      </header>

      <section className="relative overflow-hidden bg-ink text-white">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 size-72 rounded-full bg-brand/70 blur-3xl" />
        <div className="relative mx-auto max-w-2xl px-4 pb-6 pt-6">
          <div className="flex items-center gap-4">
            <StoreAvatar name={store.name} logoUrl={store.logo_url} className="size-20 rounded-3xl text-4xl ring-4 ring-white/15" />
            <div className="min-w-0">
              <h1 className="display text-3xl font-extrabold leading-tight sm:text-4xl">{store.name}</h1>
              {store.description && <p className="mt-1 line-clamp-3 text-sm text-white/75">{store.description}</p>}
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm font-semibold">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 ring-1 ${status.open ? "bg-green/25 ring-green/50" : "bg-red/25 ring-red/50"}`}>
              <span className={`size-2 rounded-full ${status.open ? "bg-lime" : "bg-red"}`} aria-hidden />
              <Clock size={14} aria-hidden /> {status.label}
            </span>
            {store.pickup_enabled && <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1.5 ring-1 ring-white/20"><StoreIcon size={14} aria-hidden /> Recojo</span>}
            {store.delivery_enabled && <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1.5 ring-1 ring-white/20"><MapPin size={14} aria-hidden /> Envío {store.delivery_fee > 0 ? formatBs(store.delivery_fee) : "gratis"}</span>}
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-2xl px-4 py-5">
        {products.length === 0 ? (
          <p className="card p-6 text-center text-ink-2">Esta tienda aún no tiene productos. Vuelve pronto.</p>
        ) : (
          <>
            {(showSearch || categories.length > 0) && (
              <div className="sticky top-[57px] z-20 -mx-4 space-y-2 bg-bg/90 px-4 pb-3 pt-1 backdrop-blur">
                {showSearch && (
                  <div className="relative">
                    <Search size={18} aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
                    <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar en el menú" aria-label="Buscar productos" className="input pl-10" />
                    {query && <button onClick={() => setQuery("")} aria-label="Borrar búsqueda" className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-ink-2 hover:bg-line"><X size={16} aria-hidden /></button>}
                  </div>
                )}
                {categories.length > 0 && (
                  <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="tablist" aria-label="Categorías">
                    {[{ id: null, name: "Todo" }, ...categories].map((c) => (
                      <button key={c.id ?? "all"} role="tab" aria-selected={cat === c.id} onClick={() => setCat(c.id)}
                        className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${cat === c.id ? "bg-ink text-white" : "bg-surface text-ink-2 ring-1 ring-line-strong hover:text-ink"}`}>
                        {c.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {shown.length === 0 ? (
              <p className="card mt-3 p-6 text-center text-ink-2">No encontramos productos con ese filtro.</p>
            ) : (
              <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {shown.map((p, i) => {
                  const qty = cart[p.id] ?? 0;
                  const soldOut = p.stock === 0;
                  const atMax = qty >= maxFor(p);
                  const onSale = p.compare_price !== null && p.compare_price > p.price;
                  return (
                    <li key={p.id}
                      className={`card rise flex flex-col overflow-hidden transition-[box-shadow,border-color] ${qty ? "border-brand shadow-[0_0_0_3px_var(--brand-soft)]" : ""} ${soldOut ? "opacity-70" : ""}`}
                      style={{ animationDelay: `${Math.min(i, 8) * 45}ms` }}>
                      <div className="relative aspect-[4/3] bg-brand-soft">
                        {p.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.image_url} alt={p.name} loading="lazy" className={`size-full object-cover ${soldOut ? "grayscale" : ""}`} />
                        ) : (
                          <div className="flex size-full items-center justify-center text-brand/50"><ShoppingBag size={32} aria-hidden /></div>
                        )}
                        <div className="absolute left-2 top-2 flex flex-col items-start gap-1">
                          {soldOut && <span className="badge badge-red shadow">Agotado</span>}
                          {!soldOut && onSale && <span className="badge shadow" style={{ background: "var(--lime)", color: "var(--ink)" }}>Oferta</span>}
                          {!soldOut && p.stock !== null && p.stock <= 5 && <span className="badge badge-amber shadow">Quedan {p.stock}</span>}
                        </div>
                        {qty > 0 && <span key={qty} className="pop display absolute right-2 top-2 flex size-8 items-center justify-center rounded-full bg-brand text-base font-extrabold text-white shadow-md">{qty}</span>}
                      </div>
                      <div className="flex flex-1 flex-col gap-2 p-3">
                        <div className="min-w-0">
                          <p className="font-semibold leading-snug">{p.name}</p>
                          {p.description && <p className="line-clamp-2 text-xs text-ink-2">{p.description}</p>}
                        </div>
                        <p className="display mt-auto text-xl font-extrabold">
                          {formatBs(p.price)}
                          {onSale && <span className="ml-1.5 text-sm font-semibold text-ink-3 line-through">{formatBs(p.compare_price!)}</span>}
                        </p>
                        {soldOut ? (
                          <button disabled className="btn btn-soft btn-sm w-full">Agotado</button>
                        ) : qty === 0 ? (
                          <button onClick={() => add(p)} className="btn btn-primary btn-sm w-full" aria-label={`Agregar ${p.name}`}>
                            <Plus size={16} aria-hidden /> Agregar
                          </button>
                        ) : (
                          <Stepper qty={qty} name={p.name} atMax={atMax} onChange={(d) => change(p, d)} />
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}

        <p className="mt-10 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-ink-3">
          <span className="inline-flex items-center gap-2"><LogoMark size={18} /> Tienda hecha con Pedilo</span>
          <a href="/privacidad" target="_blank" className="font-semibold underline-offset-2 hover:text-brand hover:underline">Privacidad</a>
          <a href="/terminos" target="_blank" className="font-semibold underline-offset-2 hover:text-brand hover:underline">Términos</a>
        </p>
      </main>

      {/* WhatsApp de ESTA tienda (el número que configuró en su perfil) */}
      <a href={waHello} target="_blank" rel="noreferrer" aria-label={`Escribir por WhatsApp a ${store.name}`}
        className="group fixed bottom-5 right-4 z-20 flex size-14 items-center justify-center rounded-full bg-[#25d366] text-white shadow-[0_14px_30px_-8px_rgba(18,140,70,.7)] transition-transform hover:scale-105 active:scale-95"
        style={{ animation: "ring 2.4s ease-out infinite" }}>
        <WhatsAppIcon size={30} />
        <span className="pointer-events-none absolute right-16 hidden whitespace-nowrap rounded-xl bg-ink px-3 py-1.5 text-sm font-semibold opacity-0 transition-opacity group-hover:opacity-100 sm:block">
          Escríbenos por WhatsApp
        </span>
      </a>

      {/* Ventana del pedido */}
      <dialog ref={dialogRef} className="cart-dialog" aria-labelledby="cart-title"
        onClick={(e) => { if (e.target === dialogRef.current) closeCart(); }}>
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 id="cart-title" className="display text-2xl font-extrabold">Tu pedido</h2>
          <button onClick={closeCart} aria-label="Cerrar" className="btn btn-ghost !min-h-10 size-10 !p-0"><X size={22} aria-hidden /></button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4">
          {lines.length === 0 ? (
            <div className="py-10 text-center">
              <span className="mx-auto flex size-16 items-center justify-center rounded-3xl bg-brand-soft text-brand"><ShoppingBag size={30} aria-hidden /></span>
              <p className="display mt-4 text-xl font-bold">Tu pedido está vacío</p>
              <p className="mt-1 text-ink-2">Agrega productos del menú para empezar.</p>
              <button onClick={closeCart} className="btn btn-primary mt-5">Ver el menú</button>
            </div>
          ) : (
            <>
              <ul className="divide-y divide-line">
                {lines.map((l) => {
                  const p = byId.get(l.productId)!;
                  return (
                    <li key={l.productId} className="flex items-center gap-3 py-3">
                      {p.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.image_url} alt="" className="size-14 shrink-0 rounded-xl object-cover" />
                      ) : (
                        <span className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand"><ShoppingBag size={20} aria-hidden /></span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{p.name}</p>
                        <p className="tnum text-sm text-ink-2">{formatBs(p.price)} c/u</p>
                      </div>
                      <div className="flex flex-col items-end gap-1.5">
                        <span className="display font-extrabold">{formatBs(p.price * l.quantity)}</span>
                        <div className="flex items-center gap-1">
                          <button onClick={() => change(p, -1)} aria-label={`Quitar uno de ${p.name}`} className="flex size-8 items-center justify-center rounded-lg bg-bg text-ink-2 transition-transform active:scale-90">
                            {l.quantity === 1 ? <Trash2 size={15} aria-hidden /> : <Minus size={15} aria-hidden />}
                          </button>
                          <span className="display w-6 text-center font-extrabold">{l.quantity}</span>
                          <button onClick={() => change(p, 1)} disabled={l.quantity >= maxFor(p)} aria-label={`Agregar uno de ${p.name}`} className="flex size-8 items-center justify-center rounded-lg bg-brand text-white transition-transform active:scale-90 disabled:opacity-40"><Plus size={15} aria-hidden /></button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <form id="order-form" onSubmit={submit} className="mt-4 space-y-4">
                {/* Cupón */}
                <div>
                  <label htmlFor="c-coupon" className="label">¿Tienes un cupón?</label>
                  <div className="flex gap-2">
                    <input id="c-coupon" value={couponInput} onChange={(e) => setCouponInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (couponInput) applyCoupon(); } }}
                      placeholder="CÓDIGO" disabled={!!applied} className="input display font-bold tracking-wider" />
                    {applied ? (
                      <button type="button" onClick={() => { setApplied(null); setDiscount(0); setCouponMsg(null); setCouponInput(""); }} className="btn btn-soft">Quitar</button>
                    ) : (
                      <button type="button" onClick={applyCoupon} disabled={!couponInput || checking} className="btn btn-dark">
                        {checking ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Tag size={16} aria-hidden />} Aplicar
                      </button>
                    )}
                  </div>
                  {couponMsg && <p role="status" className={`mt-1.5 text-sm font-medium ${couponMsg.ok ? "text-green-ink" : "text-red-ink"}`}>{couponMsg.text}</p>}
                </div>

                {/* Entrega */}
                {store.pickup_enabled && store.delivery_enabled ? (
                  <fieldset>
                    <legend className="label">¿Cómo lo recibes?</legend>
                    <div className="grid grid-cols-2 gap-2">
                      {([["pickup", "Recojo en el local", "Gratis"], ["delivery", "Envío a domicilio", store.delivery_fee > 0 ? `+ ${formatBs(store.delivery_fee)}` : "Gratis"]] as const).map(([k, l, s]) => (
                        <label key={k} className={`cursor-pointer rounded-2xl border-2 p-3 transition-colors ${delivery === k ? "border-brand bg-brand-soft" : "border-line-strong hover:border-ink-3"}`}>
                          <input type="radio" name="delivery" value={k} checked={delivery === k} onChange={() => setDelivery(k)} className="sr-only" />
                          <span className="block text-sm font-bold">{l}</span>
                          <span className="block text-xs text-ink-2">{s}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                ) : (
                  <p className="rounded-2xl bg-bg px-4 py-3 text-sm font-medium">
                    {store.delivery_enabled ? `Solo envío a domicilio${store.delivery_fee > 0 ? ` (+ ${formatBs(store.delivery_fee)})` : " (gratis)"}.` : "Recojo en el local."}
                  </p>
                )}
                {delivery === "delivery" && (
                  <div>
                    <label htmlFor="c-addr" className="label">Dirección de entrega</label>
                    <textarea id="c-addr" value={address} onChange={(e) => setAddress(e.target.value)} rows={2} placeholder="Calle, número, zona y una referencia" className="input" />
                  </div>
                )}

                <div>
                  <label htmlFor="c-name" className="label">Tu nombre</label>
                  <input id="c-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="Ej. María Pérez" className="input" />
                </div>
                <div>
                  <label htmlFor="c-phone" className="label">Tu celular <span className="font-normal text-ink-2">(opcional)</span></label>
                  <input id="c-phone" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="71234567" className="input" />
                </div>
                <div>
                  <label htmlFor="c-note" className="label">Nota para el vendedor <span className="font-normal text-ink-2">(opcional)</span></label>
                  <textarea id="c-note" value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Hora de entrega, sin picante…" className="input" />
                </div>

                {store.qr_url && (
                  <details className="group rounded-2xl bg-bg p-4">
                    <summary className="flex cursor-pointer list-none items-center justify-between font-semibold">
                      Ver QR para pagar
                      <ChevronDown size={18} className="transition-transform group-open:rotate-180" aria-hidden />
                    </summary>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={store.qr_url} alt="QR de cobro del vendedor" className="mx-auto mt-3 w-56 rounded-2xl bg-white p-2" />
                    <p className="mt-2 text-center text-sm text-ink-2">Paga y envía el comprobante por WhatsApp.</p>
                  </details>
                )}

                {!status.open && <p role="alert" className="rounded-2xl bg-amber-soft px-4 py-3 text-sm font-medium text-amber-ink">{status.label}. Puedes armar tu pedido, pero no enviarlo hasta que abra.</p>}
                {error && <p role="alert" className="rounded-2xl bg-red-soft px-4 py-3 text-sm font-medium text-red-ink">{error}</p>}
              </form>
            </>
          )}
        </div>

        {lines.length > 0 && (
          <div className="border-t border-line bg-surface px-5 pb-5 pt-4">
            <dl className="mb-3 space-y-1 text-sm">
              {(discount > 0 || fee > 0) && <div className="flex justify-between text-ink-2"><dt>Subtotal</dt><dd className="tnum">{formatBs(subtotal)}</dd></div>}
              {discount > 0 && <div className="flex justify-between font-semibold text-green-ink"><dt>Cupón {applied}</dt><dd className="tnum">−{formatBs(discount)}</dd></div>}
              {fee > 0 && <div className="flex justify-between text-ink-2"><dt>Envío</dt><dd className="tnum">+{formatBs(fee)}</dd></div>}
              <div className="flex items-end justify-between pt-1">
                <dt className="font-semibold text-ink-2">Total a pagar</dt>
                <dd><Money value={total} className="display text-3xl font-extrabold" /></dd>
              </div>
            </dl>
            <button form="order-form" disabled={pending || sent || !status.open} className="btn btn-primary w-full !min-h-14 text-base">
              {pending || sent ? <Loader2 size={20} className="animate-spin" aria-hidden /> : <WhatsAppIcon size={20} />}
              {sent ? "Abriendo WhatsApp…" : pending ? "Registrando pedido…" : status.open ? "Enviar pedido por WhatsApp" : "Tienda cerrada"}
            </button>
            <p className="mt-2 text-center text-xs text-ink-2">
              Usamos tu nombre y celular solo para tu pedido. <a href="/privacidad" target="_blank" className="font-semibold underline hover:text-brand">Ver privacidad</a>
            </p>
          </div>
        )}
      </dialog>
    </div>
  );
}

function Stepper({ qty, name, atMax, onChange }: { qty: number; name: string; atMax: boolean; onChange: (d: number) => void }) {
  return (
    <div className="flex items-center justify-between rounded-xl bg-brand-soft p-1" role="group" aria-label={`Cantidad de ${name}`}>
      <button onClick={() => onChange(-1)} aria-label={`Quitar uno de ${name}`} className="flex size-9 items-center justify-center rounded-lg bg-surface text-brand-ink shadow-sm transition-transform active:scale-90"><Minus size={17} aria-hidden /></button>
      <span className="display text-lg font-extrabold text-brand-ink" aria-live="polite">{qty}</span>
      <button onClick={() => onChange(1)} disabled={atMax} aria-label={`Agregar uno de ${name}`} className="flex size-9 items-center justify-center rounded-lg bg-brand text-white shadow-sm transition-transform active:scale-90 disabled:opacity-40"><Plus size={17} aria-hidden /></button>
    </div>
  );
}
