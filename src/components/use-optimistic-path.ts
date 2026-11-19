"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";

/**
 * Ruta "activa" que cambia en cuanto se toca un enlace, sin esperar a que la página nueva
 * termine de cargar. Así la navegación se siente inmediata.
 */
export function useOptimisticPath() {
  const path = usePathname();
  const [click, setClick] = useState<{ to: string; from: string } | null>(null);
  const active = click && click.from === path ? click.to : path;
  return { active, onNavigate: (to: string) => setClick({ to, from: path }) };
}
