/** POST /api/averias/[id]/cerrar · Cierra la avería (con la confirmación del operador) y prepara el aviso «Vía libre». */
import { cuerpo, json, limitador } from "@/lib/servidor/http";
import { cerrar, PeticionCerrar } from "@/lib/servidor/servicios";

export const dynamic = "force-dynamic";
const limite = limitador(30, 60_000);

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const bloqueo = limite(req);
  if (bloqueo) return bloqueo;
  const p = await cuerpo(req, PeticionCerrar);
  if (!p.ok) return p.respuesta;
  const { id } = await params;
  const r = cerrar(id, p.dato);
  return json(r.cuerpo, r.status);
}
