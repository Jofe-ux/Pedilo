import "server-only";
import { sendNotification, setVapidDetails } from "web-push";
import { createClient } from "@supabase/supabase-js";
import { SITE_URL } from "@/lib/site";

type Payload = { title: string; body: string; url?: string; tag?: string };
export type PushResult = { configured: boolean; missing: string[]; sent: number; failed: number };

/**
 * Envía un aviso push a todos los dispositivos del vendedor.
 * Necesita NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY y SUPABASE_SERVICE_ROLE_KEY.
 * Si falta algo, no hace nada y lo informa: nunca debe romper la creación del pedido.
 */
export async function notifyStore(storeId: string, payload: Payload): Promise<PushResult> {
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;

  const missing = [
    !pub && "NEXT_PUBLIC_VAPID_PUBLIC_KEY",
    !priv && "VAPID_PRIVATE_KEY",
    !serviceKey && "SUPABASE_SERVICE_ROLE_KEY",
    !url && "NEXT_PUBLIC_SUPABASE_URL",
  ].filter(Boolean) as string[];
  if (missing.length) return { configured: false, missing, sent: 0, failed: 0 };

  let sent = 0, failed = 0;
  try {
    setVapidDetails(process.env.VAPID_SUBJECT ?? (SITE_URL || "https://pedilo.app"), pub!, priv!);
    const admin = createClient(url!, serviceKey!, { auth: { persistSession: false } });
    const { data: subs } = await admin.from("push_subscriptions").select("id, endpoint, p256dh, auth").eq("store_id", storeId);
    await Promise.all(
      (subs ?? []).map(async (s) => {
        try {
          await sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload));
          sent++;
        } catch (e) {
          failed++;
          const code = (e as { statusCode?: number }).statusCode;
          if (code === 404 || code === 410) await admin.from("push_subscriptions").delete().eq("id", s.id); // dispositivo dado de baja
        }
      }),
    );
  } catch {
    /* los avisos son opcionales */
  }
  return { configured: true, missing: [], sent, failed };
}
