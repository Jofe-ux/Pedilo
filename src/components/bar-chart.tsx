// Gráfico de barras liviano (sin librerías): una barra por día, con valor al pasar el cursor o enfocar.
export function BarChart({
  data, format = (n) => String(n), tone = "bg-brand", label,
}: {
  data: { label: string; short: string; value: number }[];
  format?: (n: number) => string;
  tone?: string;
  label: string;
}) {
  const max = Math.max(...data.map((d) => d.value), 0);
  const step = Math.max(1, Math.ceil(data.length / 7));
  const total = data.reduce((s, d) => s + d.value, 0);

  return (
    <figure>
      <div className="flex h-44 items-end gap-[3px]" role="img" aria-label={`${label}. Total ${format(total)}.`}>
        {data.map((d) => (
          <div key={d.label} tabIndex={0} className="group relative flex h-full flex-1 flex-col justify-end outline-offset-2">
            <div
              className={`rounded-t-md transition-[height,filter] duration-500 group-hover:brightness-110 group-focus:brightness-110 ${d.value > 0 ? tone : "bg-line"}`}
              style={{ height: d.value > 0 && max > 0 ? `${Math.max((d.value / max) * 100, 5)}%` : "3px" }}
            />
            <span className="pointer-events-none absolute left-1/2 top-0 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-xs font-semibold text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus:opacity-100">
              {d.label}: {format(d.value)}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-[3px] text-xs text-ink-2" aria-hidden>
        {data.map((d, i) => (
          <span key={d.label} className="flex-1 overflow-visible whitespace-nowrap text-center">{i % step === 0 ? d.short : ""}</span>
        ))}
      </div>
    </figure>
  );
}
