import { getContext, getUsage } from "@/lib/panel";
import { PlanView, type SubRequest } from "../_components/plan-view";

export const instant = false;

export default async function PlanPage() {
  const { supabase, store, plan } = await getContext();
  if (!store) return null;

  const [usage, { data: settings }, { data: limits }, { data: requests }] = await Promise.all([
    getUsage(store.id),
    supabase.from("platform_settings").select("key, value"),
    supabase.from("plan_limits").select("plan, max_products, max_orders_month"),
    supabase
      .from("subscription_requests")
      .select("id, status, admin_note, created_at, receipt_url")
      .eq("store_id", store.id)
      .order("created_at", { ascending: false })
      .limit(5),
  ]);
  const s = Object.fromEntries((settings ?? []).map((r) => [r.key, r.value])) as Record<string, string>;

  return (
    <PlanView
      storeId={store.id}
      plan={plan}
      planUntil={store.plan_until}
      usage={usage}
      price={Number(s.pro_price ?? 40)}
      days={Number(s.pro_days ?? 30)}
      qrUrl={s.pro_qr_url || null}
      limits={{
        free: { products: (limits ?? []).find((l) => l.plan === "free")?.max_products ?? null, orders: (limits ?? []).find((l) => l.plan === "free")?.max_orders_month ?? null },
        pro: { products: (limits ?? []).find((l) => l.plan === "pro")?.max_products ?? null, orders: (limits ?? []).find((l) => l.plan === "pro")?.max_orders_month ?? null },
      }}
      requests={(requests ?? []) as SubRequest[]}
    />
  );
}
