import { NextResponse, type NextRequest } from "next/server";
import { getPublicClient } from "@/lib/supabase/public";

/**
 * Mantiene "despierto" el proyecto de Supabase: el plan gratis se pausa tras 7 días sin actividad.
 * Lo llama a diario el cron de Vercel (ver vercel.json) y, si quieres, también un servicio externo
 * como cron-job.org. Si defines CRON_SECRET, la llamada debe traerlo:
 *   - Vercel lo envía solo en el encabezado  Authorization: Bearer <CRON_SECRET>
 *   - En un cron externo:  /api/keep-alive?key=<CRON_SECRET>
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const bearer = request.headers.get("authorization");
    const key = request.nextUrl.searchParams.get("key");
    if (bearer !== `Bearer ${secret}` && key !== secret) {
      return NextResponse.json({ ok: false, error: "No autorizado" }, { status: 401 });
    }
  }

  // Una consulta mínima a la base de datos: cuenta como actividad real.
  const { error } = await getPublicClient().from("platform_settings").select("key").limit(1);
  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
  return NextResponse.json({ ok: true, at: new Date().toISOString() }, { headers: { "Cache-Control": "no-store" } });
}
