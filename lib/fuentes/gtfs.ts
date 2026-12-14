/**
 * Adaptador del GTFS de Renfe Cercanías (data.renfe.com · CC BY 4.0 · «Origen de los datos: Renfe Operadora»).
 *
 * - Al compilar (`descargarHorario`, desde `compilar.ts`): descarga el zip, lo pasa por `cargarHorario` y guarda
 *   el horario compacto del día en `datos/horario-madrid-AAAA-MM-DD.json`. Si la descarga falla, se queda la última
 *   copia y se dice.
 * - En el servidor (`horario()`): lee la copia más reciente, validada con zod.
 */
import { unzipSync } from "fflate";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { cargarHorario, Horario } from "../reglas/horario";
import { type ConOrigen, DIR_DATOS, escribirJson, leerJson, pedir, ultimaCopia } from "./comun";

export const URL_GTFS = "https://ssl.renfe.com/ftransit/Fichero_CER_FOMENTO/fomento_transit.zip";
export const FUENTE_GTFS = "GTFS de Renfe Cercanías (data.renfe.com, CC BY 4.0) · Origen de los datos: Renfe Operadora";

/** Recorre un texto grande por líneas sin crear un array con todas. */
function* lineas(texto: string): Generator<string> {
  let inicio = 0;
  while (inicio < texto.length) {
    let fin = texto.indexOf("\n", inicio);
    if (fin < 0) fin = texto.length;
    yield texto.slice(inicio, fin);
    inicio = fin + 1;
  }
}

/** Descarga el GTFS (o reutiliza el zip del día en la carpeta temporal) y escribe el horario compacto del día. */
export async function descargarHorario(fecha: string): Promise<ConOrigen<Horario>> {
  const destino = path.join(DIR_DATOS, `horario-madrid-${fecha}.json`);
  try {
    const zipTemporal = path.join(os.tmpdir(), `via-libre-gtfs-${fecha}.zip`);
    let zip: Uint8Array;
    if (existsSync(zipTemporal)) zip = readFileSync(zipTemporal);
    else {
      zip = new Uint8Array(await (await pedir(URL_GTFS, 90_000)).arrayBuffer());
      writeFileSync(zipTemporal, zip);
    }
    const ficheros = unzipSync(zip, { filter: (f) => ["stops.txt", "routes.txt", "trips.txt", "calendar.txt", "stop_times.txt"].includes(f.name) });
    const texto = (n: string) => {
      const f = ficheros[n];
      if (!f) throw new Error(`El GTFS no trae ${n}`);
      return Buffer.from(f.buffer, f.byteOffset, f.byteLength).toString("utf8");
    };
    const horario = cargarHorario(
      { stops: texto("stops.txt"), routes: texto("routes.txt"), trips: texto("trips.txt"), calendar: texto("calendar.txt"), stopTimes: lineas(texto("stop_times.txt")) },
      fecha,
      { fuente: FUENTE_GTFS },
    );
    if (horario.viajes.length === 0) throw new Error(`El GTFS descargado no tiene viajes de Madrid el ${fecha}`);
    escribirJson(destino, horario, true);
    return { dato: horario, origen: "en directo", fecha };
  } catch (e) {
    const copia = ultimaCopia("horario-madrid-");
    if (!copia) throw new Error(`No se pudo descargar el GTFS y no hay copia local: ${(e as Error).message}`);
    const horario = Horario.parse(leerJson(copia));
    return { dato: horario, origen: "copia local", fecha: horario.fecha, motivo: (e as Error).message };
  }
}

let enMemoria: Horario | null = null;

/** El horario compacto más reciente de `datos/`, validado. */
export function horario(): Horario {
  if (enMemoria) return enMemoria;
  const copia = ultimaCopia("horario-madrid-");
  if (!copia) throw new Error("Falta datos/horario-madrid-AAAA-MM-DD.json: ejecuta `pnpm datos`.");
  const r = Horario.safeParse(leerJson(copia));
  if (!r.success) throw new Error(`${path.basename(copia)} no cumple el esquema del horario: ${r.error.issues[0]?.message}`);
  enMemoria = r.data;
  return r.data;
}
