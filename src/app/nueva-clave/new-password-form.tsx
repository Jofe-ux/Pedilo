"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Eye, EyeOff, Loader2, TimerOff } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/browser";
import { Logo } from "@/components/logo";

export function NewPasswordForm() {
  const router = useRouter();
  const [state, setState] = useState<"checking" | "ready" | "expired">("checking");
  const [pass, setPass] = useState("");
  const [pass2, setPass2] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Solo se puede cambiar la contraseña si se llegó desde un enlace válido del correo (hay sesión).
  useEffect(() => {
    let alive = true;
    getBrowserClient().auth.getSession().then(({ data }) => alive && setState(data.session ? "ready" : "expired"));
    return () => { alive = false; };
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (pass.length < 6) return setError("La contraseña debe tener al menos 6 caracteres.");
    if (pass !== pass2) return setError("Las dos contraseñas no coinciden.");
    setBusy(true);
    const { error } = await getBrowserClient().auth.updateUser({ password: pass });
    setBusy(false);
    if (error) return setError(error.message.includes("same") ? "La nueva contraseña debe ser distinta a la anterior." : "No se pudo cambiar la contraseña. Pide un enlace nuevo.");
    toast.success("Contraseña actualizada", { description: "Ya puedes usar tu contraseña nueva." });
    router.push("/panel");
    router.refresh();
  }

  return (
    <div className="flex min-h-dvh flex-col px-5 py-6">
      <div><Logo /></div>
      <div className="flex flex-1 items-center justify-center py-8">
        <div className="rise w-full max-w-sm">
          {state === "checking" && <div className="space-y-3"><div className="skeleton h-10 w-3/4" /><div className="skeleton h-14" /><div className="skeleton h-14" /></div>}

          {state === "expired" && (
            <div role="alert" className="text-center">
              <span className="mx-auto flex size-16 items-center justify-center rounded-3xl bg-amber-soft text-amber-ink"><TimerOff size={30} aria-hidden /></span>
              <h1 className="display mt-4 text-3xl font-extrabold">Este enlace ya no sirve</h1>
              <p className="mt-2 text-ink-2">Venció o ya se usó. Pide uno nuevo y vuelve a intentarlo.</p>
              <Link href="/recuperar" className="btn btn-primary mt-6">Pedir un enlace nuevo</Link>
            </div>
          )}

          {state === "ready" && (
            <>
              <h1 className="display text-4xl font-extrabold">Crea tu contraseña nueva</h1>
              <p className="mb-6 mt-1 text-ink-2">Elige una que no uses en otros sitios.</p>
              <form onSubmit={save} className="space-y-4">
                <div>
                  <label htmlFor="p1" className="label">Contraseña nueva</label>
                  <div className="relative">
                    <input id="p1" type={show ? "text" : "password"} required autoFocus autoComplete="new-password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder="Mínimo 6 caracteres" className="input pr-12" />
                    <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}
                      className="absolute right-1.5 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-xl text-ink-2 hover:bg-line">
                      {show ? <EyeOff size={20} aria-hidden /> : <Eye size={20} aria-hidden />}
                    </button>
                  </div>
                </div>
                <div>
                  <label htmlFor="p2" className="label">Repítela</label>
                  <input id="p2" type={show ? "text" : "password"} required autoComplete="new-password" value={pass2} onChange={(e) => setPass2(e.target.value)} className="input" />
                </div>
                {error && <p role="alert" className="rounded-2xl bg-red-soft px-4 py-3 text-sm font-medium text-red-ink">{error}</p>}
                <button disabled={busy} className="btn btn-primary w-full !min-h-14 text-base">
                  {busy && <Loader2 size={18} className="animate-spin" aria-hidden />}
                  {busy ? "Guardando…" : "Guardar contraseña"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
