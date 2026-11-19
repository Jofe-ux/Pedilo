import { createClient } from "@supabase/supabase-js";

// Cliente sin sesión, para la tienda pública (lectura de catálogo y crear pedidos vía RPC).
export function getPublicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error(
      "Faltan NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY. Copia .env.example a .env.local.",
    );
  }
  return createClient(url, key, { auth: { persistSession: false } });
}
