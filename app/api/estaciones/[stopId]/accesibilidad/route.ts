/** GET /api/estaciones/[stopId]/accesibilidad · GTFS, CRTM (Powered by CRTM), modelo de estaciones y avisos. */
import { error, json } from "@/lib/servidor/http";
import { accesibilidad } from "@/lib/servidor/servicios";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ stopId: string }> }) {
  const { stopId } = await params;
  if (!/^\d{4,6}$/.test(stopId)) return error(400, "stop_id no válido.");
  const r = await accesibilidad(stopId);
  return json(r.cuerpo, r.status);
}
