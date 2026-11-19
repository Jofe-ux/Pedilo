import { getDynamicClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { SettingsForm } from "../_components/settings-form";

export const instant = false;

export default async function SettingsPage() {
  const supabase = await getDynamicClient();
  const [user, { data: settings }, { data: limits }] = await Promise.all([
    getSessionUser(supabase),
    supabase.from("platform_settings").select("key, value"),
    supabase.from("plan_limits").select("plan, max_products, max_orders_month"),
  ]);
  const s = Object.fromEntries((settings ?? []).map((r) => [r.key, r.value])) as Record<string, string>;
  const free = (limits ?? []).find((l) => l.plan === "free");
  const pro = (limits ?? []).find((l) => l.plan === "pro");
  return (
    <SettingsForm
      userId={user!.id}
      price={Number(s.pro_price ?? 40)}
      days={Number(s.pro_days ?? 30)}
      qrUrl={s.pro_qr_url || null}
      free={{ products: free?.max_products ?? null, orders: free?.max_orders_month ?? null }}
      pro={{ products: pro?.max_products ?? null, orders: pro?.max_orders_month ?? null }}
    />
  );
}
