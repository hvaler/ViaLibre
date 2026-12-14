import type { Metadata } from "next";
import { z } from "zod";
import { TuViaje } from "@/components/viajera/TuViaje";
import { POR_DEFECTO, vistaTuViaje } from "@/lib/servidor/tuViaje";
import { opcionesRuta } from "@/lib/servidor/vistas";

export const metadata: Metadata = { title: "Vía Libre · Tu viaje" };

const Hora = z.string().regex(/^([01]?\d|2[0-3]):[0-5]\d$/);

/**
 * «Tu viaje» (Fase 2): trayecto por tramos, próximos trenes, paso por estaciones y la ruta dentro de cada estación
 * en 3D. Precargado con el caso de Marta (Parla → Atocha, C-4 de las 7:55, aviso a las 7:41). El formulario es GET:
 * funciona sin JavaScript.
 */
export default async function PaginaTuViaje({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams;
  const estaciones = opcionesRuta();
  const ids = new Set(estaciones.map((e) => e.stop_id));
  const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const origen = ids.has(uno(q.origen) ?? "") ? uno(q.origen)! : POR_DEFECTO.origen;
  const destino = ids.has(uno(q.destino) ?? "") ? uno(q.destino)! : POR_DEFECTO.destino;
  const hora = Hora.safeParse(uno(q.hora)).success ? uno(q.hora)! : POR_DEFECTO.hora;
  return <TuViaje vista={vistaTuViaje(origen, destino, hora)} estaciones={estaciones} />;
}
