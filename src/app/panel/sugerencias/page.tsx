import { getContext } from "@/lib/panel";
import { FeedbackView, type FeedbackItem } from "../_components/feedback-view";

export const instant = false;

export default async function FeedbackPage() {
  const { supabase, store, user } = await getContext();
  if (!store) return null;
  const { data, error } = await supabase
    .from("feedback")
    .select("id, kind, message, image_url, status, admin_reply, replied_at, reply_seen, created_at")
    .eq("store_id", store.id)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) return <p role="alert" className="card bg-red-soft p-5 text-red-ink">No se pudieron cargar tus mensajes: {error.message}. ¿Ejecutaste la migración 0005?</p>;
  return <FeedbackView storeId={store.id} userId={user.id} items={(data ?? []) as FeedbackItem[]} />;
}
