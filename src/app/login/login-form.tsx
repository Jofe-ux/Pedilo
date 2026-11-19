"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Check, Eye, EyeOff, Loader2 } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/browser";
import { Logo } from "@/components/logo";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [mode, setMode] = useState<"login" | "signup">(params.get("crear") ? "signup" : "login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(
    params.get("error") === "enlace"
      ? { ok: false, text: "Ese enlace del correo venció o ya se usó. Si olvidaste tu contraseña, pide uno nuevo abajo." }
      : null,
  );
  const [busy, setBusy] = useState(false);
  const signup = mode === "signup";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const supabase = getBrowserClient();
    const { data, error } = signup
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setBusy(false);
      const text = /invalid login/i.test(error.message)
        ? "Correo o contraseña incorrectos. Revisa e intenta de nuevo."
        : /already registered/i.test(error.message)
          ? "Ese correo ya tiene cuenta. Usa “Ingresar”."
          : error.message;
      return setMsg({ ok: false, text });
    }
    if (!data.session) {
      setBusy(false);
      return setMsg({ ok: true, text: "Te enviamos un correo para confirmar tu cuenta. Ábrelo y luego ingresa." });
    }
    router.push("/panel");
    router.refresh();
  }

  return (
    <div className="grid min-h-dvh md:grid-cols-[1fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-ink p-10 text-white md:flex md:flex-col md:justify-between">
        <div aria-hidden className="pointer-events-none absolute -right-20 -top-20 size-96 rounded-full bg-brand/70 blur-3xl" />
        <Logo size="lg" light />
        <div className="relative">
          <h2 className="display max-w-sm text-4xl font-extrabold leading-tight">Vende más. Ordena tus cuentas.</h2>
          <ul className="mt-6 space-y-3">
            {["Tu tienda con link propio", "Pedidos ordenados en tu WhatsApp", "Cierre de ventas del día"].map((t) => (
              <li key={t} className="flex items-center gap-3 font-medium">
                <span className="flex size-6 items-center justify-center rounded-full bg-lime text-ink"><Check size={14} aria-hidden /></span>
                {t}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-white/60">Hecho para vendedores de Bolivia.</p>
      </aside>

      <main className="flex flex-col px-5 py-6">
        <div className="flex items-center justify-between md:hidden">
          <Logo />
          <Link href="/" className="btn btn-ghost btn-sm"><ArrowLeft size={16} aria-hidden /> Inicio</Link>
        </div>
        <div className="flex flex-1 items-center justify-center py-8">
          <div className="rise w-full max-w-sm">
            <div className="mb-7 grid grid-cols-2 rounded-2xl bg-line p-1 text-sm font-semibold" role="tablist">
              {(["login", "signup"] as const).map((m) => (
                <button key={m} role="tab" aria-selected={mode === m}
                  onClick={() => { setMode(m); setMsg(null); }}
                  className={`rounded-xl py-2.5 transition-all ${mode === m ? "bg-surface shadow-sm" : "text-ink-2 hover:text-ink"}`}>
                  {m === "login" ? "Ingresar" : "Crear cuenta"}
                </button>
              ))}
            </div>

            <h1 className="display text-4xl font-extrabold">{signup ? "Crea tu cuenta" : "Hola de nuevo"}</h1>
            <p className="mb-6 mt-1 text-ink-2">
              {signup ? "Con tu correo y una contraseña. Después creas tu tienda." : "Ingresa para ver tus pedidos de hoy."}
            </p>

            <form onSubmit={submit} className="space-y-4">
              <div>
                <label htmlFor="email" className="label">Correo</label>
                <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tucorreo@gmail.com" className="input" />
              </div>
              <div>
                <label htmlFor="password" className="label">Contraseña</label>
                <div className="relative">
                  <input id="password" type={show ? "text" : "password"} required minLength={6}
                    autoComplete={signup ? "new-password" : "current-password"}
                    value={password} onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres" className="input pr-12" />
                  <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}
                    className="absolute right-1.5 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-xl text-ink-2 hover:bg-line">
                    {show ? <EyeOff size={20} aria-hidden /> : <Eye size={20} aria-hidden />}
                  </button>
                </div>
              </div>

              {!signup && (
              <p className="-mt-1 text-right text-sm">
                <Link href="/recuperar" className="font-semibold text-brand-ink underline-offset-2 hover:underline">¿Olvidaste tu contraseña?</Link>
              </p>
            )}

            {signup && (
              <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-bg p-3.5 text-sm">
                <input type="checkbox" required checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[var(--brand)]" />
                <span>
                  Acepto los <Link href="/terminos" target="_blank" className="font-semibold text-brand-ink underline">Términos y condiciones</Link> y la{" "}
                  <Link href="/privacidad" target="_blank" className="font-semibold text-brand-ink underline">Política de privacidad</Link>.
                </span>
              </label>
            )}

            {msg && (
                <p role="alert" className={`rounded-2xl px-4 py-3 text-sm font-medium ${msg.ok ? "bg-green-soft text-green-ink" : "bg-red-soft text-red-ink"}`}>
                  {msg.text}
                </p>
              )}

              <button disabled={busy} className="btn btn-primary w-full !min-h-14 text-base">
                {busy && <Loader2 size={18} className="animate-spin" aria-hidden />}
                {busy ? "Un momento…" : signup ? "Crear mi cuenta" : "Entrar a mi panel"}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
