export default function AdminLoading() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Cargando">
      <div className="skeleton h-10 w-48" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4"><div className="skeleton h-24" /><div className="skeleton h-24" /><div className="skeleton h-24" /><div className="skeleton h-24" /></div>
      <div className="skeleton h-28" />
      <div className="skeleton h-28" />
    </div>
  );
}
