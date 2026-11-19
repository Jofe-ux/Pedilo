// Se muestra al instante al cambiar de sección, mientras el servidor prepara la página.
export default function PanelLoading() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Cargando">
      <div className="skeleton h-10 w-48" />
      <div className="skeleton h-36" />
      <div className="grid grid-cols-2 gap-3"><div className="skeleton h-24" /><div className="skeleton h-24" /></div>
      <div className="skeleton h-28" />
      <div className="skeleton h-28" />
    </div>
  );
}
