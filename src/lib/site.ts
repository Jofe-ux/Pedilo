// Dirección pública de la app. En producción define NEXT_PUBLIC_SITE_URL (ej. https://pedilo.app).
// Es tolerante: acepta el valor sin "https://", con "/" al final, y si es inválido lo ignora
// (un valor mal escrito nunca debe romper el despliegue).
function parseSiteUrl(raw: string): URL | null {
  const value = raw.trim();
  if (!value) return null;
  try {
    return new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }
}

const parsed = parseSiteUrl(process.env.NEXT_PUBLIC_SITE_URL ?? "");

export const SITE_URL = parsed ? parsed.origin : "";
export const SITE_HOST = parsed ? parsed.host : "pedilo.app";

/** Origen a usar para armar links de tienda: el configurado, o el del navegador. */
export function siteOrigin(): string {
  if (SITE_URL) return SITE_URL;
  return typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
}
