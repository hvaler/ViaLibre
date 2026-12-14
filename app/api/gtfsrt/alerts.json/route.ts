/**
 * GET /api/gtfsrt/alerts.json · Las averías confirmadas como GTFS-RT Service Alerts estructurado (estación, elemento,
 * efecto ACCESSIBILITY_ISSUE, inicio y fin): lo que cualquier app de movilidad podría leer.
 */
import { json } from "@/lib/servidor/http";
import { feedAlertas } from "@/lib/servidor/servicios";

export const dynamic = "force-dynamic";

export function GET() {
  return json(feedAlertas(), 200, { "Access-Control-Allow-Origin": "*" });
}
