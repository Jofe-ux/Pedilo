"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { toast } from "sonner";
import { Check, Copy, Download, Share2 } from "lucide-react";
import { siteOrigin } from "@/lib/site";

// Link público de la tienda + QR para imprimir o pegar en el puesto.
export function ShareLink({ slug, storeName }: { slug: string; storeName: string }) {
  const [qr, setQr] = useState("");
  const [copied, setCopied] = useState(false);
  const url = `${siteOrigin()}/${slug}`;

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(`${siteOrigin()}/${slug}`, { width: 640, margin: 2, color: { dark: "#11112b" } }).then(
      (data) => !cancelled && setQr(data),
    );
    return () => { cancelled = true; };
  }, [slug]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Link copiado.");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("No se pudo copiar automáticamente.");
    }
  }

  return (
    <section className="card grid gap-5 p-5 sm:grid-cols-[1fr_auto] sm:items-center">
      <div>
        <h2 className="display text-2xl font-extrabold">Comparte tu tienda</h2>
        <p className="mb-3 mt-1 text-ink-2">Pega este link en tu estado de WhatsApp, Facebook o Instagram.</p>
        <p className="break-all rounded-2xl bg-brand-soft px-4 py-3 font-semibold text-brand-ink" suppressHydrationWarning>{url}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button onClick={copy} className="btn btn-primary">
            {copied ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}
            {copied ? "¡Copiado!" : "Copiar link"}
          </button>
          <a className="btn btn-soft" target="_blank" rel="noreferrer"
            href={`https://wa.me/?text=${encodeURIComponent(`Mira la tienda de ${storeName} y haz tu pedido aquí: ${url}`)}`}>
            <Share2 size={18} aria-hidden /> Enviar por WhatsApp
          </a>
        </div>
      </div>

      <div className="mx-auto text-center">
        {qr ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={qr} alt={`Código QR de la tienda ${storeName}`} className="size-40 rounded-2xl border border-line bg-white p-1.5" />
        ) : (
          <div className="skeleton size-40" />
        )}
        {qr && (
          <a href={qr} download={`qr-${slug}.png`} className="btn btn-soft btn-sm mt-2">
            <Download size={15} aria-hidden /> Descargar QR
          </a>
        )}
        <p className="mx-auto mt-1 max-w-40 text-xs text-ink-2">Imprímelo y pégalo en tu puesto.</p>
      </div>
    </section>
  );
}
