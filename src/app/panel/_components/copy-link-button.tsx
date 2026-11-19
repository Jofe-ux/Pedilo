"use client";

import { useState } from "react";
import { Check, Link2 } from "lucide-react";
import { toast } from "sonner";
import { siteOrigin } from "@/lib/site";

export function CopyLinkButton({ slug }: { slug: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      className="btn btn-soft btn-sm"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(`${siteOrigin()}/${slug}`);
          setDone(true);
          toast.success("Link copiado. Pégalo en WhatsApp o Facebook.");
          setTimeout(() => setDone(false), 1800);
        } catch {
          toast.error("No se pudo copiar. Cópialo desde “Mi tienda”.");
        }
      }}
    >
      {done ? <Check size={16} aria-hidden /> : <Link2 size={16} aria-hidden />}
      <span className="hidden sm:inline">{done ? "Copiado" : "Copiar link"}</span>
      <span className="sm:hidden">{done ? "Listo" : "Link"}</span>
    </button>
  );
}
