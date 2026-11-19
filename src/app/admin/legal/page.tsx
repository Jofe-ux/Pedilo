import { getDynamicClient } from "@/lib/supabase/server";
import { LegalEditor, type LegalDocRow } from "../_components/legal-editor";

export const instant = false;

export default async function LegalAdminPage() {
  const supabase = await getDynamicClient();
  const { data, error } = await supabase.from("legal_pages").select("slug, title, content, updated_at");
  if (error) return <p role="alert" className="card bg-red-soft p-5 text-red-ink">No se pudo cargar: {error.message}. ¿Ejecutaste la migración 0006?</p>;
  const docs = (data ?? []) as LegalDocRow[];
  return <LegalEditor docs={docs} />;
}
