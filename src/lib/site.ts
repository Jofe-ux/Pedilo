// Dirección pública de la app. En producción define NEXT_PUBLIC_SITE_URL (ej. https://pedilo.app).
const RAW = (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim().replace(/\/+$/, "");

export const SITE_URL = RAW;
export const SITE_HOST = RAW ? new URL(RAW).host : "pedilo.app";

/** Origen a usar para armar links de tienda: el configurado, o el del navegador. */
export function siteOrigin(): string {
  if (RAW) return RAW;
  return typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
}
