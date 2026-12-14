/** GET /api/avisos · Avisos de Vía Libre a los trayectos guardados y avisos oficiales de Renfe (GTFS-RT). */
import { json } from "@/lib/servidor/http";
import { listarAvisos } from "@/lib/servidor/servicios";

export const dynamic = "force-dynamic";

export async function GET() {
  return json(await listarAvisos());
}
