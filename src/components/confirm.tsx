"use client";

import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import { AlertTriangle, HelpCircle, Trash2 } from "lucide-react";

type Tone = "danger" | "warning" | "primary";

export type ConfirmOptions = {
  title: string;
  description?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: Tone;
  /** Para acciones graves: el usuario debe escribir este texto exacto para poder confirmar. */
  requireText?: string;
  /** Campo de texto opcional (ej. el motivo de un rechazo). */
  input?: { label: string; placeholder?: string; defaultValue?: string; required?: boolean };
};

export type ConfirmResult = { ok: boolean; value: string };

const Ctx = createContext<(o: ConfirmOptions) => Promise<ConfirmResult>>(async () => ({ ok: false, value: "" }));

/** Ventana de confirmación propia (reemplaza a window.confirm / window.prompt). */
export const useConfirm = () => useContext(Ctx);

const TONES: Record<Tone, { icon: React.ReactNode; badge: string; button: string }> = {
  danger: { icon: <Trash2 size={24} aria-hidden />, badge: "bg-red-soft text-red-ink", button: "btn-red" },
  warning: { icon: <AlertTriangle size={24} aria-hidden />, badge: "bg-amber-soft text-amber-ink", button: "btn-dark" },
  primary: { icon: <HelpCircle size={24} aria-hidden />, badge: "bg-brand-soft text-brand-ink", button: "btn-primary" },
};

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [opts, setOpts] = useState<ConfirmOptions | null>(null);
  const [text, setText] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const resolver = useRef<((r: ConfirmResult) => void) | null>(null);
  const inputId = useId();

  const confirm = useCallback((o: ConfirmOptions) => {
    return new Promise<ConfirmResult>((resolve) => {
      resolver.current = resolve;
      setText(o.input?.defaultValue ?? "");
      setOpts(o);
    });
  }, []);

  useEffect(() => {
    if (opts && dialogRef.current && !dialogRef.current.open) dialogRef.current.showModal();
  }, [opts]);

  function finish(ok: boolean) {
    resolver.current?.({ ok, value: text.trim() });
    resolver.current = null;
    dialogRef.current?.close();
  }

  const tone = TONES[opts?.tone ?? "primary"];
  const typedOk = !opts?.requireText || text.trim() === opts.requireText;
  const inputOk = !opts?.input?.required || text.trim().length > 0;

  return (
    <Ctx.Provider value={confirm}>
      {children}
      <dialog
        ref={dialogRef}
        className="confirm-dialog"
        aria-labelledby={`${inputId}-t`}
        onClose={() => { resolver.current?.({ ok: false, value: "" }); resolver.current = null; setOpts(null); }}
        onClick={(e) => { if (e.target === dialogRef.current) finish(false); }}
      >
        {opts && (
          <form onSubmit={(e) => { e.preventDefault(); if (typedOk && inputOk) finish(true); }} className="p-6">
            <span className={`flex size-12 items-center justify-center rounded-2xl ${tone.badge}`}>{tone.icon}</span>
            <h2 id={`${inputId}-t`} className="display mt-4 text-2xl font-extrabold leading-tight">{opts.title}</h2>
            {opts.description && <div className="mt-1.5 text-ink-2">{opts.description}</div>}

            {opts.requireText && (
              <div className="mt-4">
                <label htmlFor={inputId} className="label">
                  Para confirmar, escribe <b className="display text-base">{opts.requireText}</b>
                </label>
                <input id={inputId} autoFocus value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" className="input" />
              </div>
            )}
            {opts.input && (
              <div className="mt-4">
                <label htmlFor={inputId} className="label">{opts.input.label}</label>
                <textarea id={inputId} autoFocus rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder={opts.input.placeholder} className="input" />
              </div>
            )}

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => finish(false)} className="btn btn-soft">{opts.cancelLabel ?? "Cancelar"}</button>
              <button type="submit" disabled={!typedOk || !inputOk} className={`btn ${tone.button}`} autoFocus={!opts.requireText && !opts.input}>
                {opts.confirmLabel ?? "Confirmar"}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </Ctx.Provider>
  );
}
