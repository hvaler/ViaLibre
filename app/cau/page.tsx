import type { Metadata } from "next";
import { VistaCau, type PasoCau } from "@/components/cau/VistaCau";
import { escenario } from "@/datos/demo/escenario";
import { cargarAnalisis, escenarioConAnalisis } from "./resultados/analisis";

export const metadata: Metadata = { title: "Vía Libre · CAU" };

/** Pantallas 1–4 del CAU como pasos de la misma vista: `/cau?paso=1…4`. */
export default async function PaginaCau({ searchParams }: { searchParams: Promise<{ paso?: string | string[] }> }) {
  const { paso } = await searchParams;
  const n = Number(Array.isArray(paso) ? paso[0] : paso);
  const p: PasoCau = n === 2 || n === 3 || n === 4 ? n : 1;
  // Pantalla 4: el historial del ASCEN-03-C («8 días») sale de resumen.json si existe.
  return <VistaCau e={escenarioConAnalisis(escenario, cargarAnalisis())} paso={p} />;
}
