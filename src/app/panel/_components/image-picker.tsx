"use client";

import { useEffect, useMemo } from "react";
import { ImagePlus, RefreshCw } from "lucide-react";

// Selector de imagen con vista previa. La foto se reduce antes de subirse (ver lib/upload).
export function ImagePicker({
  label, hint, currentUrl, file, onChange, aspect = "aspect-[4/3]",
}: {
  label: string; hint?: string; currentUrl: string | null; file: File | null;
  onChange: (f: File | null) => void; aspect?: string;
}) {
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const src = preview ?? currentUrl;

  return (
    <div>
      <span className="label">{label}</span>
      <label className={`group relative flex ${aspect} w-full max-w-xs cursor-pointer items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-line-strong bg-bg text-ink-2 transition-colors hover:border-brand hover:bg-brand-soft/50 focus-within:border-brand`}>
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className="size-full object-cover" />
        ) : (
          <span className="flex flex-col items-center gap-2 p-4 text-center text-sm font-semibold">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-surface text-brand shadow-sm transition-transform group-hover:scale-110"><ImagePlus size={24} aria-hidden /></span>
            Toca para elegir una foto
          </span>
        )}
        {src && (
          <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-xl bg-ink/85 px-2.5 py-1.5 text-xs font-semibold text-white">
            <RefreshCw size={13} aria-hidden /> Cambiar
          </span>
        )}
        <input type="file" accept="image/*" className="sr-only" onChange={(e) => onChange(e.target.files?.[0] ?? null)} />
      </label>
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}
