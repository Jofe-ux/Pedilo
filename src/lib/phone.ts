/** Acepta 71234567, +591 71234567 o 591-71234567 y devuelve 59171234567 (formato de wa.me). */
export function normalizePhone(raw: string): string {
  const d = raw.replace(/\D/g, "");
  return d.length === 8 ? `591${d}` : d;
}

/** Es un número válido para WhatsApp: 8 a 15 dígitos con código de país. */
export const isValidPhone = (whatsapp: string) => /^[0-9]{8,15}$/.test(whatsapp);

/** Para mostrar en un campo que ya trae el prefijo "+591": quita el 591 de Bolivia. */
export function localPhone(whatsapp: string | null | undefined): string {
  const d = (whatsapp ?? "").replace(/\D/g, "");
  return d.length === 11 && d.startsWith("591") ? d.slice(3) : d;
}
