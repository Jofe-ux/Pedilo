import { getContext } from "@/lib/panel";
import { CouponManager, type Coupon } from "../_components/coupon-manager";

export const instant = false;

export default async function PromosPage() {
  const { supabase, store } = await getContext();
  if (!store) return null;
  const { data } = await supabase
    .from("coupons")
    .select("id, code, kind, value, min_total, max_uses, uses, expires_at, active")
    .eq("store_id", store.id)
    .order("created_at", { ascending: false });
  const coupons = (data ?? []).map((c) => ({ ...c, value: Number(c.value), min_total: Number(c.min_total) })) as Coupon[];
  return <CouponManager storeId={store.id} coupons={coupons} />;
}
