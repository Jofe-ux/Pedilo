import { getDynamicClient } from "@/lib/supabase/server";
import { AdminConsole, type AdminStore } from "./_components/admin-console";

export const instant = false;

export default async function AdminPage() {
  const supabase = await getDynamicClient();
  const { data, error } = await supabase.rpc("admin_list_stores");
  if (error) {
    return (
      <p role="alert" className="card bg-red-soft p-5 text-red-ink">
        No se pudo cargar el listado: {error.message}. ¿Ejecutaste las migraciones 0002 y 0003 en Supabase?
      </p>
    );
  }
  const stores = (data ?? []).map((s: AdminStore) => ({
    ...s,
    products_count: Number(s.products_count),
    orders_count: Number(s.orders_count),
    sales_total: Number(s.sales_total),
  })) as AdminStore[];

  return <AdminConsole stores={stores} />;
}
