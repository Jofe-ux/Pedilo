// El logo vive en public/logo.svg: reemplaza ese archivo y cambia en toda la app
// (encabezados, ícono de la pestaña del navegador e ícono al instalar la app).
export function LogoMark({ size = 32 }: { size?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/logo.svg" width={size} height={size} alt="" aria-hidden className="shrink-0 rounded-[28%]" />;
}

export function Logo({ size = "md", light = false }: { size?: "md" | "lg"; light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark size={size === "lg" ? 38 : 30} />
      <span className={`display font-extrabold ${size === "lg" ? "text-3xl" : "text-[1.35rem]"} ${light ? "text-white" : "text-ink"}`}>
        Pedilo
      </span>
    </span>
  );
}
