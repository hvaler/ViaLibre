/** GET /api/averias · POST /api/averias (registro en IRIS simulado, solo con la confirmación del operador). */
import { cuerpo, json, limitador } from "@/lib/servidor/http";
import { listarAverias, PeticionRegistrar, registrar } from "@/lib/servidor/servicios";

export const dynamic = "force-dynamic";
const limite = limitador(30, 60_000);

export function GET() {
  return json(listarAverias());
}

export async function POST(req: Request) {
  const bloqueo = limite(req);
  if (bloqueo) return bloqueo;
  const p = await cuerpo(req, PeticionRegistrar);
  if (!p.ok) return p.respuesta;
  const r = registrar(p.dato);
  return json(r.cuerpo, r.status);
}
