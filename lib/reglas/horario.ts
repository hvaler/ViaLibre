/**
 * `cargarHorario`: del GTFS de Renfe Cercanías a un JSON compacto con lo que necesitan las reglas.
 *
 * Regla: se quedan los viajes del núcleo de Madrid (`route_id` que empieza por «10T») con servicio el día pedido
 * (`calendar.txt`), con su `wheelchair_accessible` y sus horas, las paradas que tocan (con `wheelchair_boarding`) y
 * el orden de paradas de cada ruta. En el GTFS de Renfe, cabeceras y valores traen espacios: se recortan.
 */
import { z } from "zod";
import { lineaBase } from "./texto";

/** Parada del horario: nombre, posición y `wheelchair_boarding` (0 sin dato, 1 accesible, 2 no accesible). */
export const ParadaHorario = z.object({
  nombre: z.string(),
  lat: z.number(),
  lon: z.number(),
  accesible: z.union([z.literal(0), z.literal(1), z.literal(2)]),
});
export type ParadaHorario = z.infer<typeof ParadaHorario>;

/** Paso de un viaje por una parada: `[stop_id, llegada, salida]`, en minutos desde medianoche. */
export const PasoViaje = z.tuple([z.string(), z.number().int(), z.number().int()]);
export type PasoViaje = z.infer<typeof PasoViaje>;

export const Viaje = z.object({
  id: z.string(),
  ruta: z.string(),
  /** Línea comercial del GTFS (`C4a`, `C3`…). */
  linea: z.string(),
  /** `wheelchair_accessible`: `true` (1), `false` (2) o `null` (0 o vacío: sin dato). */
  accesible: z.boolean().nullable(),
  paradas: z.array(PasoViaje).min(2),
});
export type Viaje = z.infer<typeof Viaje>;

export const Horario = z.object({
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  fuente: z.string(),
  paradas: z.record(z.string(), ParadaHorario),
  /** Orden de paradas de cada ruta (la secuencia más larga de sus viajes del día). */
  rutas: z.record(z.string(), z.object({ linea: z.string(), paradas: z.array(z.string()) })),
  viajes: z.array(Viaje),
});
export type Horario = z.infer<typeof Horario>;

/** Ficheros del GTFS. `stopTimes` va por líneas para no tener que cargar entero un fichero de cientos de MB. */
export interface FicherosGtfs {
  stops: string;
  routes: string;
  trips: string;
  calendar: string;
  stopTimes: Iterable<string>;
}

/** Parte una línea CSV (con comillas) y recorta cada valor. */
export function partirCsv(linea: string): string[] {
  const valores: string[] = [];
  let actual = "";
  let entreComillas = false;
  for (let i = 0; i < linea.length; i++) {
    const c = linea[i];
    if (entreComillas) {
      if (c === '"' && linea[i + 1] === '"') { actual += '"'; i++; }
      else if (c === '"') entreComillas = false;
      else actual += c;
    } else if (c === '"') entreComillas = true;
    else if (c === ",") { valores.push(actual.trim()); actual = ""; }
    else actual += c;
  }
  valores.push(actual.trim());
  return valores;
}

/** Recorre un CSV dado por líneas y devuelve cada fila como objeto con las cabeceras recortadas. */
export function* filasCsv(lineas: Iterable<string>): Generator<Record<string, string>> {
  let cabeceras: string[] | null = null;
  for (const bruta of lineas) {
    const linea = bruta.replace(/^﻿/, "").replace(/\r$/, "");
    if (!linea.trim()) continue;
    const valores = partirCsv(linea);
    if (!cabeceras) { cabeceras = valores; continue; }
    const fila: Record<string, string> = {};
    cabeceras.forEach((c, i) => { fila[c] = valores[i] ?? ""; });
    yield fila;
  }
}

function minutosGtfs(hora: string): number {
  const [h, m] = hora.split(":");
  return Number(h) * 60 + Number(m);
}

/** ¿El servicio funciona ese día según `calendar.txt`? */
function serviciosDelDia(calendar: string, fecha: string): Set<string> {
  const dia = new Date(`${fecha}T12:00:00Z`);
  const nombres = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] as const;
  const columna = nombres[dia.getUTCDay()]!;
  const compacta = fecha.replaceAll("-", "");
  const activos = new Set<string>();
  for (const f of filasCsv(calendar.split("\n"))) {
    if (f[columna] === "1" && (f.start_date ?? "") <= compacta && compacta <= (f.end_date ?? "")) activos.add(f.service_id ?? "");
  }
  return activos;
}

