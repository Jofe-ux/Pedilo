import { getContext, getUsage } from "@/lib/panel";
import { ProductManager, type OwnProduct } from "../_components/product-manager";
import type { Category } from "@/lib/types";

export const instant = false;

export default async function ProductsPage() {
  const { supabase, user, store } = await getContext();
  if (!store) return null;
  const [{ data: products }, { data: categories }, usage] = await Promise.all([
    supabase
      .from("products")
      .select("id, name, description, price, image_url, active, stock, compare_price, category_id")
      .eq("store_id", store.id)
      .order("created_at", { ascending: false }),
    supabase.from("categories").select("id, name, position").eq("store_id", store.id).order("position").order("created_at"),
    getUsage(store.id),
  ]);
  const list = (products ?? []).map((p) => ({
    ...p,
    price: Number(p.price),
    compare_price: p.compare_price === null ? null : Number(p.compare_price),
  })) as OwnProduct[];
  return (
    <ProductManager
      storeId={store.id}
      userId={user.id}
      products={list}
      categories={(categories ?? []) as Category[]}
      usage={usage}
    />
  );
}
