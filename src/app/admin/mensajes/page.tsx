import { getDynamicClient } from "@/lib/supabase/server";
import { MessagesInbox, type MessageRow } from "../_components/messages-inbox";

export const instant = false;

export default async function MessagesPage() {
  const supabase = await getDynamicClient();
  const { data, error } = await supabase
    .from("feedback")
    .select("id, kind, message, image_url, status, admin_reply, replied_at, created_at, stores(name, slug, whatsapp)")
    .order("created_at", { ascending: false })
    .limit(150);
  if (error) return <p role="alert" className="card bg-red-soft p-5 text-red-ink">No se pudo cargar: {error.message}. ¿Ejecutaste la migración 0005?</p>;
  const rows = (data ?? []).map((r) => ({ ...r, store: Array.isArray(r.stores) ? r.stores[0] : r.stores })) as unknown as MessageRow[];
  return <MessagesInbox rows={rows} />;
}
