import { dayRange, getContext, getUsage, laPazToday } from "@/lib/panel";
import { TodayView, type OrderRow, type Closing } from "./_components/today-view";

// El panel depende de la sesión: es normal que la navegación espere datos.
export const instant = false;

export default async function TodayPage() {
  const { supabase, store } = await getContext();
  if (!store) return null;

  const day = laPazToday();
  const { start, end } = dayRange(day);

  const [{ data: orders }, { data: closings }, { count: productCount }, usage] = await Promise.all([
    supabase
      .from("orders")
      .select("id, number, customer_name, customer_phone, note, total, status, paid, created_at, delivery_type, delivery_address, delivery_fee, discount, coupon_code, order_items(name, quantity, unit_price)")
      .eq("store_id", store.id)
      .gte("created_at", start)
      .lt("created_at", end)
      .order("created_at", { ascending: false }),
    supabase
      .from("daily_closings")
      .select("day, orders_count, total_sales, total_paid, total_pending")
      .eq("store_id", store.id)
      .order("day", { ascending: false })
      .limit(7),
    supabase.from("products").select("id", { count: "exact", head: true }).eq("store_id", store.id),
    getUsage(store.id),
  ]);

  return (
    <TodayView
      storeName={store.name}
      whatsapp={store.whatsapp}
      storeId={store.id}
      day={day}
      productCount={productCount ?? 0}
      hasQr={!!store.qr_url}
      usage={usage}
      orders={(orders ?? []).map((o) => ({ ...o, total: Number(o.total), delivery_fee: Number(o.delivery_fee), discount: Number(o.discount) })) as OrderRow[]}
      closings={(closings ?? []).map((c) => ({
        ...c,
        total_sales: Number(c.total_sales),
        total_paid: Number(c.total_paid),
        total_pending: Number(c.total_pending),
      })) as Closing[]}
    />
  );
}
