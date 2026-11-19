"use server";

import { after } from "next/server";
import { getPublicClient } from "@/lib/supabase/public";
import { buildWhatsAppUrl, formatBs } from "@/lib/format";
import { notifyStore } from "@/lib/push";
import type { CartLine } from "@/lib/types";

export type PlaceOrderResult =
  | { ok: true; whatsappUrl: string }
  | { ok: false; error: string };

const toItems = (lines: CartLine[]) => lines.map((l) => ({ product_id: l.productId, quantity: l.quantity }));

// Guarda el pedido en la base de datos (precios, stock, horario y cupón validados en SQL)
// y devuelve el enlace de WhatsApp con el mensaje ya armado.
export async function placeOrder(input: {
  slug: string;
  customerName: string;
  customerPhone: string;
  note: string;
  lines: CartLine[];
  deliveryType: "pickup" | "delivery";
  deliveryAddress: string;
  coupon: string;
}): Promise<PlaceOrderResult> {
  const name = input.customerName.trim();
  if (!name) return { ok: false, error: "Escribe tu nombre." };
  if (!input.lines.length) return { ok: false, error: "Tu pedido está vacío." };
  if (input.deliveryType === "delivery" && !input.deliveryAddress.trim()) {
    return { ok: false, error: "Escribe la dirección de entrega." };
  }

  const supabase = getPublicClient();
  const { data, error } = await supabase.rpc("create_order", {
    p_slug: input.slug,
    p_customer_name: name,
    p_customer_phone: input.customerPhone,
    p_note: input.note,
    p_items: toItems(input.lines),
    p_delivery_type: input.deliveryType,
    p_delivery_address: input.deliveryAddress,
    p_coupon: input.coupon || null,
  });

  if (error || !data?.length) {
    // Los errores que lanzamos desde SQL (P0001) ya vienen en español y son seguros de mostrar.
    return { ok: false, error: error?.code === "P0001" ? error.message : "No pudimos registrar el pedido. Intenta de nuevo." };
  }
  const order = data[0] as {
    order_number: number; store_id: string; subtotal: number; discount: number;
    delivery_fee: number; total: number; whatsapp: string;
  };

  // Productos para el mensaje (solo nombres/precios públicos).
  const { data: products } = await supabase.from("products").select("id, name, price").in("id", input.lines.map((l) => l.productId));
  const byId = new Map((products ?? []).map((p) => [p.id, p]));
  const items = input.lines.flatMap((l) => {
    const p = byId.get(l.productId);
    return p ? [{ name: p.name, quantity: l.quantity, unitPrice: Number(p.price) }] : [];
  });

  // Aviso al vendedor aunque no tenga el panel abierto (no retrasa la respuesta).
  after(() =>
    notifyStore(order.store_id, {
      title: `Nuevo pedido #${order.order_number}`,
      body: `${name} · ${formatBs(Number(order.total))}`,
      url: "/panel",
      tag: "pedilo-order",
    }),
  );

  return {
    ok: true,
    whatsappUrl: buildWhatsAppUrl({
      whatsapp: order.whatsapp,
      orderNumber: order.order_number,
      customerName: name,
      items,
      subtotal: Number(order.subtotal),
      discount: Number(order.discount),
      couponCode: input.coupon ? input.coupon.trim().toUpperCase() : null,
      deliveryFee: Number(order.delivery_fee),
      deliveryType: input.deliveryType,
      deliveryAddress: input.deliveryAddress.trim(),
      total: Number(order.total),
      note: input.note.trim() || null,
    }),
  };
}

// Vista previa del cupón (no lo consume).
export async function checkCoupon(input: { slug: string; code: string; lines: CartLine[] }): Promise<
  { ok: true; discount: number } | { ok: false; error: string }
> {
  const code = input.code.trim();
  if (!code) return { ok: false, error: "Escribe un código." };
  const { data, error } = await getPublicClient().rpc("check_coupon", {
    p_slug: input.slug, p_code: code, p_items: toItems(input.lines),
  });
  const row = Array.isArray(data) ? data[0] : data;
  if (error || !row) return { ok: false, error: "No pudimos revisar el cupón. Intenta de nuevo." };
  if (row.error) return { ok: false, error: row.error as string };
  return { ok: true, discount: Number(row.discount) };
}
