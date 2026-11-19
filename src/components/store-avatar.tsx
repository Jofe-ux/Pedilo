// Logo de la tienda; si no tiene, muestra la inicial sobre el color de marca.
export function StoreAvatar({
  name, logoUrl, className = "size-11 rounded-2xl text-xl",
}: { name: string; logoUrl: string | null; className?: string }) {
  if (logoUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={logoUrl} alt={`Logo de ${name}`} className={`${className} shrink-0 bg-white object-cover`} />;
  }
  return (
    <span aria-hidden className={`${className} display flex shrink-0 items-center justify-center bg-lime font-extrabold text-ink`}>
      {name.trim()[0]?.toUpperCase() ?? "P"}
    </span>
  );
}
