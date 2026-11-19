export const DAYS = [
  ["mon", "Lunes"], ["tue", "Martes"], ["wed", "Miércoles"], ["thu", "Jueves"],
  ["fri", "Viernes"], ["sat", "Sábado"], ["sun", "Domingo"],
] as const;

export type DayKey = (typeof DAYS)[number][0];
export type Hours = Partial<Record<DayKey, { open: string; close: string }>>;

const BY_SHORT: Record<string, DayKey> = { Mon: "mon", Tue: "tue", Wed: "wed", Thu: "thu", Fri: "fri", Sat: "sat", Sun: "sun" };
const ORDER: DayKey[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const NAME = Object.fromEntries(DAYS) as Record<DayKey, string>;

function laPaz(now: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/La_Paz", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const hh = get("hour") === "24" ? "00" : get("hour");
  return { day: BY_SHORT[get("weekday")] ?? "mon", time: `${hh}:${get("minute")}` };
}

/** Estado "abierto/cerrado" con un texto listo para mostrar (hora de Bolivia). */
export function openStatus(hours: Hours | null, accepting: boolean, now = new Date()): { open: boolean; label: string } {
  if (!accepting) return { open: false, label: "Pedidos en pausa" };
  if (!hours) return { open: true, label: "Abierto" };

  const { day, time } = laPaz(now);
  const today = hours[day];
  if (today && time >= today.open && time <= today.close) {
    return { open: true, label: `Abierto hasta las ${today.close}` };
  }
  if (today && time < today.open) return { open: false, label: `Cerrado · abre hoy a las ${today.open}` };

  const start = ORDER.indexOf(day);
  for (let i = 1; i <= 7; i++) {
    const k = ORDER[(start + i) % 7];
    const h = hours[k];
    if (h) return { open: false, label: `Cerrado · abre ${i === 1 ? "mañana" : `el ${NAME[k].toLowerCase()}`} a las ${h.open}` };
  }
  return { open: false, label: "Cerrado" };
}