/**
 * Del GTFS completo al horario compacto de un día del núcleo de Madrid.
 * @param fecha día en formato `AAAA-MM-DD` (en el GTFS de Renfe, cada día tiene su propio `service_id`).
 */
export function cargarHorario(gtfs: FicherosGtfs, fecha: string, opciones: { prefijoRuta?: string; fuente?: string } = {}): Horario {
  const prefijo = opciones.prefijoRuta ?? "10T";
  const servicios = serviciosDelDia(gtfs.calendar, fecha);

  const lineaDeRuta = new Map<string, string>();
  for (const r of filasCsv(gtfs.routes.split("\n"))) {
    const id = r.route_id ?? "";
    if (id.startsWith(prefijo)) lineaDeRuta.set(id, r.route_short_name ?? id);
  }

  const viajes = new Map<string, Viaje>();
  for (const t of filasCsv(gtfs.trips.split("\n"))) {
    const ruta = t.route_id ?? "";
    const linea = lineaDeRuta.get(ruta);
    if (!linea || !servicios.has(t.service_id ?? "")) continue;
    const wa = t.wheelchair_accessible;
    viajes.set(t.trip_id ?? "", {
      id: t.trip_id ?? "",
      ruta,
      linea,
      accesible: wa === "1" ? true : wa === "2" ? false : null,
      paradas: [],
    });
  }

  const pasos = new Map<string, { seq: number; paso: PasoViaje }[]>();
  for (const st of filasCsv(gtfs.stopTimes)) {
    const id = st.trip_id ?? "";
    if (!viajes.has(id)) continue;
    const lista = pasos.get(id) ?? [];
    lista.push({ seq: Number(st.stop_sequence), paso: [st.stop_id ?? "", minutosGtfs(st.arrival_time ?? "0:0"), minutosGtfs(st.departure_time ?? "0:0")] });
    pasos.set(id, lista);
  }

  const usadas = new Set<string>();
  const rutas: Horario["rutas"] = {};
  const lista: Viaje[] = [];
  for (const v of viajes.values()) {
    const p = (pasos.get(v.id) ?? []).sort((a, b) => a.seq - b.seq).map((x) => x.paso);
    if (p.length < 2) continue;
    v.paradas = p;
    lista.push(v);
    p.forEach(([s]) => usadas.add(s));
    const previa = rutas[v.ruta];
    if (!previa || previa.paradas.length < p.length) rutas[v.ruta] = { linea: v.linea, paradas: p.map(([s]) => s) };
  }
  lista.sort((a, b) => a.paradas[0]![2] - b.paradas[0]![2] || a.id.localeCompare(b.id));

  const paradas: Horario["paradas"] = {};
  for (const s of filasCsv(gtfs.stops.split("\n"))) {
    const id = s.stop_id ?? "";
    if (!usadas.has(id)) continue;
    const wb = Number(s.wheelchair_boarding);
    paradas[id] = {
      nombre: s.stop_name ?? id,
      lat: Number(s.stop_lat),
      lon: Number(s.stop_lon),
      accesible: wb === 1 ? 1 : wb === 2 ? 2 : 0,
    };
  }

  return { fecha, fuente: opciones.fuente ?? "GTFS de Renfe Cercanías", paradas, rutas, viajes: lista };
}

/** Índice de una parada dentro de un viaje (−1 si no pasa). */
export function indiceParada(viaje: Viaje, stopId: string): number {
  return viaje.paradas.findIndex(([s]) => s === stopId);
}

/** ¿El viaje es de esa línea comercial? «C-4» acepta `C4`, `C4a` y `C4b`. */
export function esDeLaLinea(viaje: Viaje, linea: string): boolean {
  return lineaBase(viaje.linea) === lineaBase(linea);
}

/** Viajes que salen de `desde` y llegan después a `hasta`, con sus índices. */
export function viajesEntre(horario: Horario, desde: string, hasta: string): { viaje: Viaje; i: number; j: number }[] {
  const res: { viaje: Viaje; i: number; j: number }[] = [];
  for (const viaje of horario.viajes) {
    const i = indiceParada(viaje, desde);
    if (i < 0) continue;
    const j = viaje.paradas.findIndex(([s], k) => k > i && s === hasta);
    if (j > i) res.push({ viaje, i, j });
  }
  return res;
}
