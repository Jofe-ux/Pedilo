import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";

/**
 * Cliente para páginas del panel y del admin. Primero declara la página como "por solicitud"
 * (si no, Next intenta pre-generarla y falla porque Supabase usa Date.now() al validar la sesión).
 */
export async function getDynamicClient() {
  await connection();
  return getServerClient();
}

// Cliente con la sesión del vendedor (cookies). Respeta RLS.
export async function getServerClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll(list) {
          try {
            list.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Llamado desde un Server Component: el proxy ya refresca la sesión.
          }
        },
      },
    },
  );
}
