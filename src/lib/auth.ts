import type { SupabaseClient } from "@supabase/supabase-js";

export type SessionUser = { id: string; email: string | null; name: string | null };

/**
 * Usuario de la sesión leyendo el token JWT (se verifica localmente con las llaves
 * públicas de Supabase), sin viajar a la red como hace getUser(). Es mucho más rápido.
 */
export async function getSessionUser(supabase: SupabaseClient): Promise<SessionUser | null> {
  const { data } = await supabase.auth.getClaims();
  const c = data?.claims;
  if (!c?.sub) return null;
  const meta = (c.user_metadata ?? {}) as { name?: unknown };
  return {
    id: c.sub,
    email: typeof c.email === "string" ? c.email : null,
    name: typeof meta.name === "string" && meta.name.trim() ? meta.name.trim() : null,
  };
}
