"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Eye, EyeOff, Loader2, ShieldCheck, Store } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/browser";
import { isValidPhone, localPhone, normalizePhone } from "@/lib/phone";

/** Datos de acceso de la persona: nombre, correo y contraseña. Lo usan el admin y los vendedores. */
export function AccountForm({
  email, name, isAdmin, store,
}: { email: string; name: string; isAdmin: boolean; store?: { id: string; whatsapp: string } }) {
  const router = useRouter();
  const [phone, setPhone] = useState(localPhone(store?.whatsapp));
  const [n, setN] = useState(name);
  const [mail, setMail] = useState(email);
  const [pass, setPass] = useState("");
  const [pass2, setPass2] = useState("");
  const [current, setCurrent] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const emailChanged = mail.trim().toLowerCase() !== email.toLowerCase();
  const wantsPass = pass.length > 0;
  const sensitive = emailChanged || wantsPass;
  const nameChanged = n.trim() !== name;
  const newWhatsapp = normalizePhone(phone);
  const phoneChanged = !!store && newWhatsapp !== normalizePhone(store.whatsapp);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (phoneChanged && !isValidPhone(newWhatsapp)) return setError("Tu WhatsApp debe tener 8 dígitos, por ejemplo 71234567.");
    if (wantsPass && pass.length < 6) return setError("La nueva contraseña debe tener al menos 6 caracteres.");
    if (wantsPass && pass !== pass2) return setError("Las dos contraseñas nuevas no coinciden.");
    if (sensitive && !current) return setError("Escribe tu contraseña actual para confirmar que eres tú.");
    if (!sensitive && !nameChanged && !phoneChanged) return setError("No hay cambios para guardar.");

    setBusy(true);
    const supabase = getBrowserClient();
    try {
      // El WhatsApp es el número donde llegan los pedidos: se guarda en la tienda.
      if (phoneChanged && store) {
        const { error: phoneError } = await supabase.from("stores").update({ whatsapp: newWhatsapp }).eq("id", store.id);
        if (phoneError) { setError("No se pudo guardar tu WhatsApp. Intenta de nuevo."); return; }
      }

      if (sensitive || nameChanged) {
        if (sensitive) {
          const { error: authError } = await supabase.auth.signInWithPassword({ email, password: current });
          if (authError) { setError("La contraseña actual no es correcta."); return; }
        }
        const { error: upError } = await supabase.auth.updateUser({
          ...(emailChanged ? { email: mail.trim() } : {}),
          ...(wantsPass ? { password: pass } : {}),
          data: { name: n.trim() },
        });
        if (upError) { setError(upError.message.includes("same") ? "La nueva contraseña debe ser distinta a la actual." : upError.message); return; }

        if (isAdmin) {
          const changed = [emailChanged && "correo", wantsPass && "contraseña", nameChanged && "nombre"].filter(Boolean).join(", ");
          await supabase.rpc("admin_log_account_change", { p_what: changed || "datos" });
        }
      }

      if (emailChanged) {
        toast.info("Confirma tu nuevo correo", { description: `Te enviamos un enlace a ${mail.trim()}. Tu correo cambiará cuando lo abras.`, duration: 10000 });
      } else {
        toast.success("Perfil actualizado", {
          description: phoneChanged ? "Tus pedidos ahora llegarán al nuevo WhatsApp." : wantsPass ? "Tu contraseña nueva ya está activa." : undefined,
        });
      }
      setPass(""); setPass2(""); setCurrent("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  const eye = (
    <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Ocultar contraseñas" : "Mostrar contraseñas"}
      className="absolute right-1.5 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-xl text-ink-2 hover:bg-line">
      {show ? <EyeOff size={20} aria-hidden /> : <Eye size={20} aria-hidden />}
    </button>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="display text-4xl font-extrabold">{isAdmin ? "Mi cuenta" : "Mi perfil"}</h1>
        <p className="text-ink-2">Tus datos de acceso: con ellos ingresas a Pedilo.</p>
      </div>

      <form onSubmit={save} className="card max-w-xl space-y-5 p-5">
        {isAdmin ? (
          <div className="flex items-center gap-3 rounded-2xl bg-brand-soft px-4 py-3 text-brand-ink">
            <ShieldCheck size={22} aria-hidden />
            <p className="text-sm font-semibold">Cuenta de administrador. No necesita una tienda.</p>
          </div>
        ) : (
          <Link href="/panel/tienda" className="flex items-center gap-3 rounded-2xl bg-bg px-4 py-3 text-sm font-semibold hover:bg-line">
            <Store size={20} className="text-brand" aria-hidden />
            ¿Buscas el nombre, logo o WhatsApp de tu tienda? Está en “Mi tienda”.
          </Link>
        )}

        <div>
          <label htmlFor="a-name" className="label">Tu nombre</label>
          <input id="a-name" value={n} onChange={(e) => setN(e.target.value)} autoComplete="name" placeholder="Ej. María Pérez" className="input" />
        </div>
        <div>
          <label htmlFor="a-mail" className="label">Correo (con el que ingresas)</label>
          <input id="a-mail" type="email" required value={mail} onChange={(e) => setMail(e.target.value)} autoComplete="email" className="input" />
          {emailChanged && <p className="hint">Te enviaremos un enlace de confirmación al correo nuevo.</p>}
        </div>
        {store && (
          <div>
            <label htmlFor="a-phone" className="label">Tu WhatsApp (donde llegan los pedidos)</label>
            <div className="relative">
              <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 flex w-16 items-center justify-center rounded-l-[0.875rem] border-r border-line-strong bg-bg text-sm font-bold text-ink-2">+591</span>
              <input id="a-phone" required value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel-national" placeholder="71234567" className="input display pl-[4.75rem] text-xl font-bold" />
            </div>
            <p className="hint">{phoneChanged ? "Se actualiza también en el botón de WhatsApp de tu tienda." : "Es el mismo número de tu tienda. Si cambias de celular, edítalo aquí."}</p>
          </div>
        )}

        <fieldset className="space-y-4 border-t border-line pt-5">
          <legend className="display -mt-1 pr-2 text-lg font-extrabold">Cambiar contraseña <span className="text-sm font-normal text-ink-2">(opcional)</span></legend>
          <div>
            <label htmlFor="a-pass" className="label">Contraseña nueva</label>
            <div className="relative">
              <input id="a-pass" type={show ? "text" : "password"} value={pass} onChange={(e) => setPass(e.target.value)} autoComplete="new-password" placeholder="Mínimo 6 caracteres" className="input pr-12" />
              {eye}
            </div>
          </div>
          {wantsPass && (
            <div>
              <label htmlFor="a-pass2" className="label">Repite la contraseña nueva</label>
              <input id="a-pass2" type={show ? "text" : "password"} value={pass2} onChange={(e) => setPass2(e.target.value)} autoComplete="new-password" className="input" />
            </div>
          )}
        </fieldset>

        {sensitive && (
          <div className="rise rounded-2xl bg-bg p-4">
            <label htmlFor="a-cur" className="label">Tu contraseña actual</label>
            <input id="a-cur" type={show ? "text" : "password"} value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" className="input" />
            <p className="hint">Es para confirmar que eres tú antes de cambiar el correo o la contraseña.</p>
          </div>
        )}

        {error && <p role="alert" className="rounded-2xl bg-red-soft px-4 py-3 text-sm font-medium text-red-ink">{error}</p>}
        <button disabled={busy} className="btn btn-primary !min-h-12 px-8 text-base">
          {busy && <Loader2 size={18} className="animate-spin" aria-hidden />} Guardar cambios
        </button>
      </form>
    </div>
  );
}
