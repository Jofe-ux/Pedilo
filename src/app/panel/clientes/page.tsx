import { daysAgoIso, getContext, laPazDate } from "@/lib/panel";
import { ClientsList, type ClientRow } from "../_components/clients-list";

export const instant = false;

export default async function ClientsPage() {
  const { supabase, store } = await getContext();
  if (!store) return null;

  const since = daysAgoIso(365);
  const { data } = await supabase
    .from("orders")
    .select("customer_name, customer_phone, total, created_at")
    .eq("store_id", store.id)
    .neq("status", "cancelled")
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(5000);

  // Un cliente = su celular (si lo dejó) o, si no, su nombre.
  const map = new Map<string, ClientRow>();
  for (const o of data ?? []) {
    const digits = (o.customer_phone ?? "").replace(/\D/g, "");
    const key = digits || `n:${o.customer_name.trim().toLowerCase()}`;
    const cur = map.get(key);
    const total = Number(o.total);
    if (cur) {
      cur.orders += 1;
      cur.spent += total;
    } else {
      map.set(key, { key, name: o.customer_name, phone: digits || null, orders: 1, spent: total, last: laPazDate(o.created_at) });
    }
  }
  const clients = [...map.values()].sort((a, b) => b.spent - a.spent);

  return <ClientsList clients={clients} storeName={store.name} slug={store.slug} />;
}
