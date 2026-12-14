import type { Metadata } from "next";
import { PIE_DEMO } from "@/components/Atribucion";
import { VistaCau, type PasoCau } from "@/components/cau/VistaCau";
import { escenario } from "@/datos/demo/escenario";
import { cargarAnalisis, historialDe } from "./resultados/analisis";

export const metadata: Metadata = { title: "Vía Libre · Centro de control" };

/** Elementos de los tres escenarios: su historial sale del análisis de M2 cuando existe. */
const ELEMENTOS = ["ASCEN-03-C", "ASCEN-03", "ESCM-37"];

/** Pantallas 1–4 del CAU como pasos de la misma vista: `/cau?paso=1…4`. Los datos salen de las acciones del servidor. */
export default async function PaginaCau({ searchParams }: { searchParams: Promise<{ paso?: string | string[] }> }) {
  const { paso } = await searchParams;
  const n = Number(Array.isArray(paso) ? paso[0] : paso);
  const p: PasoCau = n === 2 || n === 3 || n === 4 ? n : 1;
  const a = cargarAnalisis();
  const historiales = Object.fromEntries(ELEMENTOS.map((el) => [el, historialDe(el, a, escenario.historial)]));
  return <VistaCau paso={p} pie={PIE_DEMO} historiales={historiales} />;
}
