/** POST /api/llamadas/clasificar · El modelo propone los campos y las reglas los comprueban. No registra nada. */
import { cuerpo, error, json, limitador } from "@/lib/servidor/http";
import { clasificar, PeticionClasificar } from "@/lib/servidor/servicios";

export const dynamic = "force-dynamic";

/** 10 clasificaciones por minuto e IP: cada una puede llamar al modelo. */
const limite = limitador(10, 60_000);

export async function POST(req: Request) {
  const bloqueo = limite(req);
  if (bloqueo) return bloqueo;
  const p = await cuerpo(req, PeticionClasificar, 4_096);
  if (!p.ok) return p.respuesta;
  try {
    return json(await clasificar(p.dato.transcripcion));
  } catch (e) {
    return error(500, "No se pudo clasificar la llamada.", (e as Error).message);
  }
}
