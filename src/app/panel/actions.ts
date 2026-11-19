"use server";

import { getServerClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { notifyStore } from "@/lib/push";

/** Envía un aviso de prueba a los dispositivos del vendedor y explica qué falta si no llega. */
export async function sendTestPush(): Promise<{ ok: boolean; message: string }> {
  const supabase = await getServerClient();
  const user = await getSessionUser(supabase);
  if (!user) return { ok: false, message: "Tu sesión venció. Vuelve a ingresar." };

  const { data: store } = await supabase.from("stores").select("id").eq("owner_id", user.id).limit(1).maybeSingle();
  if (!store) return { ok: false, message: "Primero crea tu tienda." };

  const r = await notifyStore(store.id, { title: "Aviso de prueba", body: "Funciona: así te avisaremos de cada pedido nuevo.", url: "/panel", tag: "pedilo-test" });
  if (!r.configured) {
    return { ok: false, message: `Al servidor le falta configurar: ${r.missing.join(", ")}. Agrégalo en .env.local y reinicia.` };
  }
  if (r.sent === 0 && r.failed === 0) return { ok: false, message: "No hay ningún dispositivo con avisos activados. Pulsa “Activar” primero." };
  if (r.sent === 0) return { ok: false, message: "El aviso no se pudo entregar. Desactiva y vuelve a activar los avisos en este dispositivo." };
  return { ok: true, message: `Enviado a ${r.sent} dispositivo${r.sent > 1 ? "s" : ""}. Debería aparecer en unos segundos.` };
}
