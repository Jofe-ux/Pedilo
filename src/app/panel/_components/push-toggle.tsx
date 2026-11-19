"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Bell, BellOff, Loader2, Send } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/browser";
import { sendTestPush } from "../actions";

const VAPID = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

type State = "loading" | "unsupported" | "off" | "on" | "denied";

function toKey(b64: string): Uint8Array<ArrayBuffer> {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export function PushToggle({ variant, storeId }: { variant: "card" | "row"; storeId: string }) {
  const [state, setState] = useState<State>("loading");
  const [busy, setBusy] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      const ok = !!VAPID && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
      if (!ok) return alive && setState("unsupported");
      if (Notification.permission === "denied") return alive && setState("denied");
      const reg = await navigator.serviceWorker.getRegistration("/sw.js");
      const sub = await reg?.pushManager.getSubscription();
      if (alive) setState(sub ? "on" : "off");
    })();
    return () => { alive = false; };
  }, []);

  async function enable() {
    setBusy(true);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") { setState("denied"); return; }
      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toKey(VAPID!) });
      const j = sub.toJSON();
      const { error } = await getBrowserClient().from("push_subscriptions").upsert(
        { store_id: storeId, endpoint: sub.endpoint, p256dh: j.keys?.p256dh ?? "", auth: j.keys?.auth ?? "" },
        { onConflict: "endpoint" },
      );
      if (error) throw error;
      setState("on");
      toast.success("Listo: te avisaremos cuando entre un pedido.");
    } catch {
      toast.error("No se pudieron activar los avisos en este dispositivo.");
    } finally {
      setBusy(false);
    }
  }

  async function sendTest() {
    setBusy(true);
    try {
      const r = await sendTestPush();
      if (r.ok) toast.success("Aviso de prueba enviado", { description: r.message });
      else toast.warning("No se pudo enviar el aviso", { description: r.message, duration: 12000 });
    } catch {
      toast.error("No se pudo enviar el aviso de prueba.");
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.getRegistration("/sw.js");
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await getBrowserClient().from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
        await sub.unsubscribe();
      }
      setState("off");
      toast.success("Avisos desactivados en este dispositivo.");
    } finally {
      setBusy(false);
    }
  }

  if (variant === "card") {
    if (state !== "off" || hidden) return null;
    return (
      <section className="card rise flex items-center gap-3 p-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand"><Bell size={22} aria-hidden /></span>
        <div className="min-w-0 flex-1">
          <p className="font-bold">Entérate al instante de cada pedido</p>
          <p className="text-sm text-ink-2">Recibe un aviso en tu celular aunque tengas Pedilo cerrado.</p>
        </div>
        <div className="flex shrink-0 flex-col gap-1.5 sm:flex-row">
          <button onClick={enable} disabled={busy} className="btn btn-primary btn-sm">
            {busy && <Loader2 size={15} className="animate-spin" aria-hidden />} Activar
          </button>
          <button onClick={() => setHidden(true)} className="btn btn-ghost btn-sm">Ahora no</button>
        </div>
      </section>
    );
  }

  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl bg-bg px-4 py-3.5">
      <div>
        <p className="font-semibold">Avisos de pedidos nuevos</p>
        <p className="text-sm text-ink-2">
          {state === "unsupported" ? "Este dispositivo o configuración no admite avisos." :
           state === "denied" ? "Los bloqueaste en el navegador. Actívalos desde los permisos del sitio." :
           state === "on" ? "Activados en este dispositivo." : "Un aviso en tu celular cuando entre un pedido."}
        </p>
      </div>
      {(state === "off" || state === "on") && (
        <div className="flex shrink-0 flex-col gap-1.5 sm:flex-row">
          {state === "on" && (
            <button onClick={sendTest} disabled={busy} className="btn btn-primary btn-sm">
              <Send size={15} aria-hidden /> Enviar prueba
            </button>
          )}
          <button onClick={state === "on" ? disable : enable} disabled={busy} className={`btn btn-sm ${state === "on" ? "btn-soft" : "btn-primary"}`}>
            {busy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : state === "on" ? <BellOff size={15} aria-hidden /> : <Bell size={15} aria-hidden />}
            {state === "on" ? "Desactivar" : "Activar"}
          </button>
        </div>
      )}
    </div>
  );
}
