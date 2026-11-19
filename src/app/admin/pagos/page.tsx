import { getDynamicClient } from "@/lib/supabase/server";
import { PaymentsList, type PaymentRow } from "../_components/payments-list";

export const instant = false;

export default async function PaymentsPage() {
  const supabase = await getDynamicClient();
  const [{ data }, { data: settings }] = await Promise.all([
    supabase
      .from("subscription_requests")
      .select("id, status, admin_note, created_at, reviewed_at, receipt_url, amount, stores(name, slug, whatsapp)")
      .order("created_at", { ascending: false })
      .limit(60),
    supabase.from("platform_settings").select("key, value"),
  ]);
  const s = Object.fromEntries((settings ?? []).map((r) => [r.key, r.value])) as Record<string, string>;
  const rows = (data ?? []).map((r) => ({
    ...r,
    amount: r.amount === null ? null : Number(r.amount),
    store: Array.isArray(r.stores) ? r.stores[0] : r.stores,
  })) as unknown as PaymentRow[];
  return <PaymentsList rows={rows} price={Number(s.pro_price ?? 40)} days={Number(s.pro_days ?? 30)} />;
}
