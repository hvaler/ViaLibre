/**
 * `pnpm datos` (se ejecuta antes de `next build`): descarga las fuentes que se leen al compilar y deja copias
 * fechadas en `datos/`. Nunca hace fallar el build: si una fuente no responde, se queda la última copia y se dice.
 */
import path from "node:path";
import { enMadrid, escribirJson, DIR_DATOS, sello } from "./comun.ts";
import { descargarCrtm } from "./crtm.ts";
import { escribirDatosAtocha3d } from "./atocha3d.ts";
import { modeloEstaciones } from "./estaciones.ts";
import { descargarFeeds } from "./gtfsrt.ts";
import { descargarHorario } from "./gtfs.ts";

const hoy = enMadrid().fecha;
const resumen: string[] = [];

try {
  escribirDatosAtocha3d();
  resumen.push("Atocha 3D: public/atocha-3d/estaciones.json");
} catch (e) {
  resumen.push(`Atocha 3D: sin generar (${(e as Error).message})`);
}

try {
  const h = await descargarHorario(hoy);
  resumen.push(`GTFS: ${h.dato.viajes.length} viajes de Madrid del ${h.dato.fecha} (${h.origen}${h.motivo ? `: ${h.motivo}` : ""})`);
} catch (e) {
  resumen.push(`GTFS: sin datos (${(e as Error).message})`);
}

try {
  const stops = [...new Set([...modeloEstaciones().estaciones.map((e) => e.stop_id), "37012"])];
  const c = await descargarCrtm(stops, hoy);
  resumen.push(`CRTM: ${c.estaciones.length} estaciones, detalle de ${Object.keys(c.detalle).join(", ")}`);
} catch (e) {
  resumen.push(`CRTM: se queda la copia anterior (${(e as Error).message})`);
}

try {
  const f = await descargarFeeds();
  const s = sello(new Date(), true);
  escribirJson(path.join(DIR_DATOS, `gtfsrt-alerts-${s}.json`), f.alerts, true);
  escribirJson(path.join(DIR_DATOS, `gtfsrt-trip-updates-${s}.json`), f.tripUpdates, true);
  resumen.push(`GTFS-RT: copias ${s}`);
} catch (e) {
  resumen.push(`GTFS-RT: se quedan las copias anteriores (${(e as Error).message})`);
}

console.log(`Vía Libre · datos (${hoy})\n- ${resumen.join("\n- ")}`);
