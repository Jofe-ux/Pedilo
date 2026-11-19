import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getServerClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { STORE_COLUMNS, type PlanUsage, type Store } from "@/lib/types";

export type OwnStore = Store & { plan: "free" | "pro"; plan_until: string | null };

// Usuario + su tienda (una por vendedor). Los administradores no tienen panel de tienda:
// se les envía directo a /admin. Se cachea por solicitud.
export const getContext = cache(async () => {
  // El panel es siempre por-solicitud: evita que Next intente prerenderizarlo
  // (Supabase usa Date.now() al validar la sesión).
  await connection();
  const supabase = await getServerClient();
  const user = await getSessionUser(supabase);
  if (!user) redirect("/login");

  // Las dos consultas salen a la vez (antes eran una tras otra).
  const [{ data: isAdmin }, { data: store, error }] = await Promise.all([
    supabase.rpc("is_admin"),
    supabase
      .from("stores")
      .select(`${STORE_COLUMNS}, plan, plan_until`)
      .eq("owner_id", user.id)
      .order("created_at")
      .limit(1)
      .maybeSingle<OwnStore>(),
  ]);
  if (isAdmin === true) redirect("/admin");
  // Si la consulta falla (p. ej. falta correr una migración), no tratamos al usuario
  // como "sin tienda": evitaría crear una tienda duplicada.
  if (error) {
    throw new Error(`No se pudo leer tu tienda: ${error.message}. ¿Ejecutaste las migraciones 0002 y 0003 en Supabase?`);
  }

  const proActive = !!store && store.plan === "pro" && (!store.plan_until || new Date(store.plan_until) > new Date());
  return { supabase, user, store, plan: (proActive ? "pro" : "free") as "free" | "pro" };
});

export async function getUsage(storeId: string): Promise<PlanUsage | null> {
  const { supabase } = await getContext();
  const { data } = await supabase.rpc("store_usage", { p_store_id: storeId });
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return null;
  return {
    ...row,
    products_count: Number(row.products_count),
    orders_month: Number(row.orders_month),
  } as PlanUsage;
}

const TZ = "America/La_Paz"; // UTC-4 todo el año

export function laPazToday(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: TZ }); // YYYY-MM-DD
}

export function dayRange(day: string) {
  const start = new Date(`${day}T00:00:00-04:00`);
  const end = new Date(start.getTime() + 24 * 3600 * 1000);
  return { start: start.toISOString(), end: end.toISOString() };
}

/** Instante (ISO) de hace n días. */
export function daysAgoIso(n: number): string {
  return new Date(Date.now() - n * 864e5).toISOString();
}

/** Fecha (YYYY-MM-DD, hora de La Paz) de un instante. */
export function laPazDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: TZ });
}

/** Lista de los últimos n días terminando hoy, como YYYY-MM-DD. */
export function lastDays(n: number): string[] {
  const out: string[] = [];
  const base = new Date(`${laPazToday()}T12:00:00-04:00`).getTime();
  for (let i = n - 1; i >= 0; i--) out.push(new Date(base - i * 864e5).toLocaleDateString("en-CA", { timeZone: TZ }));
  return out;
}
