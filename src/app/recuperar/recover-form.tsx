"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, MailCheck } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/browser";
import { siteOrigin } from "@/lib/site";
import { Logo } from "@/components/logo";

export function RecoverForm() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  // Evita pedir correos sin parar: espera 60 segundos antes de reenviar.
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const { error } = await getBrowserClient().auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${siteOrigin()}/auth/confirm?next=/nueva-clave`,
    });
    setBusy(false);
    if (error) {
      return setError(/rate|seconds|many/i.test(error.message)
        ? "Pediste demasiados correos seguidos. Espera unos minutos e intenta otra vez."
        : "No pudimos enviar el correo. Revisa que esté bien escrito e intenta de nuevo.");
    }
    setSentTo(email.trim());
    setCooldown(60);
  }

  return (
    <div className="flex min-h-dvh flex-col px-5 py-6">
      <div className="flex items-center justify-between">
        <Logo />
        <Link href="/login" className="btn btn-ghost btn-sm"><ArrowLeft size={16} aria-hidden /> Volver</Link>
      </div>

      <div className="flex flex-1 items-center justify-center py-8">
        <div className="rise w-full max-w-sm">
          {sentTo ? (
            <div role="status" className="text-center">
              <span className="mx-auto flex size-16 items-center justify-center rounded-3xl bg-green-soft text-green"><MailCheck size={30} aria-hidden /></span>
              <h1 className="display mt-4 text-3xl font-extrabold">Revisa tu correo</h1>
              <p className="mt-2 text-ink-2">
                Si <b className="text-ink">{sentTo}</b> tiene una cuenta en Pedilo, te enviamos un enlace para crear una contraseña nueva. Puede tardar un minuto; revisa también la carpeta de spam.
              </p>
              <button onClick={send} disabled={busy || cooldown > 0} className="btn btn-soft mt-6">
                {busy && <Loader2 size={16} className="animate-spin" aria-hidden />}
                {cooldown > 0 ? `Reenviar en ${cooldown}s` : "Reenviar correo"}
              </button>
              {error && <p role="alert" className="mt-3 rounded-2xl bg-red-soft px-4 py-3 text-sm font-medium text-red-ink">{error}</p>}
            </div>
          ) : (
            <>
              <h1 className="display text-4xl font-extrabold">¿Olvidaste tu contraseña?</h1>
              <p className="mb-6 mt-1 text-ink-2">Escribe tu correo y te enviamos un enlace para crear una nueva.</p>
              <form onSubmit={send} className="space-y-4">
                <div>
                  <label htmlFor="email" className="label">Correo</label>
                  <input id="email" type="email" required autoFocus autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tucorreo@gmail.com" className="input" />
                </div>
                {error && <p role="alert" className="rounded-2xl bg-red-soft px-4 py-3 text-sm font-medium text-red-ink">{error}</p>}
                <button disabled={busy} className="btn btn-primary w-full !min-h-14 text-base">
                  {busy && <Loader2 size={18} className="animate-spin" aria-hidden />}
                  {busy ? "Enviando…" : "Enviarme el enlace"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
