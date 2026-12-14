/** GET /api/trayectos/[id]/plan · Plan alternativo y «¿Llegaré?» del trayecto guardado con las averías del momento. */
import { error, json } from "@/lib/servidor/http";
import { planDeTrayecto } from "@/lib/servidor/servicios";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-z0-9-]{1,40}$/.test(id)) return error(400, "Identificador de trayecto no válido.");
  const r = await planDeTrayecto(id);
  return json(r.cuerpo, r.status);
}
