import type { Hours } from "./hours";

export type Store = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  whatsapp: string;
  qr_url: string | null;
  logo_url: string | null;
  hours: Hours | null;
  accepting_orders: boolean;
  pickup_enabled: boolean;
  delivery_enabled: boolean;
  delivery_fee: number;
};

export type Product = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  stock: number | null;
  compare_price: number | null;
  category_id: string | null;
};

export type Category = { id: string; name: string; position: number };

export type CartLine = { productId: string; quantity: number };

export type PlanUsage = {
  plan: "free" | "pro";
  plan_until: string | null;
  max_products: number | null;
  max_orders_month: number | null;
  products_count: number;
  orders_month: number;
};

export const STORE_COLUMNS =
  "id, slug, name, description, whatsapp, qr_url, logo_url, hours, accepting_orders, pickup_enabled, delivery_enabled, delivery_fee";
export const PRODUCT_COLUMNS = "id, name, description, price, image_url, stock, compare_price, category_id";
